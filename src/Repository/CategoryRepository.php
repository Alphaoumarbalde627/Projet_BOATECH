<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Category;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;
use Symfony\Component\String\UnicodeString;

/**
 * @extends ServiceEntityRepository<Category>
 */
class CategoryRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Category::class);
    }

    public function findByName(string $name): ?Category
    {
        return $this->createQueryBuilder('c')
            ->where('LOWER(c.name) = :name')
            ->setParameter('name', (new UnicodeString(trim($name)))->lower()->toString())
            ->getQuery()
            ->getOneOrNullResult();
    }

    /**
     * @return list<array{id: int, name: string, nameEn: ?string, imageName: ?string}>
     */
    public function findForHomepage(): array
    {
        $rows = $this->createQueryBuilder('c')
            ->select('c.id AS id', 'c.name AS name', 'c.nameEn AS nameEn', 'p.imageName AS imageName')
            ->leftJoin(
                'c.products',
                'p',
                'WITH',
                'p.published = :published AND p.imageName IS NOT NULL',
            )
            ->setParameter('published', true)
            ->orderBy('c.name', 'ASC')
            ->addOrderBy('p.createdAt', 'DESC')
            ->getQuery()
            ->getScalarResult();

        $categories = [];
        foreach ($rows as $row) {
            $id = (int) $row['id'];
            if (isset($categories[$id])) {
                continue;
            }

            $categories[$id] = [
                'id' => $id,
                'name' => (string) $row['name'],
                'nameEn' => null === $row['nameEn'] ? null : (string) $row['nameEn'],
                'imageName' => null === $row['imageName'] ? null : (string) $row['imageName'],
            ];
        }

        return array_values($categories);
    }
}
