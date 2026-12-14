export type TrainingRegistrationStatus = 'pending' | 'confirmed' | 'cancelled'

export interface TrainingRegistration {
  id: number
  name: string
  email: string
  phone: string
  training: string
  createdAt: string
  status: TrainingRegistrationStatus
}

const adminCsrfToken = document.getElementById('root')?.dataset.adminCsrfToken ?? ''

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body) headers.set('Content-Type', 'application/json')
  if (init?.method && init.method !== 'GET') headers.set('X-CSRF-Token', adminCsrfToken)

  const response = await fetch(url, { ...init, headers })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string } | null
    throw new Error(body?.message ?? `Erreur serveur (${response.status})`)
  }

  return response.json() as Promise<T>
}

export function getTrainingRegistrations(signal?: AbortSignal): Promise<{
  items: TrainingRegistration[]
  statuses: TrainingRegistrationStatus[]
}> {
  return request('/api/admin/training-registrations', { signal })
}

export function updateTrainingRegistrationStatus(
  id: number,
  status: TrainingRegistrationStatus,
): Promise<TrainingRegistration> {
  return request(`/api/admin/training-registrations/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}
