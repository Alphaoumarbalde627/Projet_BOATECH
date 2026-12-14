<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\TestimonialRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: TestimonialRepository::class)]
#[ORM\Table(name: 'testimonial')]
class Testimonial
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 120)]
    private string $authorName = '';

    #[ORM\Column(length: 120, nullable: true)]
    private ?string $role = null;

    #[ORM\Column(length: 120, nullable: true)]
    private ?string $roleEn = null;

    #[ORM\Column(type: Types::TEXT)]
    private string $quote = '';

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $quoteEn = null;

    #[ORM\Column]
    private bool $approved = false;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIME_IMMUTABLE)]
    private \DateTimeImmutable $consentedAt;

    public function __construct()
    {
        $this->createdAt = new \DateTimeImmutable();
        $this->consentedAt = new \DateTimeImmutable();
    }

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getAuthorName(): string
    {
        return $this->authorName;
    }

    public function setAuthorName(string $authorName): static
    {
        $this->authorName = trim($authorName);

        return $this;
    }

    public function getRole(): ?string
    {
        return $this->role;
    }

    public function setRole(?string $role): static
    {
        $role = null === $role ? null : trim($role);
        $this->role = '' === $role ? null : $role;

        return $this;
    }

    public function getRoleEn(): ?string
    {
        return $this->roleEn;
    }

    public function setRoleEn(?string $roleEn): static
    {
        $roleEn = null === $roleEn ? null : trim($roleEn);
        $this->roleEn = '' === $roleEn ? null : $roleEn;

        return $this;
    }

    public function getQuote(): string
    {
        return $this->quote;
    }

    public function setQuote(string $quote): static
    {
        $this->quote = trim($quote);

        return $this;
    }

    public function getQuoteEn(): ?string
    {
        return $this->quoteEn;
    }

    public function setQuoteEn(?string $quoteEn): static
    {
        $quoteEn = null === $quoteEn ? null : trim($quoteEn);
        $this->quoteEn = '' === $quoteEn ? null : $quoteEn;

        return $this;
    }

    public function isApproved(): bool
    {
        return $this->approved;
    }

    public function setApproved(bool $approved): static
    {
        $this->approved = $approved;

        return $this;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getConsentedAt(): \DateTimeImmutable
    {
        return $this->consentedAt;
    }
}
