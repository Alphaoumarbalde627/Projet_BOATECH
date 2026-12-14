<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261203125000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add moderated customer testimonials.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE testimonial (id INT AUTO_INCREMENT NOT NULL, author_name VARCHAR(120) NOT NULL, role VARCHAR(120) DEFAULT NULL, quote LONGTEXT NOT NULL, approved TINYINT(1) DEFAULT 0 NOT NULL, created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', consented_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_TESTIMONIAL_APPROVED_CREATED (approved, created_at), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE testimonial');
    }
}
