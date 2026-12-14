<?php

declare(strict_types=1);

namespace App\Service;

use Symfony\Component\HttpFoundation\File\UploadedFile;

final class ProductImageStorage
{
    private const ALLOWED_MIME_TYPES = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    public function __construct(
        private readonly string $productImageDirectory,
    ) {
    }

    public function store(UploadedFile $image): string
    {
        if (!$image->isValid()) {
            throw new \InvalidArgumentException('Le téléversement de l’image a échoué.');
        }

        $mimeType = $image->getMimeType();
        if (!isset(self::ALLOWED_MIME_TYPES[$mimeType])) {
            throw new \InvalidArgumentException('Le fichier doit être une image JPG, PNG ou WEBP.');
        }

        if (null === $image->getSize() || $image->getSize() > 5 * 1024 * 1024) {
            throw new \InvalidArgumentException('L’image ne doit pas dépasser 5 Mo.');
        }

        if (!is_dir($this->productImageDirectory)
            && !mkdir($this->productImageDirectory, 0775, true)
            && !is_dir($this->productImageDirectory)) {
            throw new \RuntimeException('Le dossier de stockage des images ne peut pas être créé.');
        }

        $fileName = bin2hex(random_bytes(16)).'.'.self::ALLOWED_MIME_TYPES[$mimeType];
        $image->move($this->productImageDirectory, $fileName);

        return $fileName;
    }

    public function remove(?string $fileName): void
    {
        if (null === $fileName || '' === $fileName) {
            return;
        }

        if ($fileName !== basename($fileName)) {
            throw new \RuntimeException('Le nom de l’image du produit est invalide.');
        }

        $path = $this->productImageDirectory.DIRECTORY_SEPARATOR.$fileName;
        if (is_file($path) && !unlink($path)) {
            throw new \RuntimeException('L’ancienne image du produit n’a pas pu être supprimée.');
        }
    }
}
