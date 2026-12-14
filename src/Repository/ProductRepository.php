<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Product;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\ORM\QueryBuilder;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\String\UnicodeString;

/**
 * @extends ServiceEntityRepository<Product>
 */
class ProductRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Product::class);
    }

    /**
     * @return list<Product>
     */
    public function findForAdmin(
        string $search = '',
        ?int $categoryId = null,
        ?bool $published = null,
        int $page = 1,
        int $perPage = 10,
    ): array
    {
        return $this->createAdminQueryBuilder($search, $categoryId, $published)
            ->addSelect('c')
            ->orderBy('p.updatedAt', 'DESC')
            ->addOrderBy('p.id', 'DESC')
            ->setFirstResult(($page - 1) * $perPage)
            ->setMaxResults($perPage)
            ->getQuery()
            ->getResult();
    }

    public function countForAdmin(string $search = '', ?int $categoryId = null, ?bool $published = null): int
    {
        return (int) $this->createAdminQueryBuilder($search, $categoryId, $published)
            ->select('COUNT(DISTINCT p.id)')
            ->getQuery()
            ->getSingleScalarResult();
    }

    /**
     * @return list<Product>
     */
    public function findFeaturedProducts(int $limit = 8): array
    {
        return $this->createQueryBuilder('p')
            ->innerJoin('p.category', 'c')
            ->addSelect('c')
            ->andWhere('p.published = :published')
            ->setParameter('published', true)
            ->orderBy('p.createdAt', 'DESC')
            ->setMaxResults($limit)
            ->getQuery()
            ->getResult();
    }

    /**
     * @return list<Product>
     */
    public function findPublishedPage(int $page, int $perPage): array
    {
        return $this->createQueryBuilder('p')
            ->innerJoin('p.category', 'c')
            ->addSelect('c')
            ->andWhere('p.published = :published')
            ->setParameter('published', true)
            ->orderBy('p.createdAt', 'DESC')
            ->addOrderBy('p.id', 'DESC')
            ->setFirstResult(($page - 1) * $perPage)
            ->setMaxResults($perPage)
            ->getQuery()
            ->getResult();
    }

    public function countPublished(): int
    {
        return (int) $this->createQueryBuilder('p')
            ->select('COUNT(p.id)')
            ->andWhere('p.published = :published')
            ->setParameter('published', true)
            ->getQuery()
            ->getSingleScalarResult();
    }

    public function countDashboardLowStock(int $threshold): int
    {
        return (int) $this->createQueryBuilder('p')
            ->select('COUNT(p.id)')
            ->andWhere('p.stockQuantity <= :threshold')
            ->setParameter('threshold', $threshold)
            ->getQuery()
            ->getSingleScalarResult();
    }

    /**
     * @return list<array{id: int, name: string, stockQuantity: int}>
     */
    public function findDashboardLowStock(int $threshold, int $limit = 5): array
    {
        return $this->createQueryBuilder('p')
            ->select('p.id AS id')
            ->addSelect('p.name AS name')
            ->addSelect('p.stockQuantity AS stockQuantity')
            ->andWhere('p.stockQuantity <= :threshold')
            ->setParameter('threshold', $threshold)
            ->orderBy('p.stockQuantity', 'ASC')
            ->addOrderBy('p.name', 'ASC')
            ->setMaxResults($limit)
            ->getQuery()
            ->getArrayResult();
    }

    public function findPublishedById(int $id): ?Product
    {
        $product = $this->createQueryBuilder('p')
            ->innerJoin('p.category', 'c')
            ->addSelect('c')
            ->andWhere('p.id = :id')
            ->andWhere('p.published = :published')
            ->setParameter('id', $id)
            ->setParameter('published', true)
            ->getQuery()
            ->getOneOrNullResult();

        return $product instanceof Product ? $product : null;
    }

    private function createAdminQueryBuilder(
        string $search,
        ?int $categoryId,
        ?bool $published,
    ): QueryBuilder {
        $queryBuilder = $this->createQueryBuilder('p')
            ->leftJoin('p.category', 'c');

        if ('' !== trim($search)) {
            $queryBuilder->andWhere(
                $queryBuilder->expr()->orX(
                    'LOWER(p.name) LIKE :search',
                    'LOWER(p.description) LIKE :search',
                    'LOWER(c.name) LIKE :search',
                ),
            )->setParameter('search', '%'.(new UnicodeString(trim($search)))->lower()->toString().'%');
        }

        if (null !== $categoryId) {
            $queryBuilder->andWhere('c.id = :categoryId')
                ->setParameter('categoryId', $categoryId);
        }

        if (null !== $published) {
            $queryBuilder->andWhere('p.published = :published')
                ->setParameter('published', $published);
        }

        return $queryBuilder;
    }
}
