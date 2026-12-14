export interface StorefrontProduct {
  id: number
  name: string
  nameEn?: string | null
  category: string
  categoryEn?: string | null
  description: string | null
  descriptionEn?: string | null
  price: number
  oldPrice?: number | null
  discountPercent?: number | null
  stockQuantity: number
  image: string | null
}

export interface ProductPage {
  items: StorefrontProduct[]
  page: number
  perPage: number
  total: number
  pages: number
}

async function request<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string } | null
    throw new Error(body?.message ?? `Erreur serveur (${response.status})`)
  }

  return response.json() as Promise<T>
}

export function getStorefrontProducts(page: number, signal: AbortSignal): Promise<ProductPage> {
  return request<ProductPage>(`/api/products?page=${page}`, signal)
}

export function getStorefrontProduct(id: number, signal: AbortSignal): Promise<StorefrontProduct> {
  return request<StorefrontProduct>(`/api/products/${id}`, signal)
}
