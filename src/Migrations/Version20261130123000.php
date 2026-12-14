<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261130123000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Make homepage services editable from the administration area.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE service_offering (id INT AUTO_INCREMENT NOT NULL, title VARCHAR(120) NOT NULL, description LONGTEXT NOT NULL, icon VARCHAR(32) NOT NULL, position INT DEFAULT 0 NOT NULL, published TINYINT DEFAULT 1 NOT NULL, PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4');

        foreach ([
            [
                'title' => 'Formation digitale',
                'description' => 'Programmes certifiants en bureautique, développement web, design et marketing digital.',
                'icon' => '📚',
                'position' => 1,
            ],
            [
                'title' => 'Développement de solutions',
                'description' => 'Sites web, applications mobiles et logiciels sur mesure pour vos besoins.',
                'icon' => '💻',
                'position' => 2,
            ],
            [
                'title' => 'Conseil en digitalisation',
                'description' => 'Audit, stratégie et accompagnement pour transformer votre entreprise.',
                'icon' => '🔎',
                'position' => 3,
            ],
            [
                'title' => 'Communication digitale',
                'description' => 'Gestion des réseaux sociaux, SEO, publicité en ligne et création de contenu.',
                'icon' => '📱',
                'position' => 4,
            ],
        ] as $service) {
            $this->addSql(
                'INSERT INTO service_offering (title, description, icon, position, published) VALUES (?, ?, ?, ?, ?)',
                [$service['title'], $service['description'], $service['icon'], $service['position'], true],
            );
        }
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE service_offering');
    }
}
