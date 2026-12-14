<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Training;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<Training>
 */
class TrainingRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Training::class);
    }

    /**
     * @return list<Training>
     */
    public function findPublishedForHomepage(): array
    {
        return $this->createQueryBuilder('t')
            ->andWhere('t.published = :published')
            ->setParameter('published', true)
            ->orderBy('t.position', 'ASC')
            ->addOrderBy('t.id', 'ASC')
            ->setMaxResults(4)
            ->getQuery()
            ->getResult();
    }

    public function countPublished(): int
    {
        return (int) $this->createQueryBuilder('t')
            ->select('COUNT(t.id)')
            ->andWhere('t.published = :published')
            ->setParameter('published', true)
            ->getQuery()
            ->getSingleScalarResult();
    }

    /**
     * @return list<Training>
     */
    public function findPublishedPage(int $page, int $perPage): array
    {
        return $this->createQueryBuilder('t')
            ->andWhere('t.published = :published')
            ->setParameter('published', true)
            ->orderBy('t.position', 'ASC')
            ->addOrderBy('t.id', 'ASC')
            ->setFirstResult(($page - 1) * $perPage)
            ->setMaxResults($perPage)
            ->getQuery()
            ->getResult();
    }

    public function findPublishedById(int $id): ?Training
    {
        return $this->findOneBy(['id' => $id, 'published' => true]);
    }

    /**
     * @return list<Training>
     */
    public function findForAdmin(): array
    {
        return $this->findBy([], ['position' => 'ASC', 'id' => 'ASC']);
    }

    public function isImageUsed(string $imageName): bool
    {
        return null !== $this->findOneBy(['imageName' => $imageName]);
    }
}
