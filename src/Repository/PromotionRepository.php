<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Product;
use App\Entity\Promotion;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Promotion>
 */
class PromotionRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Promotion::class);
    }

    /**
     * @return list<Promotion>
     */
    public function findForAdmin(): array
    {
        return $this->createQueryBuilder('promotion')
            ->leftJoin('promotion.products', 'product')
            ->addSelect('product')
            ->orderBy('promotion.startDate', 'DESC')
            ->addOrderBy('promotion.id', 'DESC')
            ->getQuery()
            ->getResult();
    }

    /**
     * @return list<Promotion>
     */
    public function findActiveCampaigns(?\DateTimeImmutable $date = null): array
    {
        $day = ($date ?? new \DateTimeImmutable())->setTime(0, 0);

        return $this->createQueryBuilder('promotion')
            ->innerJoin('promotion.products', 'product')
            ->addSelect('product')
            ->andWhere('promotion.published = :published')
            ->andWhere('promotion.startDate <= :day')
            ->andWhere('promotion.endDate >= :day')
            ->andWhere('product.published = :productPublished')
            ->setParameter('published', true)
            ->setParameter('productPublished', true)
            ->setParameter('day', $day)
            ->orderBy('promotion.endDate', 'ASC')
            ->addOrderBy('promotion.id', 'ASC')
            ->getQuery()
            ->getResult();
    }

    public function findActiveForProduct(Product $product, ?\DateTimeImmutable $date = null): ?Promotion
    {
        $day = ($date ?? new \DateTimeImmutable())->setTime(0, 0);
        $promotion = $this->createQueryBuilder('promotion')
            ->innerJoin('promotion.products', 'product')
            ->addSelect('product')
            ->andWhere('promotion.published = :published')
            ->andWhere('promotion.startDate <= :day')
            ->andWhere('promotion.endDate >= :day')
            ->andWhere('product = :product')
            ->setParameter('published', true)
            ->setParameter('day', $day)
            ->setParameter('product', $product)
            ->getQuery()
            ->getOneOrNullResult();

        return $promotion instanceof Promotion ? $promotion : null;
    }

    /**
     * @param list<int> $productIds
     */
    public function hasPublishedProductOverlap(
        \DateTimeImmutable $startDate,
        \DateTimeImmutable $endDate,
        array $productIds,
        ?int $exceptPromotionId = null,
    ): bool {
        if ([] === $productIds) {
            return false;
        }

        $queryBuilder = $this->createQueryBuilder('promotion')
            ->select('COUNT(DISTINCT promotion.id)')
            ->innerJoin('promotion.products', 'product')
            ->andWhere('promotion.published = :published')
            ->andWhere('promotion.startDate <= :endDate')
            ->andWhere('promotion.endDate >= :startDate')
            ->andWhere('product.id IN (:productIds)')
            ->setParameter('published', true)
            ->setParameter('endDate', $endDate)
            ->setParameter('startDate', $startDate)
            ->setParameter('productIds', $productIds);

        if (null !== $exceptPromotionId) {
            $queryBuilder
                ->andWhere('promotion.id != :exceptPromotionId')
                ->setParameter('exceptPromotionId', $exceptPromotionId);
        }

        return (int) $queryBuilder->getQuery()->getSingleScalarResult() > 0;
    }
}
