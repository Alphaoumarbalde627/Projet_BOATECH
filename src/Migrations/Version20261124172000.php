<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261124172000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Align existing order statuses with the payment and delivery workflow.';
    }

    public function up(Schema $schema): void
    {
        $this->addSql("UPDATE customer_order SET status = 'awaiting_payment' WHERE status = 'confirmed'");
        $this->addSql("UPDATE customer_order SET status = 'paid' WHERE status IN ('preparing', 'shipped')");
    }

    public function down(Schema $schema): void
    {
        $this->addSql("UPDATE customer_order SET status = 'confirmed' WHERE status = 'awaiting_payment'");
        $this->addSql("UPDATE customer_order SET status = 'preparing' WHERE status = 'paid'");
    }
}
