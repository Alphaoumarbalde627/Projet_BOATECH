export interface ProductCategory {
  id: number
  name: string
  nameEn: string | null
}

export interface Product {
  id: number
  name: string
  nameEn: string | null
  description: string | null
  descriptionEn: string | null
  price: number
  stockQuantity: number
  published: boolean
  imageUrl: string | null
  category: ProductCategory
  updatedAt: string
}

export interface AdminProductPage {
  items: Product[]
  page: number
  perPage: number
  total: number
  pages: number
}

export interface Category extends ProductCategory {
  description: string | null
  descriptionEn: string | null
  productCount: number
}

const adminCsrfToken = document.getElementById('root')?.dataset.adminCsrfToken ?? ''

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  if (init?.method && init.method !== 'GET') {
    headers.set('X-CSRF-Token', adminCsrfToken)
  }

  const response = await fetch(url, { ...init, headers })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string; errors?: Record<string, string> } | null
    const details = body?.errors ? ` ${Object.values(body.errors).join(' ')}` : ''
    throw new Error(`${body?.message ?? `Erreur serveur (${response.status})`}${details}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export function getProducts(
  filters: { search: string; categoryId: string; status: string },
  page: number,
  signal: AbortSignal,
): Promise<AdminProductPage> {
  const query = new URLSearchParams()
  query.set('page', String(page))
  if (filters.search.trim()) query.set('search', filters.search.trim())
  if (filters.categoryId) query.set('category', filters.categoryId)
  if (filters.status) query.set('status', filters.status)

  return request<AdminProductPage>(`/api/admin/products?${query}`, { signal })
}

export function getCategories(signal?: AbortSignal): Promise<Category[]> {
  return request<Category[]>('/api/admin/categories', { signal })
}

export function saveProduct(productId: number | null, formData: FormData): Promise<Product> {
  return request<Product>(productId ? `/api/admin/products/${productId}` : '/api/admin/products', {
    method: 'POST',
    body: formData,
  })
}

export function updateProductStock(productId: number, stockQuantity: number): Promise<Product> {
  return request<Product>(`/api/admin/products/${productId}/stock`, {
    method: 'PATCH',
    body: JSON.stringify({ stockQuantity }),
  })
}

export function deleteProduct(productId: number): Promise<void> {
  return request<void>(`/api/admin/products/${productId}`, { method: 'DELETE' })
}

export function saveCategory(
  categoryId: number | null,
  category: { name: string; nameEn: string; description: string; descriptionEn: string },
): Promise<Category> {
  return request<Category>(categoryId ? `/api/admin/categories/${categoryId}` : '/api/admin/categories', {
    method: categoryId ? 'PUT' : 'POST',
    body: JSON.stringify(category),
  })
}

export function deleteCategory(categoryId: number): Promise<void> {
  return request<void>(`/api/admin/categories/${categoryId}`, { method: 'DELETE' })
}
