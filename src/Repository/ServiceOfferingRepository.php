<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\ServiceOffering;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<ServiceOffering>
 */
class ServiceOfferingRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, ServiceOffering::class);
    }

    /**
     * @return list<ServiceOffering>
     */
    public function findPublishedForHomepage(): array
    {
        return $this->createQueryBuilder('s')
            ->andWhere('s.published = :published')
            ->setParameter('published', true)
            ->orderBy('s.position', 'ASC')
            ->addOrderBy('s.id', 'ASC')
            ->getQuery()
            ->getResult();
    }

    /**
     * @return list<ServiceOffering>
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
