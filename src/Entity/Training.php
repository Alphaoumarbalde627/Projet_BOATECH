<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\TrainingRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: TrainingRepository::class)]
#[ORM\Table(name: 'training')]
class Training
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 120)]
    private string $title = '';

    #[ORM\Column(length: 120, nullable: true)]
    private ?string $titleEn = null;

    #[ORM\Column(type: 'text', nullable: true)]
    private ?string $description = null;

    #[ORM\Column(type: 'text', nullable: true)]
    private ?string $descriptionEn = null;

    #[ORM\Column(length: 80)]
    private string $level = '';

    #[ORM\Column(length: 80, nullable: true)]
    private ?string $levelEn = null;

    #[ORM\Column(length: 80)]
    private string $duration = '';

    #[ORM\Column(length: 80, nullable: true)]
    private ?string $durationEn = null;

    #[ORM\Column]
    private int $price = 0;

    #[ORM\Column(length: 80, nullable: true)]
    private ?string $badge = null;

    #[ORM\Column(length: 80, nullable: true)]
    private ?string $badgeEn = null;

    #[ORM\Column(length: 255, nullable: true)]
    private ?string $imageName = null;

    #[ORM\Column(length: 2048, nullable: true)]
    private ?string $imageUrl = null;

    #[ORM\Column]
    private int $position = 0;

    #[ORM\Column(options: ['default' => true])]
    private bool $published = true;

    public function getId(): ?int
    {
        return $this->id;
    }

    public function getTitle(): string
    {
        return $this->title;
    }

    public function setTitle(string $title): static
    {
        $this->title = trim($title);

        return $this;
    }

    public function getTitleEn(): ?string
    {
        return $this->titleEn;
    }

    public function setTitleEn(?string $titleEn): static
    {
        $titleEn = null === $titleEn ? null : trim($titleEn);
        $this->titleEn = '' === $titleEn ? null : $titleEn;

        return $this;
    }

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function setDescription(?string $description): static
    {
        $description = trim((string) $description);
        $this->description = '' === $description ? null : $description;

        return $this;
    }

    public function getDescriptionEn(): ?string
    {
        return $this->descriptionEn;
    }

    public function setDescriptionEn(?string $descriptionEn): static
    {
        $descriptionEn = null === $descriptionEn ? null : trim($descriptionEn);
        $this->descriptionEn = '' === $descriptionEn ? null : $descriptionEn;

        return $this;
    }

    public function getLevel(): string
    {
        return $this->level;
    }

    public function setLevel(string $level): static
    {
        $this->level = trim($level);

        return $this;
    }

    public function getLevelEn(): ?string
    {
        return $this->levelEn;
    }

    public function setLevelEn(?string $levelEn): static
    {
        $levelEn = null === $levelEn ? null : trim($levelEn);
        $this->levelEn = '' === $levelEn ? null : $levelEn;

        return $this;
    }

    public function getDuration(): string
    {
        return $this->duration;
    }

    public function setDuration(string $duration): static
    {
        $this->duration = trim($duration);

        return $this;
    }

    public function getDurationEn(): ?string
    {
        return $this->durationEn;
    }

    public function setDurationEn(?string $durationEn): static
    {
        $durationEn = null === $durationEn ? null : trim($durationEn);
        $this->durationEn = '' === $durationEn ? null : $durationEn;

        return $this;
    }

    public function getPrice(): int
    {
        return $this->price;
    }

    public function setPrice(int $price): static
    {
        $this->price = $price;

        return $this;
    }

    public function getBadge(): ?string
    {
        return $this->badge;
    }

    public function setBadge(?string $badge): static
    {
        $this->badge = null === $badge || '' === trim($badge) ? null : trim($badge);

        return $this;
    }

    public function getBadgeEn(): ?string
    {
        return $this->badgeEn;
    }

    public function setBadgeEn(?string $badgeEn): static
    {
        $badgeEn = null === $badgeEn ? null : trim($badgeEn);
        $this->badgeEn = '' === $badgeEn ? null : $badgeEn;

        return $this;
    }

    public function getImageName(): ?string
    {
        return $this->imageName;
    }

    public function setImageName(?string $imageName): static
    {
        $this->imageName = $imageName;

        return $this;
    }

    public function getImageUrl(): ?string
    {
        return $this->imageUrl;
    }

    public function setImageUrl(?string $imageUrl): static
    {
        $this->imageUrl = $imageUrl;

        return $this;
    }

    public function getPosition(): int
    {
        return $this->position;
    }

    public function setPosition(int $position): static
    {
        $this->position = $position;

        return $this;
    }

    public function isPublished(): bool
    {
        return $this->published;
    }

    public function setPublished(bool $published): static
    {
        $this->published = $published;

        return $this;
    }
}
