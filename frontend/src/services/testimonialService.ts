export interface Testimonial {
  id: number
  authorName: string
  role: string | null
  roleEn: string | null
  quote: string
  quoteEn: string | null
  approved: boolean
  createdAt: string
}

export interface TestimonialDraft {
  authorName: string
  role: string
  quote: string
  consent: boolean
  website: string
}

const adminCsrfToken = document.getElementById('root')?.dataset.adminCsrfToken ?? ''
const submissionCsrfToken = document.getElementById('root')?.dataset.testimonialSubmissionCsrfToken ?? ''

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body) headers.set('Content-Type', 'application/json')
  if (init?.method && init.method !== 'GET') headers.set('X-CSRF-Token', adminCsrfToken)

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

export async function submitTestimonial(draft: TestimonialDraft): Promise<void> {
  const headers = new Headers({ 'Content-Type': 'application/json' })
  headers.set('X-CSRF-Token', submissionCsrfToken)

  const response = await fetch('/api/testimonials', {
    method: 'POST',
    headers,
    body: JSON.stringify(draft),
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null) as {
      message?: string
      errors?: Record<string, string>
    } | null
    const details = body?.errors ? ` ${Object.values(body.errors).join(' ')}` : ''
    throw new Error(`${body?.message ?? `Erreur serveur (${response.status})`}${details}`)
  }
}

export function getAdminTestimonials(signal: AbortSignal): Promise<Testimonial[]> {
  return request('/api/admin/testimonials', { signal })
}

export function updateTestimonialApproval(id: number, approved: boolean): Promise<Testimonial> {
  return request(`/api/admin/testimonials/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ approved }),
  })
}

export function updateTestimonialTranslation(
  id: number,
  translation: { quoteEn: string; roleEn: string },
): Promise<Testimonial> {
  return request(`/api/admin/testimonials/${id}/translation`, {
    method: 'PATCH',
    body: JSON.stringify(translation),
  })
}

export function deleteTestimonial(id: number): Promise<void> {
  return request(`/api/admin/testimonials/${id}`, { method: 'DELETE' })
}
