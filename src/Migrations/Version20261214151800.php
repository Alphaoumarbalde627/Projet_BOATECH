<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261214151800 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add optional English translations to catalogue and testimonial content.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE product_category ADD name_en VARCHAR(120) DEFAULT NULL, ADD description_en LONGTEXT DEFAULT NULL');
        $this->addSql('ALTER TABLE product ADD name_en VARCHAR(160) DEFAULT NULL, ADD description_en LONGTEXT DEFAULT NULL');
        $this->addSql('ALTER TABLE service_offering ADD title_en VARCHAR(120) DEFAULT NULL, ADD description_en LONGTEXT DEFAULT NULL');
        $this->addSql('ALTER TABLE training ADD title_en VARCHAR(120) DEFAULT NULL, ADD description_en LONGTEXT DEFAULT NULL, ADD level_en VARCHAR(80) DEFAULT NULL, ADD duration_en VARCHAR(80) DEFAULT NULL, ADD badge_en VARCHAR(80) DEFAULT NULL');
        $this->addSql('ALTER TABLE testimonial ADD role_en VARCHAR(120) DEFAULT NULL, ADD quote_en LONGTEXT DEFAULT NULL');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE product_category DROP name_en, DROP description_en');
        $this->addSql('ALTER TABLE product DROP name_en, DROP description_en');
        $this->addSql('ALTER TABLE service_offering DROP title_en, DROP description_en');
        $this->addSql('ALTER TABLE training DROP title_en, DROP description_en, DROP level_en, DROP duration_en, DROP badge_en');
        $this->addSql('ALTER TABLE testimonial DROP role_en, DROP quote_en');
    }
}
