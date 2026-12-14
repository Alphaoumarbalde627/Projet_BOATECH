import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import {
  getDashboardData,
  type DashboardData,
  type DashboardPeriod,
  type DashboardSalesPoint,
} from '../services/dashboardService'

type DashboardIconName = 'revenue' | 'orders' | 'customers' | 'products' | 'stock' | 'refresh' | 'calendar' | 'plus' | 'chart' | 'arrow'

const iconContent: Record<DashboardIconName, ReactNode> = {
  revenue: <><path d="M12 2v20" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>,
  orders: <><path d="M6 3h12l2 4H4l2-4Z" /><path d="M4 7v13h16V7M9 11v5m6-5v5" /></>,
  customers: <><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0m3-9a3 3 0 1 0-1-5.8m2 8.8a5 5 0 0 1 2 4" /></>,
  products: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 8 9 5 9-5m-18 5 9 5 9-5m-18 5 9 5 9-5" /></>,
  stock: <><path d="M4 7h16M4 12h16M4 17h10" /><circle cx="18" cy="17" r="3" /></>,
  refresh: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.4-3" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  plus: <><path d="M12 5v14m-7-7h14" /></>,
  chart: <><path d="M3 3v18h18" /><path d="m7 14 4-4 4 3 6-7" /></>,
  arrow: <><path d="M7 17 17 7M7 7h10v10" /></>,
}

function DashboardIcon({ name }: { name: DashboardIconName }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {iconContent[name]}
    </svg>
  )
}

const periodLabels: Record<DashboardPeriod, string> = {
  '7days': '7 derniers jours',
  '30days': '30 derniers jours',
  month: 'Ce mois',
  year: 'Cette année',
}

const formatNumber = (value: number) => new Intl.NumberFormat('fr-GN', { maximumFractionDigits: 0 }).format(value)
const formatCurrency = (value: number) => `${formatNumber(value)} GNF`
const dateTimeFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
const orderDateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

function comparePeriods(current: number, previous: number) {
  if (previous === 0) {
    return current === 0
      ? { label: 'Stable sur la période précédente', tone: 'neutral' }
      : { label: 'Aucune période comparable', tone: 'neutral' }
  }

  const difference = ((current - previous) / previous) * 100
  const formattedDifference = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 1,
    signDisplay: 'always',
  }).format(difference)

  return {
    label: `${formattedDifference} % vs période précédente`,
    tone: difference > 0 ? 'positive' : difference < 0 ? 'negative' : 'neutral',
  }
}

function makeChartGeometry(series: DashboardSalesPoint[]) {
  const width = 720
  const height = 250
  const left = 62
  const right = 12
  const top = 18
  const bottom = 40
  const maximum = Math.max(1, ...series.map((point) => point.value))
  const points = series.map((point, index) => {
    const x = left + (index / Math.max(1, series.length - 1)) * (width - left - right)
    const y = top + (1 - point.value / maximum) * (height - top - bottom)
    return { x, y, label: point.label, value: point.value }
  })
  const line = points.map((point) => `${point.x},${point.y}`).join(' ')
  const area = points.length > 0
    ? `M ${points[0].x} ${height - bottom} L ${points.map((point) => `${point.x} ${point.y}`).join(' L ')} L ${points[points.length - 1].x} ${height - bottom} Z`
    : ''

  return { width, height, left, right, top, bottom, maximum, points, line, area }
}

function gradientForBreakdown(data: DashboardData) {
  const total = data.orderBreakdown.reduce((sum, item) => sum + item.count, 0)
  if (total === 0) return '#e8edf3'

  const colors: Record<string, string> = {
    pending: '#f59e0b',
    awaiting: '#4f7de8',
    paid: '#19a875',
    delivered: '#8064d8',
    cancelled: '#e16b71',
  }
  let position = 0
  const segments = data.orderBreakdown
    .filter((item) => item.count > 0)
    .map((item) => {
      const end = position + (item.count / total) * 100
      const segment = `${colors[item.tone]} ${position}% ${end}%`
      position = end
      return segment
    })

  return `conic-gradient(${segments.join(', ')})`
}

function AdminDashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>('month')
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const initialLoad = useRef(true)
  const navigate = useNavigate()
  const root = document.getElementById('root')
  const logoutToken = root?.dataset.logoutCsrfToken ?? ''
  const userIdentifier = root?.dataset.userIdentifier ?? ''
  const firstName = root?.dataset.userFirstName ?? ''
  const lastName = root?.dataset.userLastName ?? ''
  const userName = [firstName, lastName].filter(Boolean).join(' ') || userIdentifier || 'Administrateur'
  const userInitials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toLocaleUpperCase('fr-FR')
    || userIdentifier.slice(0, 2).toLocaleUpperCase('fr-FR')

  useEffect(() => {
    const controller = new AbortController()
    let requestInFlight = false

    function loadDashboard() {
      if (requestInFlight) return
      requestInFlight = true
      setRefreshing(true)
      setError('')
      getDashboardData(period, controller.signal)
        .then((data) => {
          setDashboardData(data)
          initialLoad.current = false
        })
        .catch((requestError: unknown) => {
          if (!controller.signal.aborted) {
            setError(requestError instanceof Error
              ? requestError.message
              : 'Impossible de charger les données du tableau de bord.')
          }
        })
        .finally(() => {
          requestInFlight = false
          if (!controller.signal.aborted) {
            setLoading(false)
            setRefreshing(false)
          }
        })
    }

    if (initialLoad.current) setLoading(true)
    loadDashboard()
    const refreshInterval = window.setInterval(loadDashboard, 60_000)

    return () => {
      window.clearInterval(refreshInterval)
      controller.abort()
    }
  }, [period, refreshKey])

  const data = dashboardData
  const summary = data?.summary
  const chart = makeChartGeometry(data?.salesSeries ?? [])
  const activeOrdersCount = data?.orderBreakdown.reduce((count, item) => count + item.count, 0) ?? 0
  const chartLabelInterval = Math.max(1, Math.ceil(chart.points.length / 7))
  const metrics = summary ? [
    {
      title: 'Ventes encaissées',
      value: formatCurrency(summary.revenue),
      foot: comparePeriods(summary.revenue, summary.previousRevenue),
      icon: 'revenue' as const,
      tone: 'orange',
    },
    {
      title: 'Commandes',
      value: formatNumber(summary.orders),
      foot: comparePeriods(summary.orders, summary.previousOrders),
      icon: 'orders' as const,
      tone: 'blue',
    },
    {
      title: 'Clients actifs',
      value: formatNumber(summary.customers),
      foot: comparePeriods(summary.customers, summary.previousCustomers),
      icon: 'customers' as const,
      tone: 'violet',
    },
    {
      title: 'Produits au catalogue',
      value: formatNumber(summary.products),
      foot: { label: 'Tous les produits enregistrés', tone: 'neutral' },
      icon: 'products' as const,
      tone: 'teal',
    },
    {
      title: 'Stock à surveiller',
      value: formatNumber(summary.lowStock),
      foot: { label: `Seuil d’alerte : ${summary.lowStockThreshold} unités ou moins`, tone: summary.lowStock > 0 ? 'warning' : 'neutral' },
      icon: 'stock' as const,
      tone: 'red',
    },
  ] : []

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="dashboard" logoutToken={logoutToken} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span>
            <strong>Tableau de bord</strong>
          </div>
          <div className="dashboard-header-actions">
            <span className="dashboard-current-date">
              {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' }).format(new Date())}
            </span>
            <span className="header-avatar" aria-label={userName}>{userInitials}</span>
          </div>
        </header>

        <div className="dashboard-body dashboard-overview">
          <div className="dashboard-title-row dashboard-overview-heading">
            <div>
              <span className="dashboard-eyebrow">VUE D’ENSEMBLE</span>
              <h1>Bonjour{firstName ? ` ${firstName}` : ''}</h1>
              <p>Suivez l’activité de votre boutique et prenez les bonnes décisions.</p>
            </div>
            <div className="dashboard-title-actions dashboard-controls">
              <label className="dashboard-period-select">
                <DashboardIcon name="calendar" />
                <span className="visually-hidden">Période des indicateurs</span>
                <select value={period} onChange={(event) => setPeriod(event.currentTarget.value as DashboardPeriod)}>
                  {(Object.keys(periodLabels) as DashboardPeriod[]).map((value) => (
                    <option key={value} value={value}>{periodLabels[value]}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="dashboard-refresh-button"
                onClick={() => setRefreshKey((key) => key + 1)}
                disabled={refreshing}
                aria-label={refreshing ? 'Actualisation en cours' : 'Actualiser les indicateurs'}
              >
                <DashboardIcon name="refresh" />
                <span>{refreshing ? 'Actualisation…' : 'Actualiser'}</span>
              </button>
              <button
                type="button"
                className="dashboard-add-button"
                onClick={() => navigate('/admin/products', { state: { openCreate: true } })}
              >
                <DashboardIcon name="plus" />
                <span>Ajouter un produit</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="dashboard-error" role="alert">
              <span>{error}</span>
              <button type="button" onClick={() => setRefreshKey((key) => key + 1)}>Réessayer</button>
            </div>
          )}

          {!data && loading ? (
            <section className="dashboard-summary dashboard-summary-loading" aria-label="Chargement des indicateurs">
              {Array.from({ length: 5 }, (_, index) => <div className="dashboard-metric-skeleton" key={index} />)}
            </section>
          ) : !data || !summary ? (
            <section className="dashboard-empty-state">
              <span className="dashboard-empty-icon"><DashboardIcon name="chart" /></span>
              <h2>Les indicateurs ne sont pas disponibles</h2>
              <p>Vérifiez votre connexion puis réessayez.</p>
              <button type="button" className="dashboard-add-button" onClick={() => setRefreshKey((key) => key + 1)}>
                Réessayer
              </button>
            </section>
          ) : (
            <>
              <section className="dashboard-summary" aria-label="Indicateurs clés">
                {metrics.map((metric) => (
                  <article className={`dashboard-summary-card ${metric.tone}`} key={metric.title}>
                    <div className={`dashboard-metric-icon ${metric.tone}`}>
                      <DashboardIcon name={metric.icon} />
                    </div>
                    <div className="dashboard-metric-content">
                      <span className="dashboard-metric-title">{metric.title}</span>
                      <strong className="dashboard-metric-value">{metric.value}</strong>
                      <small className={`dashboard-metric-foot ${metric.foot.tone}`}>{metric.foot.label}</small>
                    </div>
                  </article>
                ))}
              </section>

              <section className="dashboard-charts dashboard-data-panels">
                <article className="dashboard-panel revenue-panel dashboard-data-panel">
                  <div className="dashboard-panel-heading dashboard-data-heading">
                    <div>
                      <span className="dashboard-panel-kicker">PERFORMANCE COMMERCIALE</span>
                      <h2>Évolution des ventes encaissées</h2>
                      <p>{periodLabels[period]} · commandes payées ou livrées</p>
                    </div>
                    <div className="dashboard-chart-total">
                      <span>Total sur la période</span>
                      <strong>{formatCurrency(summary.revenue)}</strong>
                    </div>
                  </div>

                  <div className="dashboard-chart-wrap">
                    <svg className="revenue-chart dashboard-sales-chart" viewBox={`0 0 ${chart.width} ${chart.height}`} role="img" aria-label={`Ventes encaissées pour ${periodLabels[period]}`}>
                      <defs>
                        <linearGradient id="sales-area" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor="#e85a18" stopOpacity=".2" />
                          <stop offset="100%" stopColor="#e85a18" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
                        const y = chart.top + (1 - fraction) * (chart.height - chart.top - chart.bottom)
                        const tickValue = chart.maximum * fraction
                        const tickLabel = tickValue >= 1_000_000
                          ? `${formatNumber(Math.round(tickValue / 1_000_000))} M`
                          : tickValue >= 1_000
                            ? `${formatNumber(Math.round(tickValue / 1_000))} k`
                            : formatNumber(Math.round(tickValue))
                        return (
                          <g key={fraction}>
                            <line x1={chart.left} x2={chart.width - chart.right} y1={y} y2={y} className="chart-grid-line" />
                            <text x={chart.left - 10} y={y + 4} textAnchor="end" className="chart-axis-label">{tickLabel}</text>
                          </g>
                        )
                      })}
                      {summary.revenue > 0 && (
                        <>
                          <path d={chart.area} className="dashboard-sales-area" />
                          <polyline points={chart.line} className="sales-line" />
                          {chart.points.map((point, index) => (
                            <circle
                              cx={point.x}
                              cy={point.y}
                              r={index === chart.points.length - 1 ? 4 : 2.5}
                              className="sales-point"
                              key={`${point.label}-${index}`}
                            >
                              <title>{`${point.label} : ${formatCurrency(point.value)}`}</title>
                            </circle>
                          ))}
                        </>
                      )}
                      {chart.points.map((point, index) => (
                        (index % chartLabelInterval === 0 || index === chart.points.length - 1) && (
                          <text
                            x={point.x}
                            y={chart.height - 11}
                            textAnchor="middle"
                            className="chart-month-label"
                            key={`label-${point.label}-${index}`}
                          >
                            {point.label}
                          </text>
                        )
                      ))}
                    </svg>
                    {summary.revenue === 0 && (
                      <p className="dashboard-chart-empty">Aucune vente encaissée sur cette période.</p>
                    )}
                  </div>
                </article>

                <article className="dashboard-panel breakdown-panel dashboard-data-panel">
                  <div className="dashboard-panel-heading dashboard-data-heading">
                    <div>
                      <span className="dashboard-panel-kicker">SUIVI DES COMMANDES</span>
                      <h2>Répartition des statuts</h2>
                      <p>{periodLabels[period]}</p>
                    </div>
                  </div>
                  <div className="dashboard-breakdown">
                    <div className="dashboard-donut" style={{ background: gradientForBreakdown(data) }}>
                      <div>
                        <strong>{formatNumber(activeOrdersCount)}</strong>
                        <span>commandes</span>
                      </div>
                    </div>
                    {activeOrdersCount > 0 ? (
                      <ul className="order-legend">
                        {data.orderBreakdown.filter((item) => item.count > 0).map((item) => (
                          <li key={item.status}>
                            <i className={item.tone} />
                            <span>{item.label}</span>
                            <strong>{formatNumber(item.count)}</strong>
                            <small>{new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(item.percentage)}%</small>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="dashboard-breakdown-empty">Aucune commande sur cette période.</p>
                    )}
                  </div>
                </article>
              </section>

              <section className="dashboard-lower dashboard-insights">
                <article className="dashboard-panel recent-orders-panel dashboard-data-panel">
                  <div className="dashboard-panel-heading dashboard-data-heading">
                    <div>
                      <span className="dashboard-panel-kicker">DERNIÈRE ACTIVITÉ</span>
                      <h2>Commandes récentes</h2>
                    </div>
                    <Link to="/admin/orders" className="dashboard-panel-link">
                      Toutes les commandes <DashboardIcon name="arrow" />
                    </Link>
                  </div>
                  {data.orders.length > 0 ? (
                    <div className="orders-table-wrap">
                      <table className="dashboard-orders-table">
                        <thead>
                          <tr><th>Référence</th><th>Client</th><th>Date</th><th>Montant</th><th>Statut</th></tr>
                        </thead>
                        <tbody>
                          {data.orders.map((order) => (
                            <tr key={order.id}>
                              <td><Link to={`/admin/orders/${order.id}`} className="dashboard-order-reference">{order.reference}</Link></td>
                              <td>{order.customer}</td>
                              <td>{orderDateFormat.format(new Date(order.createdAt))}</td>
                              <td className="dashboard-order-total">{formatCurrency(order.total)}</td>
                              <td><span className={`order-status ${order.tone}`}>{order.statusLabel}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="dashboard-panel-empty">Aucune commande sur cette période.</p>
                  )}
                </article>

                <article className="dashboard-panel best-sellers-panel dashboard-data-panel">
                  <div className="dashboard-panel-heading dashboard-data-heading">
                    <div>
                      <span className="dashboard-panel-kicker">MEILLEURES VENTES</span>
                      <h2>Produits populaires</h2>
                    </div>
                  </div>
                  {data.bestSellers.length > 0 ? (
                    <div className="best-sellers-list">
                      {data.bestSellers.map((product, index) => (
                        <div className="best-seller dashboard-best-seller" key={product.name}>
                          <span className={`dashboard-rank ${index === 0 ? 'first' : ''}`}>{String(index + 1).padStart(2, '0')}</span>
                          <span className="dashboard-best-seller-copy">
                            <strong>{product.name}</strong>
                            <small>{formatNumber(product.quantity)} vendu{product.quantity === 1 ? '' : 's'}</small>
                          </span>
                          <span className="dashboard-best-seller-revenue">{formatCurrency(product.revenue)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="dashboard-panel-empty">Les ventes de produits apparaîtront ici.</p>
                  )}
                </article>

                <article className="dashboard-panel stock-alerts-panel dashboard-data-panel">
                  <div className="dashboard-panel-heading dashboard-data-heading">
                    <div>
                      <span className="dashboard-panel-kicker">INVENTAIRE</span>
                      <h2>Stock à surveiller</h2>
                    </div>
                    <span className={`dashboard-stock-count ${summary.lowStock > 0 ? 'warning' : ''}`}>
                      {formatNumber(summary.lowStock)}
                    </span>
                  </div>
                  {data.stockAlerts.length > 0 ? (
                    <div className="stock-alert-list">
                      {data.stockAlerts.map((item) => (
                        <div className="stock-alert dashboard-stock-alert" key={item.id}>
                          <span className={`dashboard-stock-icon ${item.stockQuantity === 0 ? 'empty' : ''}`}>
                            <DashboardIcon name="products" />
                          </span>
                          <span className="dashboard-stock-copy">
                            <strong>{item.name}</strong>
                            <small>{item.stockQuantity === 0 ? 'Rupture de stock' : `${item.stockQuantity} unité${item.stockQuantity === 1 ? '' : 's'} restante${item.stockQuantity === 1 ? '' : 's'}`}</small>
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="dashboard-panel-empty">Aucune alerte. Les stocks sont suffisants.</p>
                  )}
                  <Link className="stock-alert-link dashboard-stock-link" to="/admin/stock">
                    Gérer le stock <DashboardIcon name="arrow" />
                  </Link>
                </article>
              </section>

              <footer className="dashboard-data-footer">
                <span>
                  <i className="dashboard-live-dot" />
                  Données actualisées automatiquement toutes les minutes
                </span>
                <span>Dernière mise à jour : {dateTimeFormat.format(new Date(data.generatedAt))}</span>
              </footer>
            </>
          )}
        </div>
      </section>
    </main>
  )
}

export default AdminDashboardPage
