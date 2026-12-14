<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\Testimonial;
use App\Repository\TestimonialRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

final class TestimonialController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly TestimonialRepository $testimonialRepository,
    ) {
    }

    #[Route('/api/admin/testimonials', name: 'api_admin_testimonials_list', methods: ['GET'])]
    public function index(): JsonResponse
    {
        return $this->json(array_map(
            $this->serializeTestimonial(...),
            $this->testimonialRepository->findForAdmin(),
        ));
    }

    #[Route('/api/admin/testimonials/{id}/status', name: 'api_admin_testimonials_status', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function updateStatus(int $id, Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $testimonial = $this->testimonialRepository->find($id);
        if (!$testimonial instanceof Testimonial) {
            return $this->json(['message' => 'Témoignage introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $approved = $request->getPayload()->get('approved');
        if (!is_bool($approved)) {
            return $this->json(['message' => 'Le statut de publication est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $testimonial->setApproved($approved);
        $this->entityManager->flush();

        return $this->json($this->serializeTestimonial($testimonial));
    }

    #[Route('/api/admin/testimonials/{id}/translation', name: 'api_admin_testimonials_translation', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function updateTranslation(int $id, Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $testimonial = $this->testimonialRepository->find($id);
        if (!$testimonial instanceof Testimonial) {
            return $this->json(['message' => 'Témoignage introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $payload = $request->getPayload()->all();
        $errors = [];
        $quoteEn = $this->optionalTranslation($payload, 'quoteEn', $testimonial->getQuoteEn(), 1500, $errors);
        $roleEn = $this->optionalTranslation($payload, 'roleEn', $testimonial->getRoleEn(), 120, $errors);
        if ($errors) {
            return $this->json([
                'message' => 'Vérifiez les traductions du témoignage.',
                'errors' => $errors,
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $testimonial
            ->setQuoteEn($quoteEn)
            ->setRoleEn($roleEn);
        $this->entityManager->flush();

        return $this->json($this->serializeTestimonial($testimonial));
    }

    #[Route('/api/admin/testimonials/{id}', name: 'api_admin_testimonials_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function delete(int $id, Request $request): Response
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $testimonial = $this->testimonialRepository->find($id);
        if (!$testimonial instanceof Testimonial) {
            return $this->json(['message' => 'Témoignage introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $this->entityManager->remove($testimonial);
        $this->entityManager->flush();

        return new Response(null, Response::HTTP_NO_CONTENT);
    }

    /**
     * @return array{id: int|null, authorName: string, role: ?string, roleEn: ?string, quote: string, quoteEn: ?string, approved: bool, createdAt: string}
     */
    private function serializeTestimonial(Testimonial $testimonial): array
    {
        return [
            'id' => $testimonial->getId(),
            'authorName' => $testimonial->getAuthorName(),
            'role' => $testimonial->getRole(),
            'roleEn' => $testimonial->getRoleEn(),
            'quote' => $testimonial->getQuote(),
            'quoteEn' => $testimonial->getQuoteEn(),
            'approved' => $testimonial->isApproved(),
            'createdAt' => $testimonial->getCreatedAt()->format(DATE_ATOM),
        ];
    }

    /**
     * @param array<string, mixed> $payload
     * @param array<string, string> $errors
     */
    private function optionalTranslation(array $payload, string $key, ?string $current, int $maxLength, array &$errors): ?string
    {
        if (!array_key_exists($key, $payload)) {
            return $current;
        }

        $value = $payload[$key];
        if (null === $value) {
            return null;
        }
        if (!is_string($value)) {
            $errors[$key] = 'La traduction doit être un texte valide.';

            return null;
        }

        $value = trim($value);
        if ((new \Symfony\Component\String\UnicodeString($value))->length() > $maxLength) {
            $errors[$key] = sprintf('La traduction ne peut pas dépasser %d caractères.', $maxLength);
        }

        return '' === $value ? null : $value;
    }

    private function csrfError(Request $request): ?JsonResponse
    {
        if ($this->isCsrfTokenValid('admin_catalog', $request->headers->get('X-CSRF-Token'))) {
            return null;
        }

        return $this->json([
            'message' => 'Votre session a expiré. Rechargez la page puis réessayez.',
        ], Response::HTTP_FORBIDDEN);
    }
}
