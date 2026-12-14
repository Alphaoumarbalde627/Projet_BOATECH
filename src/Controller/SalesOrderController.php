<?php

declare(strict_types=1);

namespace App\Controller;

use App\Entity\Order;
use App\Entity\Product;
use App\Repository\OrderRepository;
use App\Repository\ProductRepository;
use App\Repository\PromotionRepository;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\String\UnicodeString;

final class SalesOrderController extends AbstractController
{
    private const MAX_LINES = 30;
    private const MAX_QUANTITY = 100;
    private const MAX_TOTAL = 2147483647;

    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly ProductRepository $productRepository,
        private readonly OrderRepository $orderRepository,
        private readonly PromotionRepository $promotionRepository,
    ) {
    }

    #[Route('/api/orders', name: 'api_customer_order_create', methods: ['POST'])]
    public function create(Request $request): JsonResponse
    {
        if (!$this->isCsrfTokenValid('customer_order', $request->headers->get('X-CSRF-Token'))) {
            return $this->json(['message' => 'Votre session a expiré. Rechargez la page puis réessayez.'], Response::HTTP_FORBIDDEN);
        }

        $payload = $request->getPayload()->all();
        $name = is_string($payload['customerName'] ?? null) ? trim($payload['customerName']) : '';
        $phone = is_string($payload['customerPhone'] ?? null) ? trim($payload['customerPhone']) : '';
        $address = is_string($payload['deliveryAddress'] ?? null) ? trim($payload['deliveryAddress']) : '';
        $paymentMethod = $payload['paymentMethod'] ?? null;
        $errors = [];

        if ('' === $name || (new UnicodeString($name))->length() > 160) {
            $errors['customerName'] = 'Le nom est obligatoire et ne peut pas dépasser 160 caractères.';
        }
        if (strlen($phone) < 7 || strlen($phone) > 30) {
            $errors['customerPhone'] = 'Indiquez un numéro de téléphone valide (7 à 30 caractères).';
        }
        if (strlen($address) < 8 || strlen($address) > 2000) {
            $errors['deliveryAddress'] = 'L’adresse de livraison doit contenir entre 8 et 2 000 caractères.';
        }
        if (!is_string($paymentMethod) || !in_array($paymentMethod, Order::PAYMENT_METHODS, true)) {
            $errors['paymentMethod'] = 'Choisissez un moyen de paiement valide.';
            $paymentMethod = null;
        }

        $lines = $this->parseLines($payload['items'] ?? null);
        if (null === $lines) {
            $errors['items'] = 'Le panier est vide ou contient des articles invalides.';
        }
        if ($errors) {
            return $this->json(['message' => 'Vérifiez les informations de la commande.', 'errors' => $errors], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $connection = $this->entityManager->getConnection();
        $connection->beginTransaction();
        try {
            $products = [];
            $total = 0;
            foreach ($lines as $id => $quantity) {
                $product = $this->productRepository->find($id, LockMode::PESSIMISTIC_WRITE);
                if (!$product instanceof Product || !$product->isPublished()) {
                    $connection->rollBack();

                    return $this->json([
                        'message' => 'Rupture de produit : un article du panier n’existe plus ou n’est plus disponible. Actualisez votre panier.',
                    ], Response::HTTP_CONFLICT);
                }
                if ($product->getStockQuantity() < $quantity) {
                    $connection->rollBack();

                    return $this->json([
                        'message' => 0 === $product->getStockQuantity()
                            ? sprintf('Rupture de produit : « %s » n’est plus disponible.', $product->getName())
                            : sprintf('Stock insuffisant pour « %s » (disponible : %d).', $product->getName(), $product->getStockQuantity()),
                    ], Response::HTTP_CONFLICT);
                }

                $promotion = $this->promotionRepository->findActiveForProduct($product);
                $unitPrice = $promotion?->discountedPrice($product->getPrice()) ?? $product->getPrice();
                if ($unitPrice > intdiv(self::MAX_TOTAL - $total, $quantity)) {
                    $connection->rollBack();

                    return $this->json(['message' => 'Le montant total de la commande dépasse la limite autorisée.'], Response::HTTP_UNPROCESSABLE_ENTITY);
                }

                $total += $unitPrice * $quantity;
                $products[$id] = [$product, $quantity, $unitPrice];
            }

            $order = new Order(
                sprintf('BT-%s-%s', (new \DateTimeImmutable())->format('Ymd'), strtoupper(bin2hex(random_bytes(8)))),
                $name,
                $phone,
                $address,
                $paymentMethod,
            );
            foreach ($products as [$product, $quantity, $unitPrice]) {
                $order->addItem($product, $quantity, $unitPrice);
                $product->setStockQuantity($product->getStockQuantity() - $quantity);
            }

            $this->entityManager->persist($order);
            $this->entityManager->flush();
            $connection->commit();

            return $this->json($this->serializeOrder($order), Response::HTTP_CREATED);
        } catch (\Throwable $exception) {
            if ($connection->isTransactionActive()) {
                $connection->rollBack();
            }

            throw $exception;
        }
    }

    #[Route('/api/admin/orders', name: 'api_admin_orders_list', methods: ['GET'])]
    public function list(Request $request): JsonResponse
    {
        $view = $request->query->getString('view', 'current');
        $status = $request->query->getString('status');
        if (!in_array($view, ['current', 'history'], true)) {
            return $this->json(['message' => 'La liste de commandes demandée est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }
        if ('' !== $status && !in_array($status, Order::STATUSES, true)) {
            return $this->json(['message' => 'Le filtre de statut est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }
        if ('' !== $status && in_array($status, Order::ARCHIVED_STATUSES, true) !== ('history' === $view)) {
            return $this->json(['message' => 'Le statut ne correspond pas à cette liste de commandes.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        return $this->json([
            'items' => array_map(
                $this->serializeOrder(...),
                $this->orderRepository->findForAdmin('' === $status ? null : $status, 'history' === $view),
            ),
            'statuses' => Order::STATUSES,
            'view' => $view,
        ]);
    }

    #[Route('/api/admin/orders/pending-count', name: 'api_admin_orders_pending_count', methods: ['GET'])]
    public function pendingCount(): JsonResponse
    {
        return $this->json(['count' => $this->orderRepository->countPending()]);
    }

    #[Route('/api/admin/orders/counts', name: 'api_admin_orders_counts', methods: ['GET'])]
    public function orderCounts(): JsonResponse
    {
        return $this->json([
            'pending' => $this->orderRepository->countPending(),
            'awaitingPayment' => $this->orderRepository->countAwaitingPayment(),
        ]);
    }

    #[Route('/api/admin/orders/{id}', name: 'api_admin_order_detail', requirements: ['id' => '\d+'], methods: ['GET'])]
    public function detail(int $id): JsonResponse
    {
        $order = $this->orderRepository->findOneWithItems($id);
        if (!$order instanceof Order) {
            return $this->json(['message' => 'Commande introuvable.'], Response::HTTP_NOT_FOUND);
        }

        return $this->json($this->serializeOrder($order));
    }

    #[Route('/api/admin/orders/{id}/status', name: 'api_admin_order_status', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function updateStatus(int $id, Request $request): JsonResponse
    {
        if (!$this->isCsrfTokenValid('admin_catalog', $request->headers->get('X-CSRF-Token'))) {
            return $this->json(['message' => 'Votre session a expiré. Rechargez la page puis réessayez.'], Response::HTTP_FORBIDDEN);
        }

        $status = $request->getPayload()->get('status');
        if (!is_string($status) || !in_array($status, Order::STATUSES, true)) {
            return $this->json(['message' => 'Le statut sélectionné est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $connection = $this->entityManager->getConnection();
        $connection->beginTransaction();
        try {
            $order = $this->entityManager->find(Order::class, $id, LockMode::PESSIMISTIC_WRITE);
            if (!$order instanceof Order) {
                $connection->rollBack();

                return $this->json(['message' => 'Commande introuvable.'], Response::HTTP_NOT_FOUND);
            }
            if (!$order->canTransitionTo($status)) {
                $connection->rollBack();

                return $this->json(['message' => 'Cette commande ne peut pas passer à ce statut.'], Response::HTTP_CONFLICT);
            }

            if (Order::STATUS_CANCELLED === $status) {
                foreach ($order->getItems() as $item) {
                    $product = $item->getProduct();
                    if (null !== $product) {
                        $lockedProduct = $this->productRepository->find($product->getId(), LockMode::PESSIMISTIC_WRITE);
                        if ($lockedProduct instanceof Product) {
                            $lockedProduct->setStockQuantity($lockedProduct->getStockQuantity() + $item->getQuantity());
                        }
                    }
                }
            }

            $order->transitionTo($status);
            $this->entityManager->flush();
            $connection->commit();

            return $this->json($this->serializeOrder($order));
        } catch (\Throwable $exception) {
            if ($connection->isTransactionActive()) {
                $connection->rollBack();
            }

            throw $exception;
        }
    }

    /**
     * @return array<int, int>|null
     */
    private function parseLines(mixed $input): ?array
    {
        if (!is_array($input) || !array_is_list($input) || [] === $input || count($input) > self::MAX_LINES) {
            return null;
        }

        $lines = [];
        foreach ($input as $line) {
            if (!is_array($line)) {
                return null;
            }
            $idInput = $line['productId'] ?? null;
            $quantityInput = $line['quantity'] ?? null;
            $id = is_int($idInput) || is_string($idInput) ? filter_var($idInput, FILTER_VALIDATE_INT) : false;
            $quantity = is_int($quantityInput) || is_string($quantityInput)
                ? filter_var($quantityInput, FILTER_VALIDATE_INT)
                : false;
            if (false === $id || $id < 1 || false === $quantity || $quantity < 1 || $quantity > self::MAX_QUANTITY || isset($lines[$id])) {
                return null;
            }

            $lines[$id] = $quantity;
        }

        ksort($lines);

        return $lines;
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeOrder(Order $order): array
    {
        return [
            'id' => $order->getId(),
            'reference' => $order->getReference(),
            'customerName' => $order->getCustomerName(),
            'customerPhone' => $order->getCustomerPhone(),
            'deliveryAddress' => $order->getDeliveryAddress(),
            'paymentMethod' => $order->getPaymentMethod(),
            'status' => $order->getStatus(),
            'total' => $order->getTotal(),
            'createdAt' => $order->getCreatedAt()->format(DATE_ATOM),
            'items' => array_map(
                static fn ($item): array => [
                    'name' => $item->getProductName(),
                    'image' => null === $item->getProductImage()
                        ? null
                        : '/uploads/products/'.$item->getProductImage(),
                    'unitPrice' => $item->getUnitPrice(),
                    'quantity' => $item->getQuantity(),
                ],
                $order->getItems()->toArray(),
            ),
        ];
    }
}
