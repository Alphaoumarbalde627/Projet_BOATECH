<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261203104500 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Add training descriptions and customer registrations.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('ALTER TABLE training ADD description LONGTEXT DEFAULT NULL');
        $this->addSql('CREATE TABLE training_registration (id INT AUTO_INCREMENT NOT NULL, training_id INT NOT NULL, customer_name VARCHAR(120) NOT NULL, email VARCHAR(180) NOT NULL, phone VARCHAR(30) NOT NULL, status VARCHAR(16) NOT NULL, created_at DATETIME NOT NULL COMMENT \'(DC2Type:datetime_immutable)\', INDEX IDX_60DD43D1A541A781 (training_id), INDEX IDX_60DD43D1EEAAB36 (created_at), PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4');
        $this->addSql('ALTER TABLE training_registration ADD CONSTRAINT FK_60DD43D1A541A781 FOREIGN KEY (training_id) REFERENCES training (id) ON DELETE RESTRICT');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE training_registration DROP FOREIGN KEY FK_60DD43D1A541A781');
        $this->addSql('DROP TABLE training_registration');
        $this->addSql('ALTER TABLE training DROP description');
    }
}
