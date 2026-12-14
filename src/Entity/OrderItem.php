<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\OrderItemRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: OrderItemRepository::class)]
class OrderItem
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\ManyToOne(inversedBy: 'items')]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private Order $order;

    #[ORM\ManyToOne]
    #[ORM\JoinColumn(nullable: true, onDelete: 'SET NULL')]
    private ?Product $product;

    #[ORM\Column(length: 160)]
    private string $productName;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $productImage;

    #[ORM\Column]
    private int $unitPrice;

    #[ORM\Column]
    private int $quantity;

    public function __construct(Order $order, Product $product, int $quantity, ?int $unitPrice = null)
    {
        if ($quantity < 1) {
            throw new \InvalidArgumentException('La quantité commandée doit être supérieure à zéro.');
        }
        if (null !== $unitPrice && $unitPrice < 0) {
            throw new \InvalidArgumentException('Le prix unitaire ne peut pas être négatif.');
        }

        $this->order = $order;
        $this->product = $product;
        $this->productName = $product->getName();
        $this->productImage = $product->getImageName();
        $this->unitPrice = $unitPrice ?? $product->getPrice();
        $this->quantity = $quantity;
    }

    public function getProductName(): string
    {
        return $this->productName;
    }

    public function getProduct(): ?Product
    {
        return $this->product;
    }

    public function getProductImage(): ?string
    {
        return $this->productImage;
    }

    public function getUnitPrice(): int
    {
        return $this->unitPrice;
    }

    public function getQuantity(): int
    {
        return $this->quantity;
    }
}
