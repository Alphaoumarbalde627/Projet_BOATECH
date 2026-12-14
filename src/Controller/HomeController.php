<?php

namespace App\Controller;

use App\Entity\Product;
use App\Entity\Promotion;
use App\Entity\ServiceOffering;
use App\Entity\Testimonial;
use App\Entity\Training;
use App\Repository\CategoryRepository;
use App\Repository\ProductRepository;
use App\Repository\PromotionRepository;
use App\Repository\ServiceOfferingRepository;
use App\Repository\TestimonialRepository;
use App\Repository\TrainingRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;

final class HomeController extends AbstractController
{
    #[Route('/', name: 'home', methods: ['GET'])]
    public function index(CsrfTokenManagerInterface $csrfTokenManager): Response
    {
        $response = $this->render('home/index.html.twig', [
            'login_csrf_token' => $csrfTokenManager->getToken('authenticate')->getValue(),
            'order_csrf_token' => $csrfTokenManager->getToken('customer_order')->getValue(),
            'training_registration_csrf_token' => $csrfTokenManager->getToken('training_registration')->getValue(),
            'testimonial_submission_csrf_token' => $csrfTokenManager->getToken('testimonial_submission')->getValue(),
        ]);
        $response->setPrivate();
        $response->headers->addCacheControlDirective('no-store');

        return $response;
    }

    #[Route('/api/homepage', name: 'api_homepage', methods: ['GET'])]
    public function homepage(
        CategoryRepository $categoryRepository,
        ProductRepository $productRepository,
        PromotionRepository $promotionRepository,
        ServiceOfferingRepository $serviceRepository,
        TestimonialRepository $testimonialRepository,
        TrainingRepository $trainingRepository,
    ): JsonResponse {
        $activePromotions = $promotionRepository->findActiveCampaigns();
        $promotionByProductId = [];
        foreach ($activePromotions as $promotion) {
            foreach ($promotion->getProducts() as $product) {
                $productId = $product->getId();
                if (null !== $productId) {
                    $promotionByProductId[$productId] = $promotion;
                }
            }
        }

        $featuredProducts = [];
        foreach ($activePromotions as $promotion) {
            foreach ($promotion->getProducts() as $product) {
                $productId = $product->getId();
                if (null !== $productId && !isset($featuredProducts[$productId])) {
                    $featuredProducts[$productId] = $product;
                }
            }
        }
        foreach ($productRepository->findFeaturedProducts() as $product) {
            $productId = $product->getId();
            if (null !== $productId && !isset($featuredProducts[$productId])) {
                $featuredProducts[$productId] = $product;
            }
        }

        $featuredPromotion = $activePromotions[0] ?? null;

        return $this->json([
            'categories' => array_map(
                static fn (array $category): array => [
                    'id' => $category['id'],
                    'name' => $category['name'],
                    'nameEn' => $category['nameEn'],
                    'image' => null === $category['imageName']
                        ? null
                        : '/uploads/products/'.$category['imageName'],
                ],
                $categoryRepository->findForHomepage(),
            ),
            'products' => array_map(
                static function (Product $product) use ($promotionByProductId): array {
                    $promotion = $promotionByProductId[$product->getId()] ?? null;

                    return [
                        'id' => $product->getId(),
                        'name' => $product->getName(),
                        'nameEn' => $product->getNameEn(),
                        'category' => $product->getCategory()->getName(),
                        'categoryEn' => $product->getCategory()->getNameEn(),
                        'price' => $promotion instanceof Promotion
                            ? $promotion->discountedPrice($product->getPrice())
                            : $product->getPrice(),
                        'oldPrice' => $promotion instanceof Promotion ? $product->getPrice() : null,
                        'discountPercent' => $promotion instanceof Promotion ? $promotion->getDiscountPercent() : null,
                        'badge' => $promotion instanceof Promotion ? sprintf('-%d%%', $promotion->getDiscountPercent()) : null,
                        'image' => null === $product->getImageName()
                            ? null
                            : '/uploads/products/'.$product->getImageName(),
                    ];
                },
                array_slice(array_values($featuredProducts), 0, 8),
            ),
            'promotion' => $featuredPromotion instanceof Promotion ? [
                'id' => $featuredPromotion->getId(),
                'title' => $featuredPromotion->getTitle(),
                'description' => $featuredPromotion->getDescription(),
                'titleEn' => $featuredPromotion->getTitleEn(),
                'descriptionEn' => $featuredPromotion->getDescriptionEn(),
                'discountPercent' => $featuredPromotion->getDiscountPercent(),
                'startDate' => $featuredPromotion->getStartDate()->format('Y-m-d'),
                'endDate' => $featuredPromotion->getEndDate()->format('Y-m-d'),
                'productCount' => $featuredPromotion->getProducts()->count(),
            ] : null,
            'services' => array_map(
                static fn (ServiceOffering $service): array => [
                    'id' => $service->getId(),
                    'title' => $service->getTitle(),
                    'titleEn' => $service->getTitleEn(),
                    'description' => $service->getDescription(),
                    'descriptionEn' => $service->getDescriptionEn(),
                    'image' => null === $service->getImageName()
                        ? null
                        : '/uploads/products/'.$service->getImageName(),
                ],
                $serviceRepository->findPublishedForHomepage(),
            ),
            'testimonials' => array_map(
                static fn (Testimonial $testimonial): array => [
                    'id' => $testimonial->getId(),
                    'quote' => $testimonial->getQuote(),
                    'quoteEn' => $testimonial->getQuoteEn(),
                    'authorName' => $testimonial->getAuthorName(),
                    'role' => $testimonial->getRole(),
                    'roleEn' => $testimonial->getRoleEn(),
                    'createdAt' => $testimonial->getCreatedAt()->format(DATE_ATOM),
                ],
                $testimonialRepository->findApprovedForHomepage(),
            ),
            'trainings' => array_map(
                static fn (Training $training): array => [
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
                ],
                $trainingRepository->findPublishedForHomepage(),
            ),
            'commitments' => [
                ['title' => 'Produits de qualité', 'description' => 'Sélection rigoureuse de produits certifiés de marques reconnues.', 'icon' => '🏆'],
                ['title' => 'Solutions sur mesure', 'description' => 'Développement adapté aux réalités du marché guinéen.', 'icon' => '💡'],
                ['title' => 'Accompagnement pro', 'description' => 'Suivi personnalisé à chaque étape de votre projet.', 'icon' => '🤝'],
                ['title' => 'Formation pratique', 'description' => 'Formations 80 % pratiques dispensées par des experts locaux.', 'icon' => '🎓'],
                ['title' => 'Service client', 'description' => 'Équipe réactive disponible pour vous accompagner.', 'icon' => '☎️'],
            ],
        ]);
    }

}
