<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\Training;
use App\Repository\TrainingRegistrationRepository;
use App\Repository\TrainingRepository;
use App\Service\ProductImageStorage;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\String\UnicodeString;

final class TrainingController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly TrainingRepository $trainingRepository,
        private readonly TrainingRegistrationRepository $registrationRepository,
        private readonly ProductImageStorage $imageStorage,
    ) {
    }

    #[Route('/api/admin/trainings', name: 'api_admin_trainings_list', methods: ['GET'])]
    public function index(): JsonResponse
    {
        return $this->json(array_map(
            $this->serializeTraining(...),
            $this->trainingRepository->findForAdmin(),
        ));
    }

    #[Route('/api/admin/trainings', name: 'api_admin_trainings_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $payload = $this->validatePayload($request->getPayload()->all());
        if ($payload['errors']) {
            return $this->json(['message' => 'Vérifiez les informations de la formation.', 'errors' => $payload['errors']], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $image = $request->files->get('image');
        if (null !== $image && !$image instanceof UploadedFile) {
            return $this->json(['message' => 'Le fichier image fourni est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            $imageName = $image instanceof UploadedFile ? $this->imageStorage->store($image) : null;
        } catch (\InvalidArgumentException $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $training = new Training();
        $this->applyPayload($training, $payload, $imageName, null);
        $this->entityManager->persist($training);
        try {
            $this->entityManager->flush();
        } catch (\Throwable $exception) {
            $this->imageStorage->remove($imageName);
            throw $exception;
        }

        return $this->json($this->serializeTraining($training), Response::HTTP_CREATED);
    }

    #[Route('/api/admin/trainings/{id}', name: 'api_admin_trainings_update', requirements: ['id' => '\d+'], methods: ['POST', 'PUT'])]
    public function update(int $id, Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $training = $this->trainingRepository->find($id);
        if (!$training instanceof Training) {
            return $this->json(['message' => 'Formation introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $payload = $this->validatePayload($request->getPayload()->all(), $training);
        if ($payload['errors']) {
            return $this->json(['message' => 'Vérifiez les informations de la formation.', 'errors' => $payload['errors']], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $image = $request->files->get('image');
        if (null !== $image && !$image instanceof UploadedFile) {
            return $this->json(['message' => 'Le fichier image fourni est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $oldImageName = $training->getImageName();
        try {
            $imageName = $image instanceof UploadedFile
                ? $this->imageStorage->store($image)
                : (true === $payload['removeImage'] ? null : $oldImageName);
        } catch (\InvalidArgumentException $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $imageUrl = $image instanceof UploadedFile || true === $payload['removeImage']
            ? null
            : $training->getImageUrl();

        $this->applyPayload($training, $payload, $imageName, $imageUrl);
        try {
            $this->entityManager->flush();
        } catch (\Throwable $exception) {
            if ($imageName !== $oldImageName) {
                $this->imageStorage->remove($imageName);
            }
            throw $exception;
        }

        if ($imageName !== $oldImageName && null !== $oldImageName && !$this->trainingRepository->isImageUsed($oldImageName)) {
            $this->imageStorage->remove($oldImageName);
        }

        return $this->json($this->serializeTraining($training));
    }

    #[Route('/api/admin/trainings/{id}', name: 'api_admin_trainings_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function delete(int $id, Request $request): Response
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $training = $this->trainingRepository->find($id);
        if (!$training instanceof Training) {
            return $this->json(['message' => 'Formation introuvable.'], Response::HTTP_NOT_FOUND);
        }
        if ($this->registrationRepository->hasRegistrationsFor($training)) {
            return $this->json([
                'message' => 'Cette formation a des inscriptions associées et ne peut pas être supprimée.',
            ], Response::HTTP_CONFLICT);
        }

        $imageName = $training->getImageName();
        $this->entityManager->remove($training);
        $this->entityManager->flush();
        if (null !== $imageName && !$this->trainingRepository->isImageUsed($imageName)) {
            $this->imageStorage->remove($imageName);
        }

        return new Response(null, Response::HTTP_NO_CONTENT);
    }

    /**
     * @param array<string, mixed> $input
     *
     * @return array{
     *     errors: array<string, string>,
     *     title: string,
     *     titleEn: ?string,
     *     description: string,
     *     descriptionEn: ?string,
     *     level: string,
     *     levelEn: ?string,
     *     duration: string,
     *     durationEn: ?string,
     *     price: ?int,
     *     badge: ?string,
     *     badgeEn: ?string,
     *     position: ?int,
     *     published: bool,
     *     removeImage: bool
     * }
     */
    private function validatePayload(array $input, ?Training $training = null): array
    {
        $errors = [];
        $title = is_string($input['title'] ?? null) ? trim($input['title']) : '';
        if ('' === $title || (new UnicodeString($title))->length() > 120) {
            $errors['title'] = 'Le titre est obligatoire et ne peut pas dépasser 120 caractères.';
        }
        $titleEn = $this->optionalLocalizedText($input, 'titleEn', $training?->getTitleEn(), 120, 'Le titre anglais', $errors);

        $description = is_string($input['description'] ?? null) ? trim($input['description']) : '';
        if ((new UnicodeString($description))->length() > 4000) {
            $errors['description'] = 'La description ne peut pas dépasser 4 000 caractères.';
        }
        $descriptionEn = $this->optionalLocalizedText($input, 'descriptionEn', $training?->getDescriptionEn(), 4000, 'La description anglaise', $errors);

        $level = is_string($input['level'] ?? null) ? trim($input['level']) : '';
        if ('' === $level || (new UnicodeString($level))->length() > 80) {
            $errors['level'] = 'Le niveau est obligatoire et ne peut pas dépasser 80 caractères.';
        }
        $levelEn = $this->optionalLocalizedText($input, 'levelEn', $training?->getLevelEn(), 80, 'Le niveau anglais', $errors);

        $duration = is_string($input['duration'] ?? null) ? trim($input['duration']) : '';
        if ('' === $duration || (new UnicodeString($duration))->length() > 80) {
            $errors['duration'] = 'La durée est obligatoire et ne peut pas dépasser 80 caractères.';
        }
        $durationEn = $this->optionalLocalizedText($input, 'durationEn', $training?->getDurationEn(), 80, 'La durée en anglais', $errors);

        $priceInput = $input['price'] ?? null;
        $price = is_int($priceInput) || is_string($priceInput)
            ? filter_var($priceInput, FILTER_VALIDATE_INT)
            : false;
        if (false === $price || $price < 0) {
            $errors['price'] = 'Le prix doit être un nombre entier positif ou nul en GNF.';
            $price = null;
        }

        $badge = is_string($input['badge'] ?? null) ? trim($input['badge']) : '';
        if ((new UnicodeString($badge))->length() > 80) {
            $errors['badge'] = 'Le badge ne peut pas dépasser 80 caractères.';
        }
        $badgeEn = $this->optionalLocalizedText($input, 'badgeEn', $training?->getBadgeEn(), 80, 'Le badge anglais', $errors);

        $positionInput = $input['position'] ?? null;
        $position = is_int($positionInput) || is_string($positionInput)
            ? filter_var($positionInput, FILTER_VALIDATE_INT)
            : false;
        if (false === $position || $position < 0 || $position > 999) {
            $errors['position'] = 'La position doit être un entier compris entre 0 et 999.';
            $position = null;
        }

        $published = filter_var($input['published'] ?? null, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if (null === $published) {
            $errors['published'] = 'Le statut de publication est invalide.';
            $published = false;
        }

        $removeImage = filter_var($input['removeImage'] ?? false, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if (null === $removeImage) {
            $errors['removeImage'] = 'La valeur de suppression de l’image est invalide.';
            $removeImage = false;
        }

        return compact('errors', 'title', 'titleEn', 'description', 'descriptionEn', 'level', 'levelEn', 'duration', 'durationEn', 'price', 'badge', 'badgeEn', 'position', 'published', 'removeImage');
    }

    /**
     * @param array{
     *     errors: array<string, string>,
     *     title: string,
     *     titleEn: ?string,
     *     description: string,
     *     descriptionEn: ?string,
     *     level: string,
     *     levelEn: ?string,
     *     duration: string,
     *     durationEn: ?string,
     *     price: ?int,
     *     badge: ?string,
     *     badgeEn: ?string,
     *     position: ?int,
     *     published: bool,
     *     removeImage: bool
     * } $payload
     */
    private function applyPayload(Training $training, array $payload, ?string $imageName, ?string $imageUrl): void
    {
        if (null === $payload['price'] || null === $payload['position']) {
            throw new \LogicException('Les données de la formation doivent être validées avant leur enregistrement.');
        }

        $training
            ->setTitle($payload['title'])
            ->setTitleEn($payload['titleEn'])
            ->setDescription($payload['description'])
            ->setDescriptionEn($payload['descriptionEn'])
            ->setLevel($payload['level'])
            ->setLevelEn($payload['levelEn'])
            ->setDuration($payload['duration'])
            ->setDurationEn($payload['durationEn'])
            ->setPrice($payload['price'])
            ->setBadge($payload['badge'])
            ->setBadgeEn($payload['badgeEn'])
            ->setImageName($imageName)
            ->setImageUrl($imageUrl)
            ->setPosition($payload['position'])
            ->setPublished($payload['published']);
    }

    private function csrfError(Request $request): ?JsonResponse
    {
        if ($this->isCsrfTokenValid('admin_catalog', $request->headers->get('X-CSRF-Token'))) {
            return null;
        }

        return $this->json(['message' => 'Votre session a expiré. Rechargez la page puis réessayez.'], Response::HTTP_FORBIDDEN);
    }

    /**
     * @param array<string, string> $errors
     */
    private function optionalLocalizedText(array $input, string $key, ?string $current, int $maxLength, string $label, array &$errors): ?string
    {
        if (!array_key_exists($key, $input)) {
            return $current;
        }

        $value = $input[$key];
        if (null === $value) {
            return null;
        }
        if (!is_string($value)) {
            $errors[$key] = $label.' doit être un texte valide.';

            return null;
        }

        $value = trim($value);
        if ((new UnicodeString($value))->length() > $maxLength) {
            $errors[$key] = sprintf('%s ne peut pas dépasser %d caractères.', $label, $maxLength);
        }

        return '' === $value ? null : $value;
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeTraining(Training $training): array
    {
        return [
            'id' => $training->getId(),
            'title' => $training->getTitle(),
            'titleEn' => $training->getTitleEn(),
            'description' => $training->getDescription(),
            'descriptionEn' => $training->getDescriptionEn(),
            'level' => $training->getLevel(),
            'levelEn' => $training->getLevelEn(),
            'duration' => $training->getDuration(),
            'durationEn' => $training->getDurationEn(),
            'price' => $training->getPrice(),
            'badge' => $training->getBadge(),
            'badgeEn' => $training->getBadgeEn(),
            'imageUrl' => null !== $training->getImageName()
                ? '/uploads/products/'.$training->getImageName()
                : $training->getImageUrl(),
            'position' => $training->getPosition(),
            'published' => $training->isPublished(),
        ];
    }
}
