<?php

namespace App\Controller\Admin;

use App\Entity\User;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;

final class DashboardController extends AbstractController
{
    #[Route('/admin/dashboard', name: 'admin_dashboard', methods: ['GET'])]
    public function index(CsrfTokenManagerInterface $csrfTokenManager): Response
    {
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
}