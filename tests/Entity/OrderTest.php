<?php

declare(strict_types=1);

namespace App\Tests\Entity;

use App\Entity\Order;
use App\Entity\Product;
use PHPUnit\Framework\TestCase;

final class OrderTest extends TestCase
{
    public function testItemsKeepThePriceAndNameAtTheTimeOfOrdering(): void
    {
        $product = (new Product())
            ->setName('Ordinateur')
            ->setPrice(250000)
            ->setImageName('ordinateur.jpg')
            ->setStockQuantity(4);
        $order = new Order('BT-20261124-1234ABCD', 'Aminata Diallo', '+224 620000000', 'Conakry, Ratoma');

        $order->addItem($product, 2);
        $product->setName('Nouveau nom')->setPrice(300000)->setImageName('nouveau.jpg');

        self::assertSame(500000, $order->getTotal());
        self::assertSame('Ordinateur', $order->getItems()->first()->getProductName());
        self::assertSame(250000, $order->getItems()->first()->getUnitPrice());
        self::assertSame('ordinateur.jpg', $order->getItems()->first()->getProductImage());
    }

    public function testOrderCanSnapshotThePromotionalUnitPrice(): void
    {
        $product = (new Product())
            ->setName('Ordinateur')
            ->setPrice(250000)
            ->setStockQuantity(4);
        $order = new Order('BT-20261124-2234ABCD', 'Aminata Diallo', '+224 620000000', 'Conakry, Ratoma');

        $order->addItem($product, 2, 212500);

        self::assertSame(425000, $order->getTotal());
        self::assertSame(212500, $order->getItems()->first()->getUnitPrice());
        self::assertSame(250000, $product->getPrice());
    }

    public function testOrderFollowsThePaymentAndDeliveryLifecycle(): void
    {
        $order = new Order('BT-20261124-1234ABCD', 'Aminata Diallo', '+224 620000000', 'Conakry, Ratoma');

        self::assertTrue($order->canTransitionTo(Order::STATUS_AWAITING_PAYMENT));
        $order->transitionTo(Order::STATUS_AWAITING_PAYMENT);
        self::assertTrue($order->canTransitionTo(Order::STATUS_PAID));
        $order->transitionTo(Order::STATUS_PAID);
        self::assertTrue($order->canTransitionTo(Order::STATUS_DELIVERED));
        $order->transitionTo(Order::STATUS_DELIVERED);

        self::assertContains(Order::STATUS_DELIVERED, Order::ARCHIVED_STATUSES);
        self::assertFalse($order->canTransitionTo(Order::STATUS_CANCELLED));
        self::assertFalse($order->canTransitionTo(Order::STATUS_AWAITING_PAYMENT));

        $cancelledOrder = new Order('BT-20261124-5678EFGH', 'Mamadou Bah', '+224 620000001', 'Conakry, Dixinn');
        $cancelledOrder->transitionTo(Order::STATUS_CANCELLED);

        self::assertContains(Order::STATUS_CANCELLED, Order::ARCHIVED_STATUSES);
    }
}
