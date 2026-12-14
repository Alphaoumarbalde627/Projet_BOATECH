import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import {
  archivedOrderStatuses,
  getAdminOrders,
  orderStatuses,
  updateOrderStatus,
  type PaymentMethod,
  type OrderStatus,
  type OrderView,
  type SalesOrder,
} from '../services/orderService'

const statusLabels: Record<OrderStatus, string> = {
  pending: 'En attente',
  awaiting_payment: 'Validée – en attente de paiement',
  paid: 'Payée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
}

const transitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ['awaiting_payment', 'cancelled'],
  awaiting_payment: ['paid', 'cancelled'],
  paid: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

const formatPrice = (price: number) => `${new Intl.NumberFormat('fr-FR').format(price)} GNF`
const formatDate = (date: string) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date))
const getStatusLabel = (status: OrderStatus) => statusLabels[status] ?? 'Ancien statut à migrer'
const paymentMethodLabels: Record<PaymentMethod, string> = {
  orange_money: 'Orange Money',
  stripe: 'Carte bancaire (Stripe)',
}
const getPaymentMethodLabel = (method: PaymentMethod | null) => method ? paymentMethodLabels[method] : 'Non renseigné'

function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const view: OrderView = searchParams.get('view') === 'history' ? 'history' : 'current'
  const [orders, setOrders] = useState<SalesOrder[]>([])
  const [filter, setFilter] = useState('')
  const [selectedStatuses, setSelectedStatuses] = useState<Record<number, OrderStatus>>({})
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<number | null>(null)
  const root = document.getElementById('root')

  function changeStatusFilter(status: string) {
    setFilter(status)
    if (!status) return

    const statusIsArchived = archivedOrderStatuses.includes(status as OrderStatus)
    if (statusIsArchived !== (view === 'history')) {
      setSearchParams(statusIsArchived ? { view: 'history' } : {})
    }
  }

  const loadOrders = useCallback((signal?: AbortSignal) => {
    getAdminOrders(filter, view, signal)
      .then(({ items }) => {
        setOrders(items)
        setSelectedStatuses(Object.fromEntries(items.map((order) => [order.id, order.status])))
        setError('')
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof Error && requestError.name === 'AbortError') return
        setError(requestError instanceof Error ? requestError.message : 'Impossible de charger les commandes.')
      })
      .finally(() => setLoading(false))
  }, [filter, view])

  useEffect(() => {
    const controller = new AbortController()
    loadOrders(controller.signal)

    return () => controller.abort()
  }, [loadOrders])

  async function saveStatus(orderId: number) {
    const order = orders.find((item) => item.id === orderId)
    const status = selectedStatuses[orderId]
    if (!order || !status || status === order.status) return

    setSavingId(orderId)
    setError('')
    setSuccess('')
    try {
      const updated = await updateOrderStatus(orderId, status)
      if (archivedOrderStatuses.includes(updated.status)) {
        setOrders((current) => current.filter((item) => item.id !== orderId))
        setSuccess(`La commande ${updated.reference} a été déplacée vers l’historique.`)
      } else if (filter && filter !== updated.status) {
        setOrders((current) => current.filter((item) => item.id !== orderId))
      } else {
        setOrders((current) => current.map((item) => item.id === orderId ? updated : item))
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Impossible de modifier le statut.')
      loadOrders()
    } finally {
      setSavingId(null)
    }
  }

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="orders" logoutToken={root?.dataset.logoutCsrfToken ?? ''} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span><strong>Commandes</strong>
          </div>
          <span className="catalog-header-label">{root?.dataset.userIdentifier ?? ''}</span>
        </header>
        <div className="dashboard-body catalog-body">
          <div className="dashboard-title-row">
            <div>
              <h1>{view === 'history' ? 'Historique des commandes' : 'Commandes en cours'}</h1>
              <p>{view === 'history' ? 'Consultez les commandes livrées ou annulées.' : 'Suivez le paiement et traitez les commandes en cours.'}</p>
            </div>
            <button
              type="button"
              className="catalog-secondary-button"
              onClick={() => {
                setLoading(true)
                loadOrders()
              }}
              disabled={loading}
            >
              Actualiser
            </button>
          </div>
          <nav className="orders-view-tabs" aria-label="Listes de commandes">
            <button
              type="button"
              className={view === 'current' ? 'active' : ''}
              aria-current={view === 'current' ? 'page' : undefined}
              onClick={() => {
                setFilter('')
                setSearchParams({})
              }}
            >
              Commandes en cours
            </button>
            <button
              type="button"
              className={view === 'history' ? 'active' : ''}
              aria-current={view === 'history' ? 'page' : undefined}
              onClick={() => {
                setFilter('')
                setSearchParams({ view: 'history' })
              }}
            >
              Historique
            </button>
          </nav>
          <section className="catalog-panel">
            <div className="catalog-toolbar">
              <label className="catalog-search">
                <span aria-hidden="true">⌕</span>
                <span className="visually-hidden">Filtrer les commandes</span>
                <select value={filter} onChange={(event) => changeStatusFilter(event.target.value)} aria-label="Filtrer par statut">
                  <option value="">Tous les statuts</option>
                  {orderStatuses.map((status) => <option value={status} key={status}>{statusLabels[status]}</option>)}
                </select>
              </label>
              <span className="catalog-header-label">{orders.length} commande{orders.length > 1 ? 's' : ''}</span>
            </div>
            {error && <p className="catalog-alert" role="alert">{error}</p>}
            {success && <p className="orders-success-message" role="status">{success}</p>}
            <div className="catalog-table-wrap">
              <table className="catalog-table orders-management-table">
                <thead>
                  <tr><th>Commande</th><th>Client</th><th>Articles</th><th>Montant</th><th>Statut</th><th>Traitement</th><th>Détails</th></tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td><strong>{order.reference}</strong><small className="orders-date">{formatDate(order.createdAt)}</small></td>
                      <td><strong>{order.customerName}</strong><small className="orders-date">{order.customerPhone}</small><small className="orders-address">{order.deliveryAddress}</small></td>
                      <td>
                        <ul className="orders-items-list">
                          {order.items.map((item, index) => (
                            <li key={`${order.id}-${index}`}>{item.quantity} × {item.name} <small>{formatPrice(item.unitPrice)}</small></li>
                          ))}
                        </ul>
                      </td>
                      <td className="catalog-price">
                        {formatPrice(order.total)}
                        <small className="orders-date">{getPaymentMethodLabel(order.paymentMethod)}</small>
                      </td>
                      <td><span className={`catalog-status order-status-${order.status}`}>{getStatusLabel(order.status)}</span></td>
                      <td>
                        {(transitions[order.status] ?? []).length > 0 ? (
                          <div className="orders-status-control">
                            <select
                              value={selectedStatuses[order.id] ?? order.status}
                              onChange={(event) => setSelectedStatuses((current) => ({ ...current, [order.id]: event.target.value as OrderStatus }))}
                              aria-label={`Nouveau statut de ${order.reference}`}
                            >
                              <option value={order.status}>{getStatusLabel(order.status)}</option>
                              {(transitions[order.status] ?? []).map((status) => <option value={status} key={status}>{getStatusLabel(status)}</option>)}
                            </select>
                            <button
                              type="button"
                              className="catalog-primary-button stock-save-button"
                              disabled={savingId === order.id || selectedStatuses[order.id] === order.status}
                              onClick={() => saveStatus(order.id)}
                            >
                              {savingId === order.id ? '…' : 'Mettre à jour'}
                            </button>
                          </div>
                        ) : <span className="catalog-header-label">
                          {order.status === 'delivered' || order.status === 'cancelled'
                            ? 'Traitement terminé'
                            : 'Statut à migrer'}
                        </span>}
                      </td>
                      <td><Link className="orders-detail-link" to={`/admin/orders/${order.id}`}>Voir</Link></td>
                    </tr>
                  ))}
                  {!loading && orders.length === 0 && (
                    <tr><td className="catalog-empty" colSpan={7}>
                      {view === 'history' ? 'Aucune commande dans l’historique.' : 'Aucune commande en cours pour ce filtre.'}
                    </td></tr>
                  )}
                  {loading && <tr><td className="catalog-empty" colSpan={7}>Chargement des commandes…</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </section>
    </main>
  )
}

export default AdminOrdersPage
