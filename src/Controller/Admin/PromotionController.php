<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\Product;
use App\Entity\Promotion;
use App\Repository\ProductRepository;
use App\Repository\PromotionRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\String\UnicodeString;

final class PromotionController extends AbstractController
{
    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly ProductRepository $productRepository,
        private readonly PromotionRepository $promotionRepository,
    ) {
    }

    #[Route('/api/admin/promotions', name: 'api_admin_promotions_list', methods: ['GET'])]
    public function index(): JsonResponse
    {
        return $this->json(array_map(
            $this->serializePromotion(...),
            $this->promotionRepository->findForAdmin(),
        ));
    }

    #[Route('/api/admin/promotions/products', name: 'api_admin_promotion_products', methods: ['GET'])]
    public function products(): JsonResponse
    {
        return $this->json(array_map(
            static fn (Product $product): array => [
                'id' => $product->getId(),
                'name' => $product->getName(),
                'price' => $product->getPrice(),
            ],
            $this->productRepository->findBy(['published' => true], ['name' => 'ASC']),
        ));
    }

    #[Route('/api/admin/promotions', name: 'api_admin_promotions_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $validation = $this->validatePayload($request->getPayload()->all(), null);
        if ($validation['errors']) {
            return $this->json([
                'message' => 'Vérifiez les informations de la promotion.',
                'errors' => $validation['errors'],
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        if ($validation['published'] && $this->hasProductOverlap($validation, null)) {
            return $this->json([
                'message' => 'Un produit ne peut pas appartenir à deux promotions publiées sur des périodes qui se chevauchent.',
            ], Response::HTTP_CONFLICT);
        }

        $promotion = new Promotion();
        $this->applyPayload($promotion, $validation);
        $this->entityManager->persist($promotion);
        $this->entityManager->flush();

        return $this->json($this->serializePromotion($promotion), Response::HTTP_CREATED);
    }

    #[Route('/api/admin/promotions/{id}', name: 'api_admin_promotions_update', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function update(int $id, Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $promotion = $this->promotionRepository->find($id);
        if (!$promotion instanceof Promotion) {
            return $this->json(['message' => 'Promotion introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $validation = $this->validatePayload($request->getPayload()->all(), $promotion);
        if ($validation['errors']) {
            return $this->json([
                'message' => 'Vérifiez les informations de la promotion.',
                'errors' => $validation['errors'],
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        if ($validation['published'] && $this->hasProductOverlap($validation, $promotion->getId())) {
            return $this->json([
                'message' => 'Un produit ne peut pas appartenir à deux promotions publiées sur des périodes qui se chevauchent.',
            ], Response::HTTP_CONFLICT);
        }

        $this->applyPayload($promotion, $validation);
        $this->entityManager->flush();

        return $this->json($this->serializePromotion($promotion));
    }

    #[Route('/api/admin/promotions/{id}', name: 'api_admin_promotions_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function delete(int $id, Request $request): Response
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $promotion = $this->promotionRepository->find($id);
        if (!$promotion instanceof Promotion) {
            return $this->json(['message' => 'Promotion introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $this->entityManager->remove($promotion);
        $this->entityManager->flush();

        return new Response(null, Response::HTTP_NO_CONTENT);
    }

    /**
     * @param array<string, mixed> $payload
     *
     * @return array{
     *   errors: array<string, string>,
     *   title: string,
     *   description: string,
     *   titleEn: ?string,
     *   descriptionEn: ?string,
     *   discountPercent: ?int,
     *   startDate: ?\DateTimeImmutable,
     *   endDate: ?\DateTimeImmutable,
     *   productIds: list<int>,
     *   products: list<Product>,
     *   published: bool
     * }
     */
    private function validatePayload(array $payload, ?Promotion $promotion): array
    {
        $errors = [];
        $title = is_string($payload['title'] ?? null) ? trim($payload['title']) : '';
        if ('' === $title || (new UnicodeString($title))->length() > 120) {
            $errors['title'] = 'Le titre est obligatoire et ne peut pas dépasser 120 caractères.';
        }

        $description = is_string($payload['description'] ?? null) ? trim($payload['description']) : '';
        if ('' === $description || (new UnicodeString($description))->length() > 2000) {
            $errors['description'] = 'La description est obligatoire et ne peut pas dépasser 2 000 caractères.';
        }

        $titleEnInput = array_key_exists('titleEn', $payload)
            ? $payload['titleEn']
            : $promotion?->getTitleEn();
        $titleEn = null;
        if (null !== $titleEnInput) {
            if (!is_string($titleEnInput)) {
                $errors['titleEn'] = 'Le titre anglais doit être un texte valide.';
            } else {
                $titleEn = trim($titleEnInput);
                if ((new UnicodeString($titleEn))->length() > 120) {
                    $errors['titleEn'] = 'Le titre anglais ne peut pas dépasser 120 caractères.';
                }
                if ('' === $titleEn) {
                    $titleEn = null;
                }
            }
        }

        $descriptionEnInput = array_key_exists('descriptionEn', $payload)
            ? $payload['descriptionEn']
            : $promotion?->getDescriptionEn();
        $descriptionEn = null;
        if (null !== $descriptionEnInput) {
            if (!is_string($descriptionEnInput)) {
                $errors['descriptionEn'] = 'Le message anglais doit être un texte valide.';
            } else {
                $descriptionEn = trim($descriptionEnInput);
                if ((new UnicodeString($descriptionEn))->length() > 2000) {
                    $errors['descriptionEn'] = 'Le message anglais ne peut pas dépasser 2 000 caractères.';
                }
                if ('' === $descriptionEn) {
                    $descriptionEn = null;
                }
            }
        }

        $discountInput = $payload['discountPercent'] ?? null;
        $discountPercent = is_int($discountInput) || is_string($discountInput)
            ? filter_var($discountInput, FILTER_VALIDATE_INT)
            : false;
        if (false === $discountPercent || $discountPercent < 1 || $discountPercent > 99) {
            $errors['discountPercent'] = 'La remise doit être un pourcentage entier entre 1 et 99.';
            $discountPercent = null;
        }

        $startDate = $this->parseDate($payload['startDate'] ?? null);
        if (null === $startDate) {
            $errors['startDate'] = 'Indiquez une date de début valide.';
        }

        $endDate = $this->parseDate($payload['endDate'] ?? null);
        if (null === $endDate) {
            $errors['endDate'] = 'Indiquez une date de fin valide.';
        } elseif (null !== $startDate && $endDate < $startDate) {
            $errors['endDate'] = 'La date de fin doit être égale ou postérieure à la date de début.';
        }

        $productIds = [];
        $productIdsInput = $payload['productIds'] ?? null;
        if (!is_array($productIdsInput) || [] === $productIdsInput) {
            $errors['productIds'] = 'Sélectionnez au moins un produit publié.';
        } else {
            foreach ($productIdsInput as $productIdInput) {
                $productId = is_int($productIdInput) || is_string($productIdInput)
                    ? filter_var($productIdInput, FILTER_VALIDATE_INT)
                    : false;
                if (false === $productId || $productId < 1) {
                    $errors['productIds'] = 'La sélection des produits est invalide.';
                    $productIds = [];
                    break;
                }

                $productIds[] = $productId;
            }

            if (count(array_unique($productIds)) !== count($productIds)) {
                $errors['productIds'] = 'Un produit ne peut être sélectionné qu’une seule fois.';
            }
        }

        $products = [];
        if ([] !== $productIds && !isset($errors['productIds'])) {
            $foundProducts = $this->productRepository->findBy([
                'id' => $productIds,
                'published' => true,
            ]);
            if (count($foundProducts) !== count($productIds)) {
                $errors['productIds'] = 'Un ou plusieurs produits sélectionnés ne sont plus publiés.';
            } else {
                $products = array_values(array_filter(
                    $foundProducts,
                    static fn (mixed $product): bool => $product instanceof Product,
                ));
            }
        }

        $publishedInput = $payload['published'] ?? $promotion?->isPublished() ?? false;
        $published = filter_var($publishedInput, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if (null === $published) {
            $errors['published'] = 'Le statut de publication est invalide.';
            $published = false;
        }

        return [
            'errors' => $errors,
            'title' => $title,
            'description' => $description,
            'titleEn' => $titleEn,
            'descriptionEn' => $descriptionEn,
            'discountPercent' => $discountPercent,
            'startDate' => $startDate,
            'endDate' => $endDate,
            'productIds' => $productIds,
            'products' => $products,
            'published' => $published,
        ];
    }

    /**
     * @param array{
     *   errors: array<string, string>,
     *   title: string,
     *   description: string,
     *   titleEn: ?string,
     *   descriptionEn: ?string,
     *   discountPercent: ?int,
     *   startDate: ?\DateTimeImmutable,
     *   endDate: ?\DateTimeImmutable,
     *   productIds: list<int>,
     *   products: list<Product>,
     *   published: bool
     * } $validation
     */
    private function hasProductOverlap(array $validation, ?int $exceptPromotionId): bool
    {
        $startDate = $validation['startDate'];
        $endDate = $validation['endDate'];
        if (null === $startDate || null === $endDate) {
            return false;
        }

        return $this->promotionRepository->hasPublishedProductOverlap(
            $startDate,
            $endDate,
            $validation['productIds'],
            $exceptPromotionId,
        );
    }

    /**
     * @param array{
     *   errors: array<string, string>,
     *   title: string,
     *   description: string,
     *   titleEn: ?string,
     *   descriptionEn: ?string,
     *   discountPercent: ?int,
     *   startDate: ?\DateTimeImmutable,
     *   endDate: ?\DateTimeImmutable,
     *   productIds: list<int>,
     *   products: list<Product>,
     *   published: bool
     * } $validation
     */
    private function applyPayload(Promotion $promotion, array $validation): void
    {
        $discountPercent = $validation['discountPercent'];
        $startDate = $validation['startDate'];
        $endDate = $validation['endDate'];
        if (null === $discountPercent || null === $startDate || null === $endDate) {
            throw new \LogicException('Les données de promotion doivent être validées avant leur enregistrement.');
        }

        $promotion
            ->setTitle($validation['title'])
            ->setDescription($validation['description'])
            ->setTitleEn($validation['titleEn'])
            ->setDescriptionEn($validation['descriptionEn'])
            ->setDiscountPercent($discountPercent)
            ->setStartDate($startDate)
            ->setEndDate($endDate)
            ->setPublished($validation['published'])
            ->replaceProducts($validation['products']);
    }

    private function parseDate(mixed $value): ?\DateTimeImmutable
    {
        if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/D', $value)) {
            return null;
        }

        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $value);
        $errors = \DateTimeImmutable::getLastErrors();
        if (false === $date
            || (false !== $errors && ($errors['warning_count'] > 0 || $errors['error_count'] > 0))
            || $date->format('Y-m-d') !== $value) {
            return null;
        }

        return $date;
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

    /**
     * @return array<string, mixed>
     */
    private function serializePromotion(Promotion $promotion): array
    {
        $today = new \DateTimeImmutable('today');
        $status = !$promotion->isPublished()
            ? 'draft'
            : ($promotion->getStartDate() > $today
                ? 'scheduled'
                : ($promotion->getEndDate() < $today ? 'expired' : 'active'));

        return [
            'id' => $promotion->getId(),
            'title' => $promotion->getTitle(),
            'description' => $promotion->getDescription(),
            'titleEn' => $promotion->getTitleEn(),
            'descriptionEn' => $promotion->getDescriptionEn(),
            'discountPercent' => $promotion->getDiscountPercent(),
            'startDate' => $promotion->getStartDate()->format('Y-m-d'),
            'endDate' => $promotion->getEndDate()->format('Y-m-d'),
            'published' => $promotion->isPublished(),
            'status' => $status,
            'products' => array_map(
                static fn (Product $product): array => [
                    'id' => $product->getId(),
                    'name' => $product->getName(),
                    'price' => $product->getPrice(),
                ],
                $promotion->getProducts()->toArray(),
            ),
        ];
    }
}
