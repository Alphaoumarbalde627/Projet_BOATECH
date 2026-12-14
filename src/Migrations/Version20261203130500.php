<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261203130500 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Normalize testimonial schema to match Doctrine metadata.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('DROP INDEX IDX_TESTIMONIAL_APPROVED_CREATED ON testimonial');
        $this->addSql('ALTER TABLE testimonial CHANGE approved approved TINYINT NOT NULL, CHANGE created_at created_at DATETIME NOT NULL, CHANGE consented_at consented_at DATETIME NOT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE testimonial CHANGE approved approved TINYINT(1) DEFAULT 0 NOT NULL, CHANGE created_at created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', CHANGE consented_at consented_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\'');
        $this->addSql('CREATE INDEX IDX_TESTIMONIAL_APPROVED_CREATED ON testimonial (approved, created_at)');
    }
}
