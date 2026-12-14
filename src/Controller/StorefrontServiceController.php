<?php

declare(strict_types=1);

namespace App\Controller;

use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;

final class StorefrontServiceController extends AbstractController
{
    #[Route('/services/{id}', name: 'storefront_service_detail', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function detailPage(int $id, CsrfTokenManagerInterface $csrfTokenManager): Response
    {
        $response = $this->render('home/index.html.twig', [
            'login_csrf_token' => $csrfTokenManager->getToken('authenticate')->getValue(),
            'order_csrf_token' => $csrfTokenManager->getToken('customer_order')->getValue(),
            'training_registration_csrf_token' => $csrfTokenManager->getToken('training_registration')->getValue(),
        ]);
        $response->setPrivate();
        $response->headers->addCacheControlDirective('no-store');

        return $response;
    }
}
