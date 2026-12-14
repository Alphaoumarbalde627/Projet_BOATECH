<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\Training;
use App\Entity\TrainingRegistration;
use App\Repository\TrainingRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;
use Symfony\Component\String\UnicodeString;

final class StorefrontTrainingController extends AbstractController
{
    private const TRAININGS_PER_PAGE = 8;

    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly TrainingRepository $trainingRepository,
    ) {
    }

    #[Route('/formations', name: 'storefront_trainings', methods: ['GET'])]
    public function catalogPage(CsrfTokenManagerInterface $csrfTokenManager): Response
    {
        return $this->renderStorefrontPage($csrfTokenManager);
    }

    #[Route('/formations/{id}', name: 'storefront_training_detail', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function detailPage(int $id, CsrfTokenManagerInterface $csrfTokenManager): Response
    {
        return $this->renderStorefrontPage($csrfTokenManager);
    }

    #[Route('/api/trainings', name: 'api_storefront_trainings', methods: ['GET'])]
    public function trainings(Request $request): JsonResponse
    {
        $pageInput = $request->query->all()['page'] ?? '1';
        if (!is_int($pageInput) && !is_string($pageInput)) {
            return $this->json(['message' => 'Le numéro de page doit être un entier positif.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $page = filter_var($pageInput, FILTER_VALIDATE_INT);
        if (false === $page || $page < 1) {
            return $this->json(['message' => 'Le numéro de page doit être un entier positif.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $total = $this->trainingRepository->countPublished();
        $pages = max(1, (int) ceil($total / self::TRAININGS_PER_PAGE));
        $page = min($page, $pages);

        return $this->json([
            'items' => array_map(
                $this->serializeTraining(...),
                $this->trainingRepository->findPublishedPage($page, self::TRAININGS_PER_PAGE),
            ),
            'page' => $page,
            'perPage' => self::TRAININGS_PER_PAGE,
            'total' => $total,
            'pages' => $pages,
        ]);
    }

    #[Route('/api/trainings/{id}', name: 'api_storefront_training_detail', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function training(int $id): JsonResponse
    {
        $training = $this->trainingRepository->findPublishedById($id);
        if (!$training instanceof Training) {
            return $this->json(['message' => 'Cette formation est introuvable ou n’est plus disponible.'], Response::HTTP_NOT_FOUND);
        }

        return $this->json($this->serializeTraining($training));
    }

    #[Route('/api/trainings/{id}/registrations', name: 'api_storefront_training_registration', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function register(int $id, Request $request): JsonResponse
    {
        if (!$this->isCsrfTokenValid('training_registration', $request->headers->get('X-CSRF-Token'))) {
            return $this->json(['message' => 'Votre session a expiré. Rechargez la page puis réessayez.'], Response::HTTP_FORBIDDEN);
        }

        $training = $this->trainingRepository->findPublishedById($id);
        if (!$training instanceof Training) {
            return $this->json(['message' => 'Cette formation est introuvable ou n’est plus disponible.'], Response::HTTP_NOT_FOUND);
        }

        $payload = $request->getPayload()->all();
        $name = is_string($payload['name'] ?? null) ? trim($payload['name']) : '';
        $email = is_string($payload['email'] ?? null) ? trim($payload['email']) : '';
        $phone = is_string($payload['phone'] ?? null) ? trim($payload['phone']) : '';
        $errors = [];

        if ((new UnicodeString($name))->length() < 2 || (new UnicodeString($name))->length() > 120) {
            $errors['name'] = 'Le nom doit contenir entre 2 et 120 caractères.';
        }
        if (strlen($email) > 180 || false === filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Indiquez une adresse e-mail valide.';
        }
        if (strlen($phone) < 7 || strlen($phone) > 30) {
            $errors['phone'] = 'Indiquez un numéro de téléphone valide (7 à 30 caractères).';
        }
        if ($errors) {
            return $this->json(['message' => 'Vérifiez les informations de votre inscription.', 'errors' => $errors], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $registration = (new TrainingRegistration())
            ->setTraining($training)
            ->setCustomerName($name)
            ->setEmail($email)
            ->setPhone($phone);
        $this->entityManager->persist($registration);
        $this->entityManager->flush();

        return $this->json([
            'message' => 'Votre demande d’inscription a bien été envoyée. Notre équipe vous contactera prochainement.',
        ], Response::HTTP_CREATED);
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
            'image' => null !== $training->getImageName()
                ? '/uploads/products/'.$training->getImageName()
                : $training->getImageUrl(),
        ];
    }

    private function renderStorefrontPage(CsrfTokenManagerInterface $csrfTokenManager): Response
    {
        $response = $this->render('home/index.html.twig', [
            'order_csrf_token' => $csrfTokenManager->getToken('customer_order')->getValue(),
            'training_registration_csrf_token' => $csrfTokenManager->getToken('training_registration')->getValue(),
        ]);
        $response->setPrivate();
        $response->headers->addCacheControlDirective('no-store');

        return $response;
    }
}
