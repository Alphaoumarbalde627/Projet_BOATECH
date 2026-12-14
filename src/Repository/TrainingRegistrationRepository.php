<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Training;
use App\Entity\TrainingRegistration;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * @extends ServiceEntityRepository<TrainingRegistration>
 */
class TrainingRegistrationRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, TrainingRegistration::class);
    }

    /**
     * @return list<TrainingRegistration>
     */
    public function findForAdmin(): array
    {
        return $this->createQueryBuilder('r')
            ->join('r.training', 't')
            ->addSelect('t')
            ->orderBy('r.createdAt', 'DESC')
            ->addOrderBy('r.id', 'DESC')
            ->getQuery()
            ->getResult();
    }

    public function hasRegistrationsFor(Training $training): bool
    {
        return (int) $this->createQueryBuilder('r')
            ->select('COUNT(r.id)')
            ->andWhere('r.training = :training')
            ->setParameter('training', $training)
            ->getQuery()
            ->getSingleScalarResult() > 0;
    }
}
