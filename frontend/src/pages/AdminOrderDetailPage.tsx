import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import { getAdminOrder, type OrderStatus, type PaymentMethod, type SalesOrder } from '../services/orderService'

const statusLabels: Record<OrderStatus, string> = {
  pending: 'En attente',
  awaiting_payment: 'Validée – en attente de paiement',
  paid: 'Payée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
}

const formatPrice = (price: number) => `${new Intl.NumberFormat('fr-FR').format(price)} GNF`
const formatDate = (date: string) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(date))
const getStatusLabel = (status: OrderStatus) => statusLabels[status] ?? 'Ancien statut à migrer'
const paymentMethodLabels: Record<PaymentMethod, string> = {
  orange_money: 'Orange Money',
  stripe: 'Carte bancaire (Stripe)',
}

function AdminOrderDetailPage() {
  const { id: idParam } = useParams()
  const orderId = Number(idParam)
  const [loadState, setLoadState] = useState<{
    orderId: number
    order: SalesOrder | null
    error: string | null
  } | null>(null)
  const root = document.getElementById('root')

  useEffect(() => {
    const controller = new AbortController()
    if (Number.isInteger(orderId) && orderId > 0) {
      getAdminOrder(orderId, controller.signal)
        .then((order) => setLoadState({ orderId, order, error: null }))
        .catch((requestError: unknown) => {
          if (requestError instanceof Error && requestError.name === 'AbortError') return
          setLoadState({
            orderId,
            order: null,
            error: requestError instanceof Error ? requestError.message : 'Impossible de charger cette commande.',
          })
        })
    }

    return () => controller.abort()
  }, [orderId])

  const currentState = loadState?.orderId === orderId ? loadState : null
  const order = currentState?.order ?? null
  const error = Number.isInteger(orderId) && orderId > 0
    ? currentState?.error ?? null
    : 'Cette commande est introuvable.'

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="orders" logoutToken={root?.dataset.logoutCsrfToken ?? ''} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span>
            <Link to="/admin/orders">Commandes</Link><span>›</span>
            <strong>{order?.reference ?? 'Détail de commande'}</strong>
          </div>
          <span className="catalog-header-label">{root?.dataset.userIdentifier ?? ''}</span>
        </header>
        <div className="dashboard-body catalog-body">
          <div className="dashboard-title-row">
            <div>
              <h1>{order ? `Commande ${order.reference}` : 'Détail de commande'}</h1>
              <p>Consultez les articles, le client et les informations de livraison.</p>
            </div>
            <Link className="catalog-secondary-button orders-back-link" to="/admin/orders">← Retour aux commandes</Link>
          </div>

          {error && <p className="catalog-alert" role="alert">{error}</p>}
          {!order && !error && <p className="catalog-empty orders-detail-loading">Chargement de la commande…</p>}
          {order && (
            <>
              <section className="orders-detail-summary">
                <div>
                  <span>Statut</span>
                  <strong className={`catalog-status order-status-${order.status}`}>{getStatusLabel(order.status)}</strong>
                </div>
                <div><span>Date de commande</span><strong>{formatDate(order.createdAt)}</strong></div>
                <div><span>Nombre d’articles</span><strong>{order.items.reduce((count, item) => count + item.quantity, 0)}</strong></div>
                <div><span>Montant total</span><strong>{formatPrice(order.total)}</strong></div>
              </section>

              <div className="orders-detail-layout">
                <section className="catalog-panel orders-detail-products">
                  <header className="orders-detail-heading">
                    <h2>Articles commandés</h2>
                    <span>{order.items.length} référence{order.items.length > 1 ? 's' : ''}</span>
                  </header>
                  <div className="orders-detail-product-list">
                    {order.items.map((item, index) => (
                      <article className="orders-detail-product" key={`${order.id}-${index}`}>
                        <OrderItemImage name={item.name} image={item.image} />
                        <div className="orders-detail-product-name">
                          <strong>{item.name}</strong>
                          <span>{formatPrice(item.unitPrice)} l’unité</span>
                        </div>
                        <span className="orders-detail-quantity">Quantité : {item.quantity}</span>
                        <strong className="orders-detail-subtotal">{formatPrice(item.unitPrice * item.quantity)}</strong>
                      </article>
                    ))}
                  </div>
                  <div className="orders-detail-total">
                    <span>Total des articles</span><strong>{formatPrice(order.total)}</strong>
                  </div>
                </section>

                <aside className="catalog-panel orders-customer-card">
                  <div className="orders-detail-heading"><h2>Informations client</h2></div>
                  <dl>
                    <div><dt>Nom</dt><dd>{order.customerName}</dd></div>
                    <div><dt>Téléphone</dt><dd><a href={`tel:${order.customerPhone}`}>{order.customerPhone}</a></dd></div>
                    <div><dt>Adresse de livraison</dt><dd>{order.deliveryAddress}</dd></div>
                    <div><dt>Moyen de paiement</dt><dd>{order.paymentMethod ? paymentMethodLabels[order.paymentMethod] : 'Non renseigné'}</dd></div>
                    <div><dt>Référence</dt><dd>{order.reference}</dd></div>
                  </dl>
                </aside>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  )
}

function OrderItemImage({ name, image }: { name: string; image: string | null }) {
  const [hasError, setHasError] = useState(false)

  return (
    <div className="orders-detail-image">
      {image && !hasError
        ? <img src={image} alt={name} onError={() => setHasError(true)} />
        : <span aria-label="Image non disponible">⬡</span>}
    </div>
  )
}

export default AdminOrderDetailPage
