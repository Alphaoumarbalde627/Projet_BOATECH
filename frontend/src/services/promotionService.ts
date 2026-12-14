export interface PromotionProduct {
  id: number
  name: string
  price: number
}

export type PromotionStatus = 'draft' | 'scheduled' | 'active' | 'expired'

export interface Promotion {
  id: number
  title: string
  description: string
  titleEn: string | null
  descriptionEn: string | null
  discountPercent: number
  startDate: string
  endDate: string
  published: boolean
  status: PromotionStatus
  products: PromotionProduct[]
}

export interface PromotionDraft {
  title: string
  description: string
  titleEn: string
  descriptionEn: string
  discountPercent: number
  startDate: string
  endDate: string
  published: boolean
  productIds: number[]
}

const adminCsrfToken = document.getElementById('root')?.dataset.adminCsrfToken ?? ''

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body) headers.set('Content-Type', 'application/json')
  if (init?.method && init.method !== 'GET') {
    headers.set('X-CSRF-Token', adminCsrfToken)
  }

  const response = await fetch(url, { ...init, headers })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as {
      message?: string
      errors?: Record<string, string>
    } | null
    const details = body?.errors ? ` ${Object.values(body.errors).join(' ')}` : ''
    throw new Error(`${body?.message ?? `Erreur serveur (${response.status})`}${details}`)
  }

  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export function getPromotions(signal: AbortSignal): Promise<Promotion[]> {
  return request<Promotion[]>('/api/admin/promotions', { signal })
}

export function getPromotionProducts(signal: AbortSignal): Promise<PromotionProduct[]> {
  return request<PromotionProduct[]>('/api/admin/promotions/products', { signal })
}

export function savePromotion(id: number | null, draft: PromotionDraft): Promise<Promotion> {
  return request<Promotion>(id ? `/api/admin/promotions/${id}` : '/api/admin/promotions', {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(draft),
  })
}

export function deletePromotion(id: number): Promise<void> {
  return request<void>(`/api/admin/promotions/${id}`, { method: 'DELETE' })
}
