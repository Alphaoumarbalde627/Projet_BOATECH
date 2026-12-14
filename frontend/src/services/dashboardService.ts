export type DashboardPeriod = '7days' | '30days' | 'month' | 'year'

export interface DashboardSummary {
  revenue: number
  orders: number
  customers: number
  products: number
  lowStock: number
  previousRevenue: number
  previousOrders: number
  previousCustomers: number
  lowStockThreshold: number
}

export interface DashboardOrder {
  id: number
  reference: string
  customer: string
  createdAt: string
  total: number
  status: string
  statusLabel: string
  tone: 'pending' | 'awaiting' | 'paid' | 'delivered' | 'cancelled'
}

export interface DashboardSalesPoint {
  label: string
  value: number
}

export interface DashboardBreakdownItem {
  status: string
  label: string
  tone: 'pending' | 'awaiting' | 'paid' | 'delivered' | 'cancelled'
  count: number
  percentage: number
}

export interface DashboardData {
  period: DashboardPeriod
  generatedAt: string
  summary: DashboardSummary
  salesSeries: DashboardSalesPoint[]
  orders: DashboardOrder[]
  bestSellers: Array<{ name: string; quantity: number; revenue: number }>
  stockAlerts: Array<{ id: number; name: string; stockQuantity: number }>
  orderBreakdown: DashboardBreakdownItem[]
}

export async function getDashboardData(
  period: DashboardPeriod,
  signal: AbortSignal,
): Promise<DashboardData> {
  const query = new URLSearchParams({ period })
  const response = await fetch(`/api/admin/dashboard?${query}`, { signal })

  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string } | null
    throw new Error(body?.message ?? `Impossible de charger le tableau de bord (${response.status}).`)
  }

  return response.json() as Promise<DashboardData>
}
