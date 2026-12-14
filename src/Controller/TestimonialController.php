<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\Testimonial;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\String\UnicodeString;

final class TestimonialController extends AbstractController
{
    #[Route('/api/testimonials', name: 'api_testimonials_create', methods: ['POST'])]
    public function create(Request $request, EntityManagerInterface $entityManager): JsonResponse
    {
        if (!$this->isCsrfTokenValid('testimonial_submission', $request->headers->get('X-CSRF-Token'))) {
            return $this->json(['message' => 'Votre session a expiré. Rechargez la page puis réessayez.'], Response::HTTP_FORBIDDEN);
        }

        $payload = $request->getPayload()->all();
        $website = $payload['website'] ?? '';
        if (!is_string($website) || '' !== trim($website)) {
            return $this->json(['message' => 'Le formulaire contient des données invalides.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $authorName = is_string($payload['authorName'] ?? null) ? trim($payload['authorName']) : '';
        $role = is_string($payload['role'] ?? null) ? trim($payload['role']) : '';
        $quote = is_string($payload['quote'] ?? null) ? trim($payload['quote']) : '';
        $errors = [];

        if ((new UnicodeString($authorName))->length() < 2 || (new UnicodeString($authorName))->length() > 120) {
            $errors['authorName'] = 'Le nom affiché doit contenir entre 2 et 120 caractères.';
        }
        if ((new UnicodeString($role))->length() > 120) {
            $errors['role'] = 'La fonction ne peut pas dépasser 120 caractères.';
        }
        if ((new UnicodeString($quote))->length() < 20 || (new UnicodeString($quote))->length() > 1500) {
            $errors['quote'] = 'Le témoignage doit contenir entre 20 et 1 500 caractères.';
        }
        if (true !== ($payload['consent'] ?? null)) {
            $errors['consent'] = 'Votre autorisation de publication est nécessaire.';
        }

        if ($errors) {
            return $this->json([
                'message' => 'Vérifiez les informations de votre témoignage.',
                'errors' => $errors,
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $testimonial = (new Testimonial())
            ->setAuthorName($authorName)
            ->setRole($role)
            ->setQuote($quote);
        $entityManager->persist($testimonial);
        $entityManager->flush();

        return $this->json([
            'message' => 'Merci pour votre témoignage. Il sera publié après validation par notre équipe.',
        ], Response::HTTP_CREATED);
    }
}
