<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261203111500 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Align training registration indexes and timestamp with Doctrine mapping.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql('DROP INDEX IDX_60DD43D1EEAAB36 ON training_registration');
        $this->addSql('ALTER TABLE training_registration DROP FOREIGN KEY FK_60DD43D1A541A781');
        $this->addSql('ALTER TABLE training_registration CHANGE created_at created_at DATETIME NOT NULL');
        $this->addSql('DROP INDEX IDX_60DD43D1A541A781 ON training_registration');
        $this->addSql('CREATE INDEX IDX_7ABB8BAABEFD98D1 ON training_registration (training_id)');
        $this->addSql('ALTER TABLE training_registration ADD CONSTRAINT FK_60DD43D1A541A781 FOREIGN KEY (training_id) REFERENCES training (id)');
    }

    public function down(Schema $schema): void
    {
        $this->addSql('ALTER TABLE training_registration DROP FOREIGN KEY FK_60DD43D1A541A781');
        $this->addSql('DROP INDEX IDX_7ABB8BAABEFD98D1 ON training_registration');
        $this->addSql("ALTER TABLE training_registration CHANGE created_at created_at DATETIME NOT NULL COMMENT '(DC2Type:datetime_immutable)'");
        $this->addSql('CREATE INDEX IDX_60DD43D1A541A781 ON training_registration (training_id)');
        $this->addSql('CREATE INDEX IDX_60DD43D1EEAAB36 ON training_registration (created_at)');
        $this->addSql('ALTER TABLE training_registration ADD CONSTRAINT FK_60DD43D1A541A781 FOREIGN KEY (training_id) REFERENCES training (id) ON DELETE RESTRICT');
    }
}
