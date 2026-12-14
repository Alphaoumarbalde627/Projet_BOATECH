<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\OrderRepository;
use Doctrine\Common\Collections\ArrayCollection;
use Doctrine\Common\Collections\Collection;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: OrderRepository::class)]
#[ORM\Table(name: 'customer_order')]
class Order
{
    public const PAYMENT_METHOD_ORANGE_MONEY = 'orange_money';
    public const PAYMENT_METHOD_STRIPE = 'stripe';

    public const PAYMENT_METHODS = [
        self::PAYMENT_METHOD_ORANGE_MONEY,
        self::PAYMENT_METHOD_STRIPE,
    ];

    public const STATUS_PENDING = 'pending';
    public const STATUS_AWAITING_PAYMENT = 'awaiting_payment';
    public const STATUS_PAID = 'paid';
    public const STATUS_DELIVERED = 'delivered';
    public const STATUS_CANCELLED = 'cancelled';

    public const STATUSES = [
        self::STATUS_PENDING,
        self::STATUS_AWAITING_PAYMENT,
        self::STATUS_PAID,
        self::STATUS_DELIVERED,
        self::STATUS_CANCELLED,
    ];

    public const ARCHIVED_STATUSES = [
        self::STATUS_DELIVERED,
        self::STATUS_CANCELLED,
    ];

    private const TRANSITIONS = [
        self::STATUS_PENDING => [self::STATUS_AWAITING_PAYMENT, self::STATUS_CANCELLED],
        self::STATUS_AWAITING_PAYMENT => [self::STATUS_PAID, self::STATUS_CANCELLED],
        self::STATUS_PAID => [self::STATUS_DELIVERED, self::STATUS_CANCELLED],
        self::STATUS_DELIVERED => [],
        self::STATUS_CANCELLED => [],
    ];

    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 32, unique: true)]
    private string $reference;

    #[ORM\Column(length: 160)]
    private string $customerName;

    #[ORM\Column(length: 30)]
    private string $customerPhone;

    #[ORM\Column(type: 'text')]
    private string $deliveryAddress;

    #[ORM\Column(length: 24, nullable: true)]
    private ?string $paymentMethod = null;

    #[ORM\Column(length: 20)]
    private string $status = self::STATUS_PENDING;

    #[ORM\Column]
    private int $total = 0;

    #[ORM\Column]
    private \DateTimeImmutable $createdAt;

    /** @var Collection<int, OrderItem> */
    #[ORM\OneToMany(mappedBy: 'order', targetEntity: OrderItem::class, cascade: ['persist'], orphanRemoval: true)]
    private Collection $items;

    public function __construct(
        string $reference,
        string $customerName,
        string $customerPhone,
        string $deliveryAddress,
        ?string $paymentMethod = null,
    ) {
        $this->reference = $reference;
        $this->customerName = $customerName;
        $this->customerPhone = $customerPhone;
        $this->deliveryAddress = $deliveryAddress;
        $this->paymentMethod = $paymentMethod;
        $this->createdAt = new \DateTimeImmutable();
        $this->items = new ArrayCollection();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getReference(): string
    {
        return $this->reference;
    }

    public function getCustomerName(): string
    {
        return $this->customerName;
    }

    public function getCustomerPhone(): string
    {
        return $this->customerPhone;
    }

    public function getDeliveryAddress(): string
    {
        return $this->deliveryAddress;
    }

    public function getPaymentMethod(): ?string
    {
        return $this->paymentMethod;
    }

    public function getStatus(): string
    {
        return $this->status;
    }

    public function getTotal(): int
    {
        return $this->total;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    /** @return Collection<int, OrderItem> */
    public function getItems(): Collection
    {
        return $this->items;
    }

    public function addItem(Product $product, int $quantity, ?int $unitPrice = null): void
    {
        $item = new OrderItem($this, $product, $quantity, $unitPrice);
        $this->items->add($item);
        $this->total += $item->getUnitPrice() * $quantity;
    }

    public function canTransitionTo(string $status): bool
    {
        return in_array($status, self::TRANSITIONS[$this->status] ?? [], true);
    }

    public function transitionTo(string $status): void
    {
        if (!$this->canTransitionTo($status)) {
            throw new \InvalidArgumentException(sprintf('Transition de commande invalide : %s vers %s.', $this->status, $status));
        }

        $this->status = $status;
    }
}
