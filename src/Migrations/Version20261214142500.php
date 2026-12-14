<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261214142500 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add optional English copy to promotions.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE promotion ADD title_en VARCHAR(120) DEFAULT NULL, ADD description_en LONGTEXT DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE promotion DROP title_en, DROP description_en');
    }
}
