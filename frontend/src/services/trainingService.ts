export interface Training {
  id: number
  title: string
  titleEn: string | null
  description: string | null
  descriptionEn: string | null
  level: string
  levelEn: string | null
  duration: string
  durationEn: string | null
  price: number
  badge: string | null
  badgeEn: string | null
  imageUrl: string | null
  position: number
  published: boolean
}

export interface TrainingDraft {
  title: string
  titleEn: string
  description: string
  descriptionEn: string
  level: string
  levelEn: string
  duration: string
  durationEn: string
  price: number
  badge: string
  badgeEn: string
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

export function getTrainings(signal?: AbortSignal): Promise<Training[]> {
  return request('/api/admin/trainings', { signal })
}

export function saveTraining(trainingId: number | null, training: TrainingDraft): Promise<Training> {
  const formData = new FormData()
  formData.set('title', training.title)
  formData.set('titleEn', training.titleEn)
  formData.set('description', training.description)
  formData.set('descriptionEn', training.descriptionEn)
  formData.set('level', training.level)
  formData.set('levelEn', training.levelEn)
  formData.set('duration', training.duration)
  formData.set('durationEn', training.durationEn)
  formData.set('price', String(training.price))
  formData.set('badge', training.badge)
  formData.set('badgeEn', training.badgeEn)
  formData.set('position', String(training.position))
  formData.set('published', String(training.published))
  formData.set('removeImage', String(training.removeImage))
  if (training.image) formData.set('image', training.image)

  return request(trainingId ? `/api/admin/trainings/${trainingId}` : '/api/admin/trainings', {
    method: 'POST',
    body: formData,
  })
}

export function deleteTraining(trainingId: number): Promise<void> {
  return request<void>(`/api/admin/trainings/${trainingId}`, { method: 'DELETE' })
}
