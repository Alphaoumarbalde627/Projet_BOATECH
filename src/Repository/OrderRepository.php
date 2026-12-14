<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Order;
use App\Entity\OrderItem;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Order>
 */
class OrderRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Order::class);
    }

    /**
     * @return list<Order>
     */
    public function findForAdmin(?string $status = null, bool $history = false): array
    {
        $queryBuilder = $this->createQueryBuilder('o')
            ->leftJoin('o.items', 'i')
            ->addSelect('i')
            ->orderBy('o.createdAt', 'DESC')
            ->addOrderBy('o.id', 'DESC')
            ->andWhere($history ? 'o.status IN (:archivedStatuses)' : 'o.status NOT IN (:archivedStatuses)')
            ->setParameter('archivedStatuses', Order::ARCHIVED_STATUSES);

        if (null !== $status) {
            $queryBuilder->andWhere('o.status = :status')
                ->setParameter('status', $status);
        }

        return $queryBuilder->getQuery()->getResult();
    }

    public function findOneWithItems(int $id): ?Order
    {
        $order = $this->createQueryBuilder('o')
            ->leftJoin('o.items', 'i')
            ->addSelect('i')
            ->andWhere('o.id = :id')
            ->setParameter('id', $id)
            ->getQuery()
            ->getOneOrNullResult();

        return $order instanceof Order ? $order : null;
    }

    public function countPending(): int
    {
        return (int) $this->createQueryBuilder('o')
            ->select('COUNT(o.id)')
            ->andWhere('o.status = :status')
            ->setParameter('status', Order::STATUS_PENDING)
            ->getQuery()
            ->getSingleScalarResult();
    }

    public function countAwaitingPayment(): int
    {
        return (int) $this->createQueryBuilder('o')
            ->select('COUNT(o.id)')
            ->andWhere('o.status = :status')
            ->setParameter('status', Order::STATUS_AWAITING_PAYMENT)
            ->getQuery()
            ->getSingleScalarResult();
    }

    /**
     * @return array{orders: int, customers: int, revenue: int}
     */
    public function getDashboardSummary(
        \DateTimeImmutable $start,
        \DateTimeImmutable $end,
    ): array {
        $summary = $this->createQueryBuilder('o')
            ->select('COUNT(o.id) AS orders')
            ->addSelect('COUNT(DISTINCT o.customerPhone) AS customers')
            ->addSelect('SUM(CASE WHEN o.status IN (:revenueStatuses) THEN o.total ELSE 0 END) AS revenue')
            ->andWhere('o.createdAt >= :start')
            ->andWhere('o.createdAt < :end')
            ->setParameter('start', $start)
            ->setParameter('end', $end)
            ->setParameter('revenueStatuses', [Order::STATUS_PAID, Order::STATUS_DELIVERED])
            ->getQuery()
            ->getSingleResult();

        return [
            'orders' => (int) $summary['orders'],
            'customers' => (int) $summary['customers'],
            'revenue' => (int) ($summary['revenue'] ?? 0),
        ];
    }

    /**
     * @return list<array{createdAt: \DateTimeImmutable, total: int}>
     */
    public function findDashboardRevenueEntries(
        \DateTimeImmutable $start,
        \DateTimeImmutable $end,
    ): array {
        return $this->createQueryBuilder('o')
            ->select('o.createdAt AS createdAt')
            ->addSelect('o.total AS total')
            ->andWhere('o.status IN (:revenueStatuses)')
            ->andWhere('o.createdAt >= :start')
            ->andWhere('o.createdAt < :end')
            ->setParameter('revenueStatuses', [Order::STATUS_PAID, Order::STATUS_DELIVERED])
            ->setParameter('start', $start)
            ->setParameter('end', $end)
            ->orderBy('o.createdAt', 'ASC')
            ->getQuery()
            ->getArrayResult();
    }

    /**
     * @return list<array{status: string, count: int}>
     */
    public function findDashboardOrderBreakdown(
        \DateTimeImmutable $start,
        \DateTimeImmutable $end,
    ): array {
        return $this->createQueryBuilder('o')
            ->select('o.status AS status')
            ->addSelect('COUNT(o.id) AS count')
            ->andWhere('o.createdAt >= :start')
            ->andWhere('o.createdAt < :end')
            ->setParameter('start', $start)
            ->setParameter('end', $end)
            ->groupBy('o.status')
            ->getQuery()
            ->getArrayResult();
    }

    /**
     * @return list<Order>
     */
    public function findDashboardRecentOrders(
        \DateTimeImmutable $start,
        \DateTimeImmutable $end,
        int $limit = 6,
    ): array {
        return $this->createQueryBuilder('o')
            ->andWhere('o.createdAt >= :start')
            ->andWhere('o.createdAt < :end')
            ->setParameter('start', $start)
            ->setParameter('end', $end)
            ->orderBy('o.createdAt', 'DESC')
            ->addOrderBy('o.id', 'DESC')
            ->setMaxResults($limit)
            ->getQuery()
            ->getResult();
    }

    /**
     * @return list<array{name: string, quantity: int, revenue: int}>
     */
    public function findDashboardBestSellers(
        \DateTimeImmutable $start,
        \DateTimeImmutable $end,
        int $limit = 5,
    ): array {
        return $this->getEntityManager()->createQueryBuilder()
            ->select('item.productName AS name')
            ->addSelect('SUM(item.quantity) AS quantity')
            ->addSelect('SUM(item.quantity * item.unitPrice) AS revenue')
            ->from(OrderItem::class, 'item')
            ->innerJoin('item.order', 'o')
            ->andWhere('o.status IN (:revenueStatuses)')
            ->andWhere('o.createdAt >= :start')
            ->andWhere('o.createdAt < :end')
            ->setParameter('revenueStatuses', [Order::STATUS_PAID, Order::STATUS_DELIVERED])
            ->setParameter('start', $start)
            ->setParameter('end', $end)
            ->groupBy('item.productName')
            ->orderBy('quantity', 'DESC')
            ->addOrderBy('item.productName', 'ASC')
            ->setMaxResults($limit)
            ->getQuery()
            ->getArrayResult();
    }
}
