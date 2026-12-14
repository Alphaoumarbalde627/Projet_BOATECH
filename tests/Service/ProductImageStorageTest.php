<?php

declare(strict_types=1);

namespace App\Tests\Service;

use App\Service\ProductImageStorage;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\File\UploadedFile;

final class ProductImageStorageTest extends TestCase
{
    private string $testDirectory;
    private string $uploadDirectory;
    private ProductImageStorage $storage;

    protected function setUp(): void
    {
        $this->testDirectory = sys_get_temp_dir().DIRECTORY_SEPARATOR.'boa-product-image-'.bin2hex(random_bytes(8));
        $this->uploadDirectory = $this->testDirectory.DIRECTORY_SEPARATOR.'uploads';
        mkdir($this->testDirectory, 0775, true);
        $this->storage = new ProductImageStorage($this->uploadDirectory);
    }

    protected function tearDown(): void
    {
        foreach (glob($this->uploadDirectory.DIRECTORY_SEPARATOR.'*') ?: [] as $path) {
            if (is_file($path)) {
                unlink($path);
            }
        }

        if (is_dir($this->uploadDirectory)) {
            rmdir($this->uploadDirectory);
        }

        foreach (glob($this->testDirectory.DIRECTORY_SEPARATOR.'*') ?: [] as $path) {
            if (is_file($path)) {
                unlink($path);
            }
        }

        if (is_dir($this->testDirectory)) {
            rmdir($this->testDirectory);
        }
    }

    public function testStoresAndRemovesAnAllowedProductImage(): void
    {
        $source = $this->testDirectory.DIRECTORY_SEPARATOR.'source.png';
        file_put_contents(
            $source,
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r/8AAAAASUVORK5CYII=', true),
        );
        $image = new UploadedFile($source, 'product.png', 'image/png', null, true);

        $fileName = $this->storage->store($image);

        self::assertMatchesRegularExpression('/^[a-f0-9]{32}\.png$/', $fileName);
        self::assertFileExists($this->uploadDirectory.DIRECTORY_SEPARATOR.$fileName);

        $this->storage->remove($fileName);

        self::assertFileDoesNotExist($this->uploadDirectory.DIRECTORY_SEPARATOR.$fileName);
    }

    public function testRejectsSvgImages(): void
    {
        $source = $this->testDirectory.DIRECTORY_SEPARATOR.'source.svg';
        file_put_contents($source, '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
        $image = new UploadedFile($source, 'product.svg', 'image/svg+xml', null, true);

        $this->expectException(\InvalidArgumentException::class);
        $this->storage->store($image);
    }

    public function testRemoveRejectsPathsOutsideTheUploadDirectory(): void
    {
        $victim = $this->testDirectory.DIRECTORY_SEPARATOR.'victim.txt';
        file_put_contents($victim, 'keep');

        try {
            $this->storage->remove('..'.DIRECTORY_SEPARATOR.'victim.txt');
            self::fail('A path outside the upload directory must be rejected.');
        } catch (\RuntimeException $exception) {
            self::assertSame('Le nom de l’image du produit est invalide.', $exception->getMessage());
        }

        self::assertFileExists($victim);
    }
}
