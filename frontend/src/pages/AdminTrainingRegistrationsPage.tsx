import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import {
  getTrainingRegistrations,
  updateTrainingRegistrationStatus,
  type TrainingRegistration,
  type TrainingRegistrationStatus,
} from '../services/trainingRegistrationService'

const statusLabels: Record<TrainingRegistrationStatus, string> = {
  pending: 'À traiter',
  confirmed: 'Confirmée',
  cancelled: 'Annulée',
}

type RegistrationFilter = 'all' | TrainingRegistrationStatus

function isRegistrationStatus(value: string): value is TrainingRegistrationStatus {
  return Object.hasOwn(statusLabels, value)
}

function getInitials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toLocaleUpperCase()
}

const formatDate = (date: string) => new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'short',
  timeStyle: 'short',
}).format(new Date(date))

function AdminTrainingRegistrationsPage() {
  const [registrations, setRegistrations] = useState<TrainingRegistration[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<RegistrationFilter>('all')
  const root = document.getElementById('root')
  const logoutToken = root?.dataset.logoutCsrfToken ?? ''

  useEffect(() => {
    const controller = new AbortController()
    getTrainingRegistrations(controller.signal)
      .then(({ items }) => setRegistrations(items))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setPageError(error instanceof Error ? error.message : 'Impossible de charger les inscriptions.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [refreshKey])

  async function changeStatus(registration: TrainingRegistration, status: TrainingRegistrationStatus) {
    setUpdatingId(registration.id)
    setPageError('')
    try {
      const updated = await updateTrainingRegistrationStatus(registration.id, status)
      setRegistrations((current) => current.map((item) => item.id === updated.id ? updated : item))
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Le statut de l’inscription n’a pas pu être modifié.')
      setLoading(true)
      setRefreshKey((key) => key + 1)
    } finally {
      setUpdatingId(null)
    }
  }

  const counts = {
    all: registrations.length,
    pending: registrations.filter((item) => item.status === 'pending').length,
    confirmed: registrations.filter((item) => item.status === 'confirmed').length,
    cancelled: registrations.filter((item) => item.status === 'cancelled').length,
  }
  const normalizedQuery = query.trim().toLocaleLowerCase('fr-FR')
  const visibleRegistrations = registrations.filter((registration) => {
    const matchesStatus = 'all' === statusFilter || registration.status === statusFilter
    const searchable = `${registration.name} ${registration.email} ${registration.phone} ${registration.training}`.toLocaleLowerCase('fr-FR')

    return matchesStatus && (!normalizedQuery || searchable.includes(normalizedQuery))
  })

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="trainingRegistrations" logoutToken={logoutToken} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span>
            <strong>Inscriptions</strong>
          </div>
          <span className="catalog-header-label">BOA TECH · Formations</span>
        </header>

        <div className="dashboard-body catalog-body">
          <div className="dashboard-title-row registrations-title-row">
            <div>
              <span className="registrations-eyebrow">ESPACE FORMATION</span>
              <h1>Inscriptions aux formations</h1>
              <p>Suivez les demandes reçues et accompagnez chaque candidat.</p>
            </div>
            <Link className="catalog-primary-button registrations-manage-link" to="/admin/trainings">
              Gérer les formations <span aria-hidden="true">→</span>
            </Link>
          </div>

          {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}

          <section className="registration-overview" aria-label="Résumé des inscriptions">
            {([
              ['all', 'Total des demandes', counts.all, '▤'],
              ['pending', 'À traiter', counts.pending, '◷'],
              ['confirmed', 'Confirmées', counts.confirmed, '✓'],
              ['cancelled', 'Annulées', counts.cancelled, '×'],
            ] as const).map(([filter, label, count, icon]) => (
              <button
                type="button"
                className={`registration-metric ${filter}${statusFilter === filter ? ' active' : ''}`}
                aria-pressed={statusFilter === filter}
                onClick={() => setStatusFilter(filter)}
                key={filter}
              >
                <span className="registration-metric-icon" aria-hidden="true">{icon}</span>
                <span className="registration-metric-copy">
                  <small>{label}</small>
                  <strong>{loading ? '—' : count}</strong>
                </span>
              </button>
            ))}
          </section>

          <section className="catalog-panel registrations-panel" aria-label="Liste des inscriptions">
            <div className="registrations-panel-heading">
              <div>
                <h2>Demandes reçues</h2>
                <p>Consultez les coordonnées des candidats et mettez à jour leur suivi.</p>
              </div>
              <span className="registrations-total">{registrations.length} au total</span>
            </div>
            <div className="registration-toolbar">
              <label className="registration-search">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  aria-label="Rechercher une inscription"
                  placeholder="Rechercher un nom, une formation…"
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                />
              </label>
              <label className="registration-filter">
                <span>Statut</span>
                <select value={statusFilter} onChange={(event) => {
                  const filter = event.currentTarget.value
                  setStatusFilter('all' === filter || isRegistrationStatus(filter) ? filter : 'all')
                }}>
                  <option value="all">Tous les statuts</option>
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <option value={value} key={value}>{label}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="catalog-table-wrap registrations-table-wrap">
              <table className="catalog-table registrations-table">
                <thead><tr><th>Participant</th><th>Formation</th><th>Coordonnées</th><th>Date de demande</th><th>Suivi</th></tr></thead>
                <tbody>
                  {loading ? (
                    <tr><td className="catalog-empty" colSpan={5}>Chargement des inscriptions…</td></tr>
                  ) : visibleRegistrations.length === 0 ? (
                    <tr>
                      <td className="catalog-empty" colSpan={5}>
                        <div className="registrations-empty-state">
                          <span aria-hidden="true">▤</span>
                          <strong>{registrations.length === 0 ? 'Aucune inscription reçue' : 'Aucun résultat trouvé'}</strong>
                          <p>{registrations.length === 0
                            ? 'Les nouvelles demandes apparaîtront ici automatiquement.'
                            : 'Essayez un autre terme ou modifiez le filtre de statut.'}</p>
                        </div>
                      </td>
                    </tr>
                  ) : visibleRegistrations.map((registration) => (
                    <tr key={registration.id}>
                      <td>
                        <div className="registration-person">
                          <span className="registration-avatar" aria-hidden="true">{getInitials(registration.name)}</span>
                          <span>
                            <strong>{registration.name}</strong>
                            <small>Demande #{registration.id}</small>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="registration-course">
                          <span aria-hidden="true">▦</span>
                          {registration.training}
                        </span>
                      </td>
                      <td>
                        <div className="registration-contact">
                          <a href={`mailto:${registration.email}`}><span aria-hidden="true">@</span>{registration.email}</a>
                          <a href={`tel:${registration.phone}`}><span aria-hidden="true">☎</span>{registration.phone}</a>
                        </div>
                      </td>
                      <td>
                        <time className="registration-date" dateTime={registration.createdAt}>
                          {formatDate(registration.createdAt)}
                        </time>
                      </td>
                      <td>
                        <label className={`registration-status ${registration.status}`}>
                          <span className="registration-status-dot" aria-hidden="true" />
                          <select
                            aria-label={`Statut de l’inscription de ${registration.name}`}
                            value={registration.status}
                            disabled={updatingId === registration.id}
                            onChange={(event) => {
                              const status = event.currentTarget.value
                              if (isRegistrationStatus(status)) void changeStatus(registration, status)
                            }}
                          >
                            {Object.entries(statusLabels).map(([value, label]) => (
                              <option value={value} key={value}>{label}</option>
                            ))}
                          </select>
                          {updatingId === registration.id && <span className="registration-saving" aria-label="Enregistrement…" />}
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="registrations-table-footer">
              <span>{loading ? 'Chargement…' : `Affichage de ${visibleRegistrations.length} sur ${registrations.length} inscription${registrations.length > 1 ? 's' : ''}`}</span>
              <Link to="/admin/trainings">Consulter les formations <span aria-hidden="true">→</span></Link>
            </footer>
          </section>
        </div>
      </section>
    </main>
  )
}

export default AdminTrainingRegistrationsPage
