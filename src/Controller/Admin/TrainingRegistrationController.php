<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\TrainingRegistration;
use App\Repository\TrainingRegistrationRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class TrainingRegistrationController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly TrainingRegistrationRepository $registrationRepository,
    ) {
    }

    #[Route('/api/admin/training-registrations', name: 'api_admin_training_registrations_list', methods: ['GET'])]
    public function index(): JsonResponse
    {
        return $this->json([
            'items' => array_map(
                $this->serializeRegistration(...),
                $this->registrationRepository->findForAdmin(),
            ),
            'statuses' => TrainingRegistration::STATUSES,
        ]);
    }

    #[Route('/api/admin/training-registrations/{id}/status', name: 'api_admin_training_registration_status', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function updateStatus(int $id, Request $request): JsonResponse
    {
        if (!$this->isCsrfTokenValid('admin_catalog', $request->headers->get('X-CSRF-Token'))) {
            return $this->json(['message' => 'Votre session a expiré. Rechargez la page puis réessayez.'], Response::HTTP_FORBIDDEN);
        }

        $registration = $this->registrationRepository->find($id);
        if (!$registration instanceof TrainingRegistration) {
            return $this->json(['message' => 'Inscription introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $status = $request->getPayload()->get('status');
        if (!is_string($status) || !in_array($status, TrainingRegistration::STATUSES, true)) {
            return $this->json(['message' => 'Le statut sélectionné est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $registration->setStatus($status);
        $this->entityManager->flush();

        return $this->json($this->serializeRegistration($registration));
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeRegistration(TrainingRegistration $registration): array
    {
        $training = $registration->getTraining();

        return [
            'id' => $registration->getId(),
            'name' => $registration->getCustomerName(),
            'email' => $registration->getEmail(),
            'phone' => $registration->getPhone(),
            'training' => $training?->getTitle(),
            'createdAt' => $registration->getCreatedAt()->format(DATE_ATOM),
            'status' => $registration->getStatus(),
        ];
    }
}
