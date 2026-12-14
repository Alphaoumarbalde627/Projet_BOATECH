export interface StorefrontTraining {
  id: number
  title: string
  titleEn?: string | null
  description: string | null
  descriptionEn?: string | null
  level: string
  levelEn?: string | null
  duration: string
  durationEn?: string | null
  price: number
  badge: string | null
  badgeEn?: string | null
  image: string | null
}

export interface TrainingPage {
  items: StorefrontTraining[]
  page: number
  perPage: number
  total: number
  pages: number
}

async function request<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string } | null
    throw new Error(body?.message ?? `Erreur serveur (${response.status})`)
  }

  return response.json() as Promise<T>
}

export function getStorefrontTrainings(page: number, signal: AbortSignal): Promise<TrainingPage> {
  return request<TrainingPage>(`/api/trainings?page=${page}`, signal)
}

export function getStorefrontTraining(id: number, signal: AbortSignal): Promise<StorefrontTraining> {
  return request<StorefrontTraining>(`/api/trainings/${id}`, signal)
}

export async function registerForTraining(
  trainingId: number,
  registration: { name: string; email: string; phone: string },
  signal?: AbortSignal,
): Promise<{ message: string }> {
  const csrfToken = document.getElementById('root')?.dataset.trainingRegistrationCsrfToken ?? ''
  const response = await fetch(`/api/trainings/${trainingId}/registrations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
    },
    body: JSON.stringify(registration),
    signal,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string; errors?: Record<string, string> } | null
    const details = body?.errors ? ` ${Object.values(body.errors).join(' ')}` : ''
    throw new Error(`${body?.message ?? `Erreur serveur (${response.status})`}${details}`)
  }

  return response.json() as Promise<{ message: string }>
}
