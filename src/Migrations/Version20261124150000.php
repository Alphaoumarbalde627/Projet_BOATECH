<?php

declare(strict_types=1);

namespace App\Migrations;

use Doctrine\DBAL\Schema\Schema;
use Doctrine\Migrations\AbstractMigration;

final class Version20261124150000 extends AbstractMigration
{
    public function getDescription(): string
    {
        return 'Create customer orders and immutable product line snapshots.';
    }

    public function up(Schema $schema): void
    {
        $orders = $schema->createTable('customer_order');
        $orders->addColumn('id', 'integer', ['autoincrement' => true]);
        $orders->addColumn('reference', 'string', ['length' => 32]);
        $orders->addColumn('customer_name', 'string', ['length' => 160]);
        $orders->addColumn('customer_phone', 'string', ['length' => 30]);
        $orders->addColumn('delivery_address', 'text');
        $orders->addColumn('status', 'string', ['length' => 20]);
        $orders->addColumn('total', 'integer');
        $orders->addColumn('created_at', 'datetime_immutable');
        $orders->setPrimaryKey(['id']);
        $orders->addUniqueIndex(['reference'], 'UNIQ_CUSTOMER_ORDER_REFERENCE');
        $orders->addIndex(['status', 'created_at'], 'IDX_CUSTOMER_ORDER_STATUS_CREATED');

        $items = $schema->createTable('order_item');
        $items->addColumn('id', 'integer', ['autoincrement' => true]);
        $items->addColumn('order_id', 'integer');
        $items->addColumn('product_id', 'integer', ['notnull' => false]);
        $items->addColumn('product_name', 'string', ['length' => 160]);
        $items->addColumn('unit_price', 'integer');
        $items->addColumn('quantity', 'integer');
        $items->setPrimaryKey(['id']);
        $items->addIndex(['order_id'], 'IDX_ORDER_ITEM_ORDER');
        $items->addIndex(['product_id'], 'IDX_ORDER_ITEM_PRODUCT');
        $items->addForeignKeyConstraint('customer_order', ['order_id'], ['id'], ['onDelete' => 'CASCADE']);
        $items->addForeignKeyConstraint('product', ['product_id'], ['id'], ['onDelete' => 'SET NULL']);
    }

    public function down(Schema $schema): void
    {
        $schema->dropTable('order_item');
        $schema->dropTable('customer_order');
    }
}
