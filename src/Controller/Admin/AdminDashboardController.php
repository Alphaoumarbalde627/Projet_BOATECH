<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\Order;
use App\Repository\OrderRepository;
use App\Repository\ProductRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

final class AdminDashboardController extends AbstractController
{
    private const LOW_STOCK_THRESHOLD = 5;

    private const ORDER_STATUSES = [
        Order::STATUS_PENDING => ['label' => 'En attente', 'tone' => 'pending'],
        Order::STATUS_AWAITING_PAYMENT => ['label' => 'À payer', 'tone' => 'awaiting'],
        Order::STATUS_PAID => ['label' => 'Payées', 'tone' => 'paid'],
        Order::STATUS_DELIVERED => ['label' => 'Livrées', 'tone' => 'delivered'],
        Order::STATUS_CANCELLED => ['label' => 'Annulées', 'tone' => 'cancelled'],
    ];

    public function __construct(
        private readonly OrderRepository $orderRepository,
        private readonly ProductRepository $productRepository,
    ) {
    }

    #[Route('/api/admin/dashboard', name: 'api_admin_dashboard', methods: ['GET'])]
    public function index(Request $request): JsonResponse
    {
        $period = $request->query->get('period', 'month');
        if (!is_string($period) || !in_array($period, ['7days', '30days', 'month', 'year'], true)) {
            $period = 'month';
        }

        $today = new \DateTimeImmutable('today');
        $start = match ($period) {
            '7days' => $today->modify('-6 days'),
            '30days' => $today->modify('-29 days'),
            'year' => $today->setDate((int) $today->format('Y'), 1, 1),
            default => $today->modify('first day of this month'),
        };
        $end = $today->modify('+1 day');
        $periodDays = max(1, (int) $start->diff($end)->format('%a'));
        if ('month' === $period) {
            $previousStart = $start->modify('-1 month');
            $previousEnd = $start;
        } elseif ('year' === $period) {
            $previousStart = $start->modify('-1 year');
            $previousEnd = $previousStart->modify(sprintf('+%d days', $periodDays));
        } else {
            $previousEnd = $start;
            $previousStart = $previousEnd->modify(sprintf('-%d days', $periodDays));
        }

        $summary = $this->orderRepository->getDashboardSummary($start, $end);
        $previousSummary = $this->orderRepository->getDashboardSummary($previousStart, $previousEnd);
        $orderCounts = [];
        foreach ($this->orderRepository->findDashboardOrderBreakdown($start, $end) as $row) {
            $orderCounts[$row['status']] = (int) $row['count'];
        }

        $orders = array_map(
            static function (Order $order): array {
                $status = self::ORDER_STATUSES[$order->getStatus()] ?? ['label' => $order->getStatus(), 'tone' => 'pending'];

                return [
                    'id' => $order->getId(),
                    'reference' => $order->getReference(),
                    'customer' => $order->getCustomerName(),
                    'createdAt' => $order->getCreatedAt()->format(DATE_ATOM),
                    'total' => $order->getTotal(),
                    'status' => $order->getStatus(),
                    'statusLabel' => $status['label'],
                    'tone' => $status['tone'],
                ];
            },
            $this->orderRepository->findDashboardRecentOrders($start, $end),
        );

        return $this->json([
            'period' => $period,
            'generatedAt' => (new \DateTimeImmutable())->format(DATE_ATOM),
            'summary' => [
                'revenue' => $summary['revenue'],
                'orders' => $summary['orders'],
                'customers' => $summary['customers'],
                'products' => $this->productRepository->countForAdmin(),
                'lowStock' => $this->productRepository->countDashboardLowStock(self::LOW_STOCK_THRESHOLD),
                'previousRevenue' => $previousSummary['revenue'],
                'previousOrders' => $previousSummary['orders'],
                'previousCustomers' => $previousSummary['customers'],
                'lowStockThreshold' => self::LOW_STOCK_THRESHOLD,
            ],
            'salesSeries' => $this->buildSalesSeries(
                $period,
                $start,
                $end,
                $this->orderRepository->findDashboardRevenueEntries($start, $end),
            ),
            'orders' => $orders,
            'bestSellers' => array_map(
                static fn (array $item): array => [
                    'name' => $item['name'],
                    'quantity' => (int) $item['quantity'],
                    'revenue' => (int) $item['revenue'],
                ],
                $this->orderRepository->findDashboardBestSellers($start, $end),
            ),
            'stockAlerts' => array_map(
                static fn (array $product): array => [
                    'id' => (int) $product['id'],
                    'name' => $product['name'],
                    'stockQuantity' => (int) $product['stockQuantity'],
                ],
                $this->productRepository->findDashboardLowStock(self::LOW_STOCK_THRESHOLD),
            ),
            'orderBreakdown' => array_map(
                static function (string $status, array $metadata) use ($orderCounts, $summary): array {
                    $count = $orderCounts[$status] ?? 0;

                    return [
                        'status' => $status,
                        'label' => $metadata['label'],
                        'tone' => $metadata['tone'],
                        'count' => $count,
                        'percentage' => 0 === $summary['orders']
                            ? 0
                            : round($count / $summary['orders'] * 100, 1),
                    ];
                },
                array_keys(self::ORDER_STATUSES),
                array_values(self::ORDER_STATUSES),
            ),
        ]);
    }

    /**
     * @param list<array{createdAt: \DateTimeImmutable|string, total: int|string}> $entries
     *
     * @return list<array{label: string, value: int}>
     */
    private function buildSalesSeries(
        string $period,
        \DateTimeImmutable $start,
        \DateTimeImmutable $end,
        array $entries,
    ): array {
        $monthly = 'year' === $period;
        $format = $monthly ? 'Y-m' : 'Y-m-d';
        $totals = [];
        foreach ($entries as $entry) {
            $createdAt = $entry['createdAt'] instanceof \DateTimeImmutable
                ? $entry['createdAt']
                : new \DateTimeImmutable($entry['createdAt']);
            $key = $createdAt->format($format);
            $totals[$key] = ($totals[$key] ?? 0) + (int) $entry['total'];
        }

        $series = [];
        $cursor = $monthly ? $start->modify('first day of this month') : $start;
        $step = new \DateInterval($monthly ? 'P1M' : 'P1D');
        $monthLabels = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
        while ($cursor < $end) {
            $key = $cursor->format($format);
            $label = $monthly
                ? $monthLabels[(int) $cursor->format('n') - 1]
                : $cursor->format('d/m');
            $series[] = ['label' => $label, 'value' => $totals[$key] ?? 0];
            $cursor = $cursor->add($step);
        }

        return $series;
    }
}
