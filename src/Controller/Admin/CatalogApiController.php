<?php

declare(strict_types=1);

namespace App\Controller\Admin;

use App\Entity\Category;
use App\Entity\Product;
use App\Repository\CategoryRepository;
use App\Repository\OrderItemRepository;
use App\Repository\ProductRepository;
use App\Service\ProductImageStorage;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\String\UnicodeString;

final class CatalogApiController extends AbstractController
{
    private const PRODUCTS_PER_PAGE = 5;

    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly CategoryRepository $categoryRepository,
        private readonly ProductRepository $productRepository,
        private readonly OrderItemRepository $orderItemRepository,
        private readonly ProductImageStorage $imageStorage,
    ) {
    }

    #[Route('/api/admin/products', name: 'api_admin_products_list', methods: ['GET'])]
    public function products(Request $request): JsonResponse
    {
        $pageInput = $request->query->all()['page'] ?? '1';
        if (!is_int($pageInput) && !is_string($pageInput)) {
            return $this->json(['message' => 'Le numéro de page doit être un entier positif.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $page = filter_var($pageInput, FILTER_VALIDATE_INT);
        if (false === $page || $page < 1) {
            return $this->json(['message' => 'Le numéro de page doit être un entier positif.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $search = trim($request->query->getString('search'));
        $categoryId = null;
        if ($request->query->has('category')) {
            $categoryId = filter_var($request->query->get('category'), FILTER_VALIDATE_INT);
            if (false === $categoryId || $categoryId < 1) {
                return $this->json(['message' => 'La catégorie sélectionnée est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
            }
        }

        $published = match ($request->query->getString('status')) {
            'published' => true,
            'unpublished' => false,
            '' => null,
            default => null,
        };
        if (!in_array($request->query->getString('status'), ['', 'published', 'unpublished'], true)) {
            return $this->json(['message' => 'Le filtre de publication est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $total = $this->productRepository->countForAdmin($search, $categoryId, $published);
        $pages = max(1, (int) ceil($total / self::PRODUCTS_PER_PAGE));
        $page = min($page, $pages);
        $products = $this->productRepository->findForAdmin(
            $search,
            $categoryId,
            $published,
            $page,
            self::PRODUCTS_PER_PAGE,
        );

        return $this->json([
            'items' => array_map($this->serializeProduct(...), $products),
            'page' => $page,
            'perPage' => self::PRODUCTS_PER_PAGE,
            'total' => $total,
            'pages' => $pages,
        ]);
    }

    #[Route('/api/admin/products', name: 'api_admin_products_create', methods: ['POST'])]
    public function createProduct(Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $product = new Product();
        $payload = $request->getPayload()->all();
        $validation = $this->validateProduct($payload, null);
        if ($validation['errors']) {
            return $this->json(['message' => 'Vérifiez les informations du produit.', 'errors' => $validation['errors']], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $image = $request->files->get('image');
        if (null !== $image && !$image instanceof UploadedFile) {
            return $this->json(['message' => 'Le fichier image fourni est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            $imageName = $image instanceof UploadedFile ? $this->imageStorage->store($image) : null;
        } catch (\InvalidArgumentException $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $this->applyProductPayload($product, $validation, $imageName);
        $this->entityManager->persist($product);
        $this->entityManager->flush();

        return $this->json($this->serializeProduct($product), Response::HTTP_CREATED);
    }

    #[Route('/api/admin/products/{id}', name: 'api_admin_products_update', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function updateProduct(int $id, Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $product = $this->productRepository->find($id);
        if (!$product instanceof Product) {
            return $this->json(['message' => 'Produit introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $payload = $request->getPayload()->all();
        $validation = $this->validateProduct($payload, $product);
        if ($validation['errors']) {
            return $this->json(['message' => 'Vérifiez les informations du produit.', 'errors' => $validation['errors']], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $image = $request->files->get('image');
        if (null !== $image && !$image instanceof UploadedFile) {
            return $this->json(['message' => 'Le fichier image fourni est invalide.'], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $oldImageName = $product->getImageName();
        try {
            $imageName = $image instanceof UploadedFile
                ? $this->imageStorage->store($image)
                : (true === $validation['removeImage'] ? null : $oldImageName);
        } catch (\InvalidArgumentException $exception) {
            return $this->json(['message' => $exception->getMessage()], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $this->applyProductPayload($product, $validation, $imageName);
        $this->entityManager->flush();

        if ($imageName !== $oldImageName) {
            if (null === $oldImageName || !$this->orderItemRepository->isImageUsed($oldImageName)) {
                $this->imageStorage->remove($oldImageName);
            }
        }

        return $this->json($this->serializeProduct($product));
    }

    #[Route('/api/admin/products/{id}/stock', name: 'api_admin_product_stock_update', requirements: ['id' => '\d+'], methods: ['PATCH'])]
    public function updateProductStock(int $id, Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $product = $this->productRepository->find($id);
        if (!$product instanceof Product) {
            return $this->json(['message' => 'Produit introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $payload = $request->getPayload()->all();
        $quantityInput = $payload['stockQuantity'] ?? null;
        $quantity = is_int($quantityInput) || is_string($quantityInput)
            ? filter_var($quantityInput, FILTER_VALIDATE_INT)
            : false;
        if (false === $quantity || $quantity < 0) {
            return $this->json([
                'message' => 'La quantité en stock doit être un nombre entier positif ou nul.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $product->setStockQuantity($quantity);
        $this->entityManager->flush();

        return $this->json($this->serializeProduct($product));
    }

    #[Route('/api/admin/products/{id}', name: 'api_admin_products_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function deleteProduct(int $id, Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $product = $this->productRepository->find($id);
        if (!$product instanceof Product) {
            return $this->json(['message' => 'Produit introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $imageName = $product->getImageName();
        $this->entityManager->remove($product);
        $this->entityManager->flush();
        if (null === $imageName || !$this->orderItemRepository->isImageUsed($imageName)) {
            $this->imageStorage->remove($imageName);
        }

        return new JsonResponse(null, Response::HTTP_NO_CONTENT);
    }

    #[Route('/api/admin/categories', name: 'api_admin_categories_list', methods: ['GET'])]
    public function categories(): JsonResponse
    {
        $categories = $this->categoryRepository->findBy([], ['name' => 'ASC']);

        return $this->json(array_map($this->serializeCategory(...), $categories));
    }

    #[Route('/api/admin/categories', name: 'api_admin_categories_create', methods: ['POST'])]
    public function createCategory(Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $payload = $request->getPayload()->all();
        $validation = $this->validateCategory($payload);
        if ($validation['errors']) {
            return $this->json(['message' => 'Vérifiez les informations de la catégorie.', 'errors' => $validation['errors']], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $name = $validation['name'];
        if (null !== $this->categoryRepository->findByName($name)) {
            return $this->json(['message' => 'Une catégorie porte déjà ce nom.'], Response::HTTP_CONFLICT);
        }

        $category = (new Category())
            ->setName($name)
            ->setNameEn($validation['nameEn'])
            ->setDescription($validation['description'])
            ->setDescriptionEn($validation['descriptionEn']);
        $this->entityManager->persist($category);
        $this->entityManager->flush();

        return $this->json($this->serializeCategory($category), Response::HTTP_CREATED);
    }

    #[Route('/api/admin/categories/{id}', name: 'api_admin_categories_update', requirements: ['id' => '\d+'], methods: ['PUT'])]
    public function updateCategory(int $id, Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $category = $this->categoryRepository->find($id);
        if (!$category instanceof Category) {
            return $this->json(['message' => 'Catégorie introuvable.'], Response::HTTP_NOT_FOUND);
        }

        $payload = $request->getPayload()->all();
        $validation = $this->validateCategory($payload, $category);
        if ($validation['errors']) {
            return $this->json(['message' => 'Vérifiez les informations de la catégorie.', 'errors' => $validation['errors']], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $name = $validation['name'];
        $existingCategory = $this->categoryRepository->findByName($name);
        if (null !== $existingCategory && $existingCategory->getId() !== $category->getId()) {
            return $this->json(['message' => 'Une catégorie porte déjà ce nom.'], Response::HTTP_CONFLICT);
        }

        $category
            ->setName($name)
            ->setNameEn($validation['nameEn'])
            ->setDescription($validation['description'])
            ->setDescriptionEn($validation['descriptionEn']);
        $this->entityManager->flush();

        return $this->json($this->serializeCategory($category));
    }

    #[Route('/api/admin/categories/{id}', name: 'api_admin_categories_delete', requirements: ['id' => '\d+'], methods: ['DELETE'])]
    public function deleteCategory(int $id, Request $request): JsonResponse
    {
        if ($csrfError = $this->csrfError($request)) {
            return $csrfError;
        }

        $category = $this->categoryRepository->find($id);
        if (!$category instanceof Category) {
            return $this->json(['message' => 'Catégorie introuvable.'], Response::HTTP_NOT_FOUND);
        }

        if (!$category->getProducts()->isEmpty()) {
            return $this->json([
                'message' => 'Cette catégorie contient encore des produits. Réaffectez-les avant de la supprimer.',
            ], Response::HTTP_CONFLICT);
        }

        $this->entityManager->remove($category);
        $this->entityManager->flush();

        return new JsonResponse(null, Response::HTTP_NO_CONTENT);
    }

    /**
     * @param array<string, mixed> $payload
     *
     * @return array{errors: array<string, string>, name: string, nameEn: ?string, description: ?string, descriptionEn: ?string, price: ?int, stock: ?int, category: ?Category, published: bool, removeImage: bool}
     */
    private function validateProduct(array $payload, ?Product $product): array
    {
        $errors = [];
        $name = is_string($payload['name'] ?? null) ? trim($payload['name']) : '';
        if ('' === $name || (new UnicodeString($name))->length() > 160) {
            $errors['name'] = 'Le nom est obligatoire et ne peut pas dépasser 160 caractères.';
        }
        $nameEn = $this->optionalLocalizedText($payload, 'nameEn', $product?->getNameEn(), 160, 'Le nom anglais', $errors);

        $description = $payload['description'] ?? null;
        if (null !== $description && !is_string($description)) {
            $errors['description'] = 'La description est invalide.';
            $description = null;
        }
        $descriptionEn = $this->optionalLocalizedText($payload, 'descriptionEn', $product?->getDescriptionEn(), null, 'La description anglaise', $errors);

        $price = $this->parseNonNegativeInteger($payload['price'] ?? null);
        if (null === $price) {
            $errors['price'] = 'Le prix doit être un nombre entier positif ou nul en GNF.';
        }

        $stock = $this->parseNonNegativeInteger($payload['stockQuantity'] ?? null);
        if (null === $stock) {
            $errors['stockQuantity'] = 'La quantité en stock doit être un nombre entier positif ou nul.';
        }

        $categoryIdInput = $payload['categoryId'] ?? null;
        $categoryId = is_int($categoryIdInput) || is_string($categoryIdInput)
            ? filter_var($categoryIdInput, FILTER_VALIDATE_INT)
            : false;
        $category = false !== $categoryId && $categoryId > 0 ? $this->categoryRepository->find($categoryId) : null;
        if (!$category instanceof Category) {
            $errors['categoryId'] = 'Sélectionnez une catégorie valide.';
            $category = null;
        }

        $publishedInput = $payload['published'] ?? $product?->isPublished() ?? false;
        $published = filter_var($publishedInput, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if (null === $published) {
            $errors['published'] = 'Le statut de publication est invalide.';
            $published = false;
        }

        $removeImage = filter_var($payload['removeImage'] ?? false, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
        if (null === $removeImage) {
            $errors['removeImage'] = 'La valeur de suppression de l’image est invalide.';
            $removeImage = false;
        }

        return [
            'errors' => $errors,
            'name' => $name,
            'nameEn' => $nameEn,
            'description' => $description,
            'descriptionEn' => $descriptionEn,
            'price' => $price,
            'stock' => $stock,
            'category' => $category,
            'published' => $published,
            'removeImage' => $removeImage,
        ];
    }

    /**
     * @param array{errors: array<string, string>, name: string, nameEn: ?string, description: ?string, descriptionEn: ?string, price: ?int, stock: ?int, category: ?Category, published: bool, removeImage: bool} $validation
     */
    private function applyProductPayload(Product $product, array $validation, ?string $imageName): void
    {
        $category = $validation['category'];
        $price = $validation['price'];
        $stock = $validation['stock'];
        if (!$category instanceof Category || null === $price || null === $stock) {
            throw new \LogicException('Les données produit doivent être validées avant leur enregistrement.');
        }

        $product
            ->setName($validation['name'])
            ->setNameEn($validation['nameEn'])
            ->setDescription($validation['description'])
            ->setDescriptionEn($validation['descriptionEn'])
            ->setPrice($price)
            ->setStockQuantity($stock)
            ->setCategory($category)
            ->setPublished($validation['published'])
            ->setImageName($imageName);
    }

    /**
     * @param array<string, mixed> $payload
     *
     * @return array{errors: array<string, string>, name: string, nameEn: ?string, description: ?string, descriptionEn: ?string}
     */
    private function validateCategory(array $payload, ?Category $category = null): array
    {
        $errors = [];
        $name = is_string($payload['name'] ?? null) ? trim($payload['name']) : '';
        if ('' === $name || (new UnicodeString($name))->length() > 120) {
            $errors['name'] = 'Le nom est obligatoire et ne peut pas dépasser 120 caractères.';
        }

        $description = $payload['description'] ?? null;
        if (null !== $description && !is_string($description)) {
            $errors['description'] = 'La description est invalide.';
            $description = null;
        }

        $nameEn = $this->optionalLocalizedText($payload, 'nameEn', $category?->getNameEn(), 120, 'Le nom anglais', $errors);
        $descriptionEn = $this->optionalLocalizedText($payload, 'descriptionEn', $category?->getDescriptionEn(), null, 'La description anglaise', $errors);

        return compact('errors', 'name', 'nameEn', 'description', 'descriptionEn');
    }

    /**
     * @param array<string, string> $errors
     */
    private function optionalLocalizedText(array $payload, string $key, ?string $current, ?int $maxLength, string $label, array &$errors): ?string
    {
        if (!array_key_exists($key, $payload)) {
            return $current;
        }

        $value = $payload[$key];
        if (null === $value) {
            return null;
        }
        if (!is_string($value)) {
            $errors[$key] = $label.' doit être un texte valide.';

            return null;
        }

        $value = trim($value);
        if (null !== $maxLength && (new UnicodeString($value))->length() > $maxLength) {
            $errors[$key] = sprintf('%s ne peut pas dépasser %d caractères.', $label, $maxLength);
        }

        return '' === $value ? null : $value;
    }

    private function parseNonNegativeInteger(mixed $value): ?int
    {
        if (!is_int($value) && (!is_string($value) || !preg_match('/^\d+$/D', $value))) {
            return null;
        }

        $integer = filter_var($value, FILTER_VALIDATE_INT);

        return false !== $integer && $integer >= 0 ? $integer : null;
    }

    private function csrfError(Request $request): ?JsonResponse
    {
        if ($this->isCsrfTokenValid('admin_catalog', $request->headers->get('X-CSRF-Token'))) {
            return null;
        }

        return $this->json(['message' => 'Votre session a expiré. Rechargez la page puis réessayez.'], Response::HTTP_FORBIDDEN);
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeProduct(Product $product): array
    {
        $category = $product->getCategory();

        return [
            'id' => $product->getId(),
            'name' => $product->getName(),
            'nameEn' => $product->getNameEn(),
            'description' => $product->getDescription(),
            'descriptionEn' => $product->getDescriptionEn(),
            'price' => $product->getPrice(),
            'stockQuantity' => $product->getStockQuantity(),
            'published' => $product->isPublished(),
            'imageUrl' => null === $product->getImageName() ? null : '/uploads/products/'.$product->getImageName(),
            'category' => [
                'id' => $category?->getId(),
                'name' => $category?->getName(),
                'nameEn' => $category?->getNameEn(),
            ],
            'updatedAt' => $product->getUpdatedAt()->format(DATE_ATOM),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeCategory(Category $category): array
    {
        return [
            'id' => $category->getId(),
            'name' => $category->getName(),
            'nameEn' => $category->getNameEn(),
            'description' => $category->getDescription(),
            'descriptionEn' => $category->getDescriptionEn(),
            'productCount' => $category->getProducts()->count(),
        ];
    }
}
