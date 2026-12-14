import { useCallback, useEffect, useState } from 'react'
import boaTechLogo from '../assets/logo.jpeg'
import { getAdminOrderCounts, ORDER_COUNT_UPDATED_EVENT, type AdminOrderCounts } from '../services/orderService'

type AdminSection = 'dashboard' | 'products' | 'categories' | 'stock' | 'orders' | 'services' | 'trainings' | 'trainingRegistrations' | 'promotions' | 'testimonials' | 'settings'

interface AdminNavigationItem {
  label: string
  icon: string
  to?: string
  section?: AdminSection
}

interface AdminSidebarProps {
  activeSection: AdminSection
  logoutToken: string
}

const navigationSections: Array<{ title: string; items: AdminNavigationItem[] }> = [
  {
    title: '',
    items: [{ label: 'Tableau de bord', icon: '▦', to: '/admin/dashboard', section: 'dashboard' as const }],
  },
  {
    title: 'CATALOGUE',
    items: [
      { label: 'Produits', icon: '⬡', to: '/admin/products', section: 'products' as const },
      { label: 'Catégories', icon: '▱', to: '/admin/categories', section: 'categories' as const },
      { label: 'Stocks', icon: '▤', to: '/admin/stock', section: 'stock' as const },
    ],
  },
  {
    title: 'VENTES',
    items: [
      { label: 'Commandes', icon: '🛒', to: '/admin/orders', section: 'orders' as const },
      { label: 'Paiements', icon: '▣' },
      { label: 'Livraisons', icon: '▰' },
    ],
  },
  {
    title: 'FORMATIONS',
    items: [
      { label: 'Formations', icon: '▣', to: '/admin/trainings', section: 'trainings' },
      { label: 'Inscriptions', icon: '▤', to: '/admin/training-registrations', section: 'trainingRegistrations' },
    ],
  },
  {
    title: 'SERVICES',
    items: [
      { label: 'Prestations', icon: '⚒', to: '/admin/services', section: 'services' },
    ],
  },
  {
    title: 'MARKETING',
    items: [
      { label: 'Promotions', icon: '♧', to: '/admin/promotions', section: 'promotions' },
      { label: 'Témoignages', icon: '❝', to: '/admin/testimonials', section: 'testimonials' },
    ],
  },
  {
    title: 'ADMINISTRATION',
    items: [{ label: 'Paramètres', icon: '⚙', to: '/admin/settings', section: 'settings' }],
  },
]

function AdminSidebar({ activeSection, logoutToken }: AdminSidebarProps) {
  const [orderCounts, setOrderCounts] = useState<AdminOrderCounts | null>(null)
  const [countError, setCountError] = useState<string | null>(null)
  const root = document.getElementById('root')
  const userIdentifier = root?.dataset.userIdentifier ?? ''
  const firstName = root?.dataset.userFirstName ?? ''
  const lastName = root?.dataset.userLastName ?? ''
  const displayName = [firstName, lastName].filter(Boolean).join(' ') || userIdentifier || 'Administrateur'
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toLocaleUpperCase('fr-FR')
    || userIdentifier.slice(0, 2).toLocaleUpperCase('fr-FR')

  const refreshOrderCounts = useCallback((signal?: AbortSignal) => {
    getAdminOrderCounts(signal)
      .then((counts) => {
        setOrderCounts(counts)
        setCountError(null)
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof Error && requestError.name === 'AbortError') return
        console.error('Impossible de charger les compteurs de commandes.', requestError)
        setOrderCounts(null)
        setCountError('Les compteurs de commandes sont indisponibles.')
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const handleOrdersUpdated = () => refreshOrderCounts(controller.signal)
    refreshOrderCounts(controller.signal)
    window.addEventListener(ORDER_COUNT_UPDATED_EVENT, handleOrdersUpdated)

    return () => {
      controller.abort()
      window.removeEventListener(ORDER_COUNT_UPDATED_EVENT, handleOrdersUpdated)
    }
  }, [refreshOrderCounts])

  return (
    <aside className="dashboard-sidebar">
      <a className="dashboard-logo" href="/" aria-label="BOA TECH, accueil">
        <img src={boaTechLogo} alt="" />
        <span><strong>BOA TECH</strong><small>Commerce · Formation</small></span>
      </a>

      <nav className="dashboard-nav" aria-label="Navigation administration">
        {navigationSections.map((section, index) => (
          <div className="dashboard-nav-section" key={section.title || 'home'}>
            {section.title && <p className="dashboard-nav-title">{section.title}</p>}
            {section.items.map((item) => {
              const className = `dashboard-nav-item${item.section === activeSection ? ' active' : ''}`

              return item.to && item.section ? (
                <a
                  className={className}
                  href={item.to}
                  key={item.label}
                  aria-label={item.section === 'orders'
                    ? countError ?? (null === orderCounts
                      ? `${item.label}, chargement des compteurs`
                      : `${item.label}, ${orderCounts.pending} en attente, ${orderCounts.awaitingPayment} validées en attente de paiement`)
                    : undefined}
                >
                  <span className="dashboard-nav-icon" aria-hidden="true">{item.icon}</span>
                  {item.label}
                  {item.section === 'orders' && orderCounts !== null && (
                    <span className="dashboard-nav-badges" aria-hidden="true">
                      <span className="dashboard-nav-badge pending" title="Commandes en attente" aria-hidden="true">
                        {orderCounts.pending}
                      </span>
                      <span className="dashboard-nav-badge awaiting-payment" title="Commandes validées en attente de paiement" aria-hidden="true">
                        {orderCounts.awaitingPayment}
                      </span>
                    </span>
                  )}
                  {item.section === 'orders' && countError && (
                    <span className="dashboard-nav-badge error" title={countError} aria-hidden="true">!</span>
                  )}
                </a>
              ) : (
                <a className={className} href="#" key={item.label}>
                  <span aria-hidden="true">{item.icon}</span>
                  {item.label}
                </a>
              )
            })}
            {index === 0 && <span className="dashboard-nav-divider" />}
          </div>
        ))}
      </nav>

      <div className="dashboard-sidebar-user">
        <span className="user-avatar">{initials}</span>
        <span><strong>{displayName}</strong><small>Administrateur</small></span>
        <span className="user-chevron" aria-hidden="true">⌄</span>
      </div>

      <form className="dashboard-logout-form" method="post" action="/logout">
        <input type="hidden" name="_csrf_token" value={logoutToken} />
        <button type="submit" className="dashboard-logout-button">
          Déconnexion
        </button>
      </form>
    </aside>
  )
}

export default AdminSidebar
