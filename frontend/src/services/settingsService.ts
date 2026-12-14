export interface AdminProfile {
  firstName: string
  lastName: string
  email: string
  phone: string
}

const adminCsrfToken = document.getElementById('root')?.dataset.adminCsrfToken ?? ''

async function request<T>(init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  headers.set('Content-Type', 'application/json')
  if (init?.method && init.method !== 'GET') {
    headers.set('X-CSRF-Token', adminCsrfToken)
  }

  const response = await fetch('/api/admin/settings/profile', { ...init, headers })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string; errors?: Record<string, string> } | null
    const details = body?.errors ? ` ${Object.values(body.errors).join(' ')}` : ''
    throw new Error(`${body?.message ?? `Erreur serveur (${response.status})`}${details}`)
  }

  return response.json() as Promise<T>
}

export function getAdminProfile(signal?: AbortSignal): Promise<AdminProfile> {
  return request<AdminProfile>({ signal })
}

export function saveAdminProfile(profile: AdminProfile): Promise<AdminProfile> {
  return request<AdminProfile>({
    method: 'PUT',
    body: JSON.stringify(profile),
  })
}
