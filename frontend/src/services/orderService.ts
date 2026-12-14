export const orderStatuses = ['pending', 'awaiting_payment', 'paid', 'delivered', 'cancelled'] as const
export type OrderStatus = typeof orderStatuses[number]
export type OrderView = 'current' | 'history'

export const archivedOrderStatuses: OrderStatus[] = ['delivered', 'cancelled']
export const ORDER_COUNT_UPDATED_EVENT = 'boa:orders-updated'
export type PaymentMethod = 'orange_money' | 'stripe'

export interface SalesOrder {
  id: number
  reference: string
  customerName: string
  customerPhone: string
  deliveryAddress: string
  paymentMethod: PaymentMethod | null
  status: OrderStatus
  total: number
  createdAt: string
  items: Array<{ name: string; image: string | null; unitPrice: number; quantity: number }>
}

export interface AdminOrderCounts {
  pending: number
  awaitingPayment: number
}

const adminCsrfToken = document.getElementById('root')?.dataset.adminCsrfToken ?? ''
const customerCsrfToken = document.getElementById('root')?.dataset.orderCsrfToken ?? ''

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body) headers.set('Content-Type', 'application/json')
  if (init?.method && init.method !== 'GET') {
    headers.set('X-CSRF-Token', url.startsWith('/api/admin') ? adminCsrfToken : customerCsrfToken)
  }

  const response = await fetch(url, { ...init, headers })
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string; errors?: Record<string, string> } | null
    const details = body?.errors ? ` ${Object.values(body.errors).join(' ')}` : ''
    throw new Error(`${body?.message ?? `Erreur serveur (${response.status})`}${details}`)
  }

  return response.json() as Promise<T>
}

export function placeOrder(input: {
  customerName: string
  customerPhone: string
  deliveryAddress: string
  paymentMethod: PaymentMethod
  items: Array<{ productId: number; quantity: number }>
}): Promise<SalesOrder> {
  return request<SalesOrder>('/api/orders', { method: 'POST', body: JSON.stringify(input) })
}

export function getAdminOrders(
  status: string,
  view: OrderView,
  signal?: AbortSignal,
): Promise<{ items: SalesOrder[]; statuses: OrderStatus[]; view: OrderView }> {
  const query = new URLSearchParams({ view })
  if (status) query.set('status', status)

  return request(`/api/admin/orders?${query}`, { signal })
}

export function getAdminOrder(orderId: number, signal?: AbortSignal): Promise<SalesOrder> {
  return request<SalesOrder>(`/api/admin/orders/${orderId}`, { signal })
}

export function getAdminOrderCounts(signal?: AbortSignal): Promise<AdminOrderCounts> {
  return request('/api/admin/orders/counts', { signal })
}

export async function updateOrderStatus(orderId: number, status: OrderStatus): Promise<SalesOrder> {
  const order = await request<SalesOrder>(`/api/admin/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })

  window.dispatchEvent(new Event(ORDER_COUNT_UPDATED_EVENT))

  return order
}
