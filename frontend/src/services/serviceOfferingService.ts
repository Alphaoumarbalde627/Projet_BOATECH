export interface ServiceOffering {
  id: number
  title: string
  titleEn: string | null
  description: string
  descriptionEn: string | null
  imageUrl: string | null
  position: number
  published: boolean
}

export interface ServiceOfferingDraft {
  title: string
  titleEn: string
  description: string
  descriptionEn: string
  image: File | null
  removeImage: boolean
  position: number
  published: boolean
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

export function getServiceOfferings(signal?: AbortSignal): Promise<ServiceOffering[]> {
  return request('/api/admin/services', { signal })
}

export function saveServiceOffering(
  serviceId: number | null,
  service: ServiceOfferingDraft,
): Promise<ServiceOffering> {
  const formData = new FormData()
  formData.set('title', service.title)
  formData.set('titleEn', service.titleEn)
  formData.set('description', service.description)
  formData.set('descriptionEn', service.descriptionEn)
  formData.set('position', String(service.position))
  formData.set('published', String(service.published))
  formData.set('removeImage', String(service.removeImage))
  if (service.image) formData.set('image', service.image)

  return request(serviceId ? `/api/admin/services/${serviceId}` : '/api/admin/services', {
    method: 'POST',
    body: formData,
  })
}

export function deleteServiceOffering(serviceId: number): Promise<void> {
  return request<void>(`/api/admin/services/${serviceId}`, { method: 'DELETE' })
}
