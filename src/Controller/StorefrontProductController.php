<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\Product;
use App\Entity\Promotion;
use App\Repository\ProductRepository;
use App\Repository\PromotionRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;

final class StorefrontProductController extends AbstractController
{
    private const PRODUCTS_PER_PAGE = 8;

    #[Route('/boutique', name: 'storefront_products', methods: ['GET'])]
    public function catalogPage(CsrfTokenManagerInterface $csrfTokenManager): Response
    {
        return $this->renderStorefrontPage($csrfTokenManager);
    }

    #[Route('/categories', name: 'storefront_categories', methods: ['GET'])]
    public function categoriesPage(CsrfTokenManagerInterface $csrfTokenManager): Response
    {
        return $this->renderStorefrontPage($csrfTokenManager);
    }

    #[Route('/produits/{id}', name: 'storefront_product_detail', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function productPage(int $id, CsrfTokenManagerInterface $csrfTokenManager): Response
    {
        return $this->renderStorefrontPage($csrfTokenManager);
    }

    #[Route('/panier', name: 'storefront_cart', methods: ['GET'])]
    public function cartPage(CsrfTokenManagerInterface $csrfTokenManager): Response
    {
        return $this->renderStorefrontPage($csrfTokenManager);
    }

    #[Route('/api/products', name: 'api_storefront_products', methods: ['GET'])]
    public function products(
        \Symfony\Component\HttpFoundation\Request $request,
        ProductRepository $productRepository,
        PromotionRepository $promotionRepository,
    ): JsonResponse {
        $pageInput = $request->query->all()['page'] ?? '1';
        if (!is_int($pageInput) && !is_string($pageInput)) {
            return $this->json(['message' => 'Le numéro de page doit être un entier positif.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $page = filter_var($pageInput, FILTER_VALIDATE_INT);
        if (false === $page || $page < 1) {
            return $this->json(['message' => 'Le numéro de page doit être un entier positif.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $total = $productRepository->countPublished();
        $pages = max(1, (int) ceil($total / self::PRODUCTS_PER_PAGE));
        $page = min($page, $pages);
        $promotionByProductId = $this->activePromotionMap($promotionRepository);

        return $this->json([
            'items' => array_map(
                fn (Product $product): array => $this->serializeProduct(
                    $product,
                    $promotionByProductId[$product->getId()] ?? null,
                ),
                $productRepository->findPublishedPage($page, self::PRODUCTS_PER_PAGE),
            ),
            'page' => $page,
            'perPage' => self::PRODUCTS_PER_PAGE,
            'total' => $total,
            'pages' => $pages,
        ]);
    }

    #[Route('/api/products/{id}', name: 'api_storefront_product_detail', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function product(
        int $id,
        ProductRepository $productRepository,
        PromotionRepository $promotionRepository,
    ): JsonResponse
    {
        $product = $productRepository->findPublishedById($id);
        if (!$product instanceof Product) {
            return $this->json(['message' => 'Rupture de produit : cet article n’existe plus ou n’est pas disponible.'], Response::HTTP_NOT_FOUND);
        }

        return $this->json($this->serializeProduct(
            $product,
            $promotionRepository->findActiveForProduct($product),
        ));
    }

    /**
     * @return array<int, Promotion>
     */
    private function activePromotionMap(PromotionRepository $promotionRepository): array
    {
        $promotions = [];
        foreach ($promotionRepository->findActiveCampaigns() as $promotion) {
            foreach ($promotion->getProducts() as $product) {
                $productId = $product->getId();
                if (null !== $productId) {
                    $promotions[$productId] = $promotion;
                }
            }
        }

        return $promotions;
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeProduct(Product $product, ?Promotion $promotion = null): array
    {
        return [
            'id' => $product->getId(),
            'name' => $product->getName(),
            'nameEn' => $product->getNameEn(),
            'category' => $product->getCategory()->getName(),
            'categoryEn' => $product->getCategory()->getNameEn(),
            'description' => $product->getDescription(),
            'descriptionEn' => $product->getDescriptionEn(),
            'price' => $promotion?->discountedPrice($product->getPrice()) ?? $product->getPrice(),
            'oldPrice' => null !== $promotion ? $product->getPrice() : null,
            'discountPercent' => $promotion?->getDiscountPercent(),
            'stockQuantity' => $product->getStockQuantity(),
            'image' => null === $product->getImageName()
                ? null
                : '/uploads/products/'.$product->getImageName(),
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
