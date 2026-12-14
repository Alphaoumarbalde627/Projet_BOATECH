<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261130124500 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Replace service emoji icons with uploaded images.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE service_offering ADD image_name VARCHAR(255) DEFAULT NULL');
        $this->addSql('ALTER TABLE service_offering DROP icon');
    }

    public function down(Schema $schema): void
    {
        $this->addSql("ALTER TABLE service_offering ADD icon VARCHAR(32) NOT NULL DEFAULT ''");
        $this->addSql('ALTER TABLE service_offering DROP image_name');
    }
}
