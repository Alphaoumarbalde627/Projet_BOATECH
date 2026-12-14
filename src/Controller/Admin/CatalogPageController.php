<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\User;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;

final class CatalogPageController extends AbstractController
{
    #[Route(
        '/admin/{section}',
        name: 'admin_catalog',
        requirements: ['section' => 'products|categories|stock|orders|services|trainings|training-registrations|promotions|testimonials|settings'],
        methods: ['GET'],
    )]
    public function index(
        string $section,
        CsrfTokenManagerInterface $csrfTokenManager,
    ): Response {
        $user = $this->getUser();
        $response = $this->render('home/index.html.twig', [
            'user_identifier' => $user?->getUserIdentifier() ?? '',
            'user_first_name' => $user instanceof User ? $user->getFirstName() ?? '' : '',
            'user_last_name' => $user instanceof User ? $user->getLastName() ?? '' : '',
            'logout_csrf_token' => $csrfTokenManager->getToken('logout')->getValue(),
            'admin_csrf_token' => $csrfTokenManager->getToken('admin_catalog')->getValue(),
        ]);
        $response->setPrivate();
        $response->headers->addCacheControlDirective('no-store');

        return $response;
    }

    #[Route('/admin/orders/{id}', name: 'admin_order_detail', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function orderDetailsPage(CsrfTokenManagerInterface $csrfTokenManager): Response
    {
        $response = $this->render('home/index.html.twig', [
            'user_identifier' => $this->getUser()?->getUserIdentifier() ?? '',
            'logout_csrf_token' => $csrfTokenManager->getToken('logout')->getValue(),
            'admin_csrf_token' => $csrfTokenManager->getToken('admin_catalog')->getValue(),
        ]);
        $response->setPrivate();
        $response->headers->addCacheControlDirective('no-store');

        return $response;
    }
}
