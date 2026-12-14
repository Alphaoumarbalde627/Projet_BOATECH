<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\User;
use App\Repository\UserRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\String\UnicodeString;

final class SettingsController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly UserRepository $userRepository,
    ) {
    }

    #[Route('/api/admin/settings/profile', name: 'api_admin_settings_profile', methods: ['GET'])]
    public function profile(): JsonResponse
    {
        $user = $this->getUser();
        if (!$user instanceof User) {
            return $this->json(['message' => 'Compte administrateur introuvable.'], Response::HTTP_FORBIDDEN);
        }

        return $this->json($this->serializeProfile($user));
    }

    #[Route('/api/admin/settings/profile', name: 'api_admin_settings_profile_update', methods: ['PUT'])]
    public function updateProfile(Request $request): JsonResponse
    {
        if (!$this->isCsrfTokenValid('admin_catalog', $request->headers->get('X-CSRF-Token'))) {
            return $this->json([
                'message' => 'Votre session a expiré. Rechargez la page puis réessayez.',
            ], Response::HTTP_FORBIDDEN);
        }

        $user = $this->getUser();
        if (!$user instanceof User) {
            return $this->json(['message' => 'Compte administrateur introuvable.'], Response::HTTP_FORBIDDEN);
        }

        $payload = $request->getPayload()->all();
        $firstName = is_string($payload['firstName'] ?? null) ? trim($payload['firstName']) : '';
        $lastName = is_string($payload['lastName'] ?? null) ? trim($payload['lastName']) : '';
        $email = is_string($payload['email'] ?? null) ? strtolower(trim($payload['email'])) : '';
        $phone = is_string($payload['phone'] ?? null) ? trim($payload['phone']) : '';
        $errors = [];

        if ('' === $firstName || (new UnicodeString($firstName))->length() > 255) {
            $errors['firstName'] = 'Le prénom est obligatoire et ne doit pas dépasser 255 caractères.';
        }
        if ('' === $lastName || (new UnicodeString($lastName))->length() > 255) {
            $errors['lastName'] = 'Le nom est obligatoire et ne doit pas dépasser 255 caractères.';
        }
        if ('' === $email || strlen($email) > 180 || false === filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['email'] = 'Indiquez une adresse e-mail valide de 180 caractères maximum.';
        } else {
            $existingUser = $this->userRepository->findOneBy(['email' => $email]);
            if ($existingUser instanceof User && $existingUser->getId() !== $user->getId()) {
                $errors['email'] = 'Cette adresse e-mail est déjà utilisée.';
            }
        }
        $phoneLength = (new UnicodeString($phone))->length();
        if ($phoneLength < 7 || $phoneLength > 30) {
            $errors['phone'] = 'Le téléphone doit contenir entre 7 et 30 caractères.';
        }

        if ([] !== $errors) {
            return $this->json([
                'message' => 'Vérifiez les informations du profil.',
                'errors' => $errors,
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $user
            ->setFirstName($firstName)
            ->setLastName($lastName)
            ->setEmail($email)
            ->setPhone($phone);
        $this->entityManager->flush();

        return $this->json($this->serializeProfile($user));
    }

    /**
     * @return array{firstName: string, lastName: string, email: string, phone: string}
     */
    private function serializeProfile(User $user): array
    {
        return [
            'firstName' => $user->getFirstName() ?? '',
            'lastName' => $user->getLastName() ?? '',
            'email' => $user->getEmail() ?? '',
            'phone' => $user->getPhone() ?? '',
        ];
    }
}
