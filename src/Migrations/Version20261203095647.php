<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261203095647 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Make homepage training cards manageable from the administration area.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('CREATE TABLE training (id INT AUTO_INCREMENT NOT NULL, title VARCHAR(120) NOT NULL, level VARCHAR(80) NOT NULL, duration VARCHAR(80) NOT NULL, price INT NOT NULL, badge VARCHAR(80) DEFAULT NULL, image_name VARCHAR(255) DEFAULT NULL, image_url VARCHAR(2048) DEFAULT NULL, position INT NOT NULL, published TINYINT DEFAULT 1 NOT NULL, PRIMARY KEY(id)) DEFAULT CHARACTER SET utf8mb4');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('DROP TABLE training');
    }
}
