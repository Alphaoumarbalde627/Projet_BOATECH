<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261124152400 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Save the product image reference on each order line.';
    }

    public function up(Schema $schema): void
    {
        $schema->getTable('order_item')->addColumn('product_image', 'string', [
            'length' => 255,
            'notnull' => false,
        ]);
    }

    public function down(Schema $schema): void
    {
        $schema->getTable('order_item')->dropColumn('product_image');
    }
}
