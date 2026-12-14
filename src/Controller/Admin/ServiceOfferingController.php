<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\ServiceOffering;
use App\Repository\ServiceOfferingRepository;
use App\Service\ProductImageStorage;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\String\UnicodeString;

final class ServiceOfferingController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly ServiceOfferingRepository $serviceRepository,
        private readonly ProductImageStorage $imageStorage,
    ) {
    }

    #[Route('/api/admin/services', name: 'api_admin_services_list', methods: ['GET'])]
    public function index(): JsonResponse
    {
        return $this->json(array_map(
            $this->serializeService(...),
            $this->serviceRepository->findForAdmin(),
        ));
    }

    #[Route('/api/admin/services', name: 'api_admin_services_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $payload = $this->validatePayload($request->getPayload()->all());
        if ($payload['errors']) {
            return $this->json(['message' => 'Vérifiez les informations du service.', 'errors' => $payload['errors']], Response::HTTP_UNPROCESSABLE_ENTITY);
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

        $service = new ServiceOffering();
        $this->applyPayload($service, $payload, $imageName);
        $this->entityManager->persist($service);
        try {
            $this->entityManager->flush();
        } catch (\Throwable $exception) {
            $this->imageStorage->remove($imageName);
            throw $exception;
        }

        return $this->json($this->serializeService($service), Response::HTTP_CREATED);
    }

    #[Route('/api/admin/services/{id}', name: 'api_admin_services_update', requirements: ['id' => '\d+'], methods: ['POST', 'PUT'])]
    public function update(int $id, Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $service = $this->serviceRepository->find($id);
        if (!$service instanceof ServiceOffering) {
            return $this->json(['message' => 'Service introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $payload = $this->validatePayload($request->getPayload()->all(), $service);
        if ($payload['errors']) {
            return $this->json(['message' => 'Vérifiez les informations du service.', 'errors' => $payload['errors']], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $image = $request->files->get('image');
        if (null !== $image && !$image instanceof UploadedFile) {
            return $this->json(['message' => 'Le fichier image fourni est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $oldImageName = $service->getImageName();
        try {
            $imageName = $image instanceof UploadedFile
                ? $this->imageStorage->store($image)
                : (true === $payload['removeImage'] ? null : $oldImageName);
        } catch (\InvalidArgumentException $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $this->applyPayload($service, $payload, $imageName);
        try {
            $this->entityManager->flush();
        } catch (\Throwable $exception) {
            if ($imageName !== $oldImageName) {
                $this->imageStorage->remove($imageName);
            }
            throw $exception;
        }

        if ($imageName !== $oldImageName && null !== $oldImageName && !$this->serviceRepository->isImageUsed($oldImageName)) {
            $this->imageStorage->remove($oldImageName);
        }

        return $this->json($this->serializeService($service));
    }

    #[Route('/api/admin/services/{id}', name: 'api_admin_services_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function delete(int $id, Request $request): Response
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $service = $this->serviceRepository->find($id);
        if (!$service instanceof ServiceOffering) {
            return $this->json(['message' => 'Service introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $imageName = $service->getImageName();
        $this->entityManager->remove($service);
        $this->entityManager->flush();
        if (null !== $imageName && !$this->serviceRepository->isImageUsed($imageName)) {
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
     *     position: ?int,
     *     published: bool,
     *     removeImage: bool
     * }
     */
    private function validatePayload(array $input, ?ServiceOffering $service = null): array
    {
        $errors = [];
        $title = is_string($input['title'] ?? null) ? trim($input['title']) : '';
        if ('' === $title || (new UnicodeString($title))->length() > 120) {
            $errors['title'] = 'Le titre est obligatoire et ne peut pas dépasser 120 caractères.';
        }
        $titleEn = $this->optionalLocalizedText($input, 'titleEn', $service?->getTitleEn(), 120, 'Le titre anglais', $errors);

        $description = is_string($input['description'] ?? null) ? trim($input['description']) : '';
        if ('' === $description || (new UnicodeString($description))->length() > 2000) {
            $errors['description'] = 'La description est obligatoire et ne peut pas dépasser 2 000 caractères.';
        }
        $descriptionEn = $this->optionalLocalizedText($input, 'descriptionEn', $service?->getDescriptionEn(), 2000, 'La description anglaise', $errors);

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

        return compact('errors', 'title', 'titleEn', 'description', 'descriptionEn', 'position', 'published', 'removeImage');
    }

    /**
     * @param array{
     *     errors: array<string, string>,
     *     title: string,
     *     titleEn: ?string,
     *     description: string,
     *     descriptionEn: ?string,
     *     position: ?int,
     *     published: bool,
     *     removeImage: bool
     * } $payload
     */
    private function applyPayload(ServiceOffering $service, array $payload, ?string $imageName): void
    {
        if (null === $payload['position']) {
            throw new \LogicException('La position doit être validée avant l’enregistrement du service.');
        }

        $service
            ->setTitle($payload['title'])
            ->setTitleEn($payload['titleEn'])
            ->setDescription($payload['description'])
            ->setDescriptionEn($payload['descriptionEn'])
            ->setImageName($imageName)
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
    private function serializeService(ServiceOffering $service): array
    {
        return [
            'id' => $service->getId(),
            'title' => $service->getTitle(),
            'titleEn' => $service->getTitleEn(),
            'description' => $service->getDescription(),
            'descriptionEn' => $service->getDescriptionEn(),
            'imageUrl' => null === $service->getImageName()
                ? null
                : '/uploads/products/'.$service->getImageName(),
            'position' => $service->getPosition(),
            'published' => $service->isPublished(),
        ];
    }
}
