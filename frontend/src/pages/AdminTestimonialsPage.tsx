import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import {
  deleteTestimonial,
  getAdminTestimonials,
  updateTestimonialApproval,
  updateTestimonialTranslation,
  type Testimonial,
} from '../services/testimonialService'

type TestimonialFilter = 'all' | 'pending' | 'approved'

const formatDate = (date: string) => new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'medium',
  timeStyle: 'short',
}).format(new Date(date))

function AdminTestimonialsPage() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [editingTestimonial, setEditingTestimonial] = useState<Testimonial | null>(null)
  const [quoteEn, setQuoteEn] = useState('')
  const [roleEn, setRoleEn] = useState('')
  const [savingTranslation, setSavingTranslation] = useState(false)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<TestimonialFilter>('all')
  const logoutToken = document.getElementById('root')?.dataset.logoutCsrfToken ?? ''

  useEffect(() => {
    const controller = new AbortController()
    getAdminTestimonials(controller.signal)
      .then(setTestimonials)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setPageError(error instanceof Error ? error.message : 'Impossible de charger les témoignages.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [refreshKey])

  async function changeApproval(testimonial: Testimonial, approved: boolean) {
    setUpdatingId(testimonial.id)
    setPageError('')
    try {
      const updated = await updateTestimonialApproval(testimonial.id, approved)
      setTestimonials((current) => current.map((item) => item.id === updated.id ? updated : item))
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Le statut du témoignage n’a pas pu être modifié.')
      setLoading(true)
      setRefreshKey((key) => key + 1)
    } finally {
      setUpdatingId(null)
    }
  }

  async function removeTestimonial(testimonial: Testimonial) {
    if (!window.confirm(`Supprimer définitivement le témoignage de ${testimonial.authorName} ?`)) return

    setDeletingId(testimonial.id)
    setPageError('')
    try {
      await deleteTestimonial(testimonial.id)
      setTestimonials((current) => current.filter((item) => item.id !== testimonial.id))
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Le témoignage n’a pas pu être supprimé.')
    } finally {
      setDeletingId(null)
    }
  }

  function openTranslationForm(testimonial: Testimonial) {
    setEditingTestimonial(testimonial)
    setQuoteEn(testimonial.quoteEn ?? '')
    setRoleEn(testimonial.roleEn ?? '')
    setPageError('')
  }

  async function saveTranslation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingTestimonial) return

    setSavingTranslation(true)
    setPageError('')
    try {
      const updated = await updateTestimonialTranslation(editingTestimonial.id, { quoteEn, roleEn })
      setTestimonials((current) => current.map((item) => item.id === updated.id ? updated : item))
      setEditingTestimonial(null)
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'La traduction n’a pas pu être enregistrée.')
    } finally {
      setSavingTranslation(false)
    }
  }

  const counts = useMemo(() => ({
    all: testimonials.length,
    pending: testimonials.filter((item) => !item.approved).length,
    approved: testimonials.filter((item) => item.approved).length,
  }), [testimonials])
  const normalizedQuery = query.trim().toLocaleLowerCase('fr-FR')
  const visibleTestimonials = testimonials.filter((testimonial) => {
    const matchesStatus = statusFilter === 'all'
      || (statusFilter === 'approved' ? testimonial.approved : !testimonial.approved)
    const searchable = `${testimonial.authorName} ${testimonial.role ?? ''} ${testimonial.roleEn ?? ''} ${testimonial.quote} ${testimonial.quoteEn ?? ''}`.toLocaleLowerCase('fr-FR')

    return matchesStatus && (!normalizedQuery || searchable.includes(normalizedQuery))
  })

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="testimonials" logoutToken={logoutToken} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span>
            <strong>Témoignages</strong>
          </div>
          <span className="catalog-header-label">BOA TECH · Relation client</span>
        </header>

        <div className="dashboard-body catalog-body">
          <div className="dashboard-title-row testimonials-admin-title-row">
            <div>
              <span className="registrations-eyebrow">ESPACE CLIENT</span>
              <h1>Témoignages clients</h1>
              <p>Consultez les retours reçus et choisissez lesquels afficher sur le site.</p>
            </div>
          </div>

          {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}

          <section className="testimonial-admin-overview" aria-label="Résumé des témoignages">
            {([
              ['all', 'Tous les témoignages', counts.all, '❝'],
              ['pending', 'En attente', counts.pending, '◷'],
              ['approved', 'Publiés', counts.approved, '✓'],
            ] as const).map(([filter, label, count, icon]) => (
              <button
                type="button"
                className={`testimonial-admin-metric ${filter}${statusFilter === filter ? ' active' : ''}`}
                aria-pressed={statusFilter === filter}
                onClick={() => setStatusFilter(filter)}
                key={filter}
              >
                <span className="testimonial-admin-metric-icon" aria-hidden="true">{icon}</span>
                <span>
                  <small>{label}</small>
                  <strong>{loading ? '—' : count}</strong>
                </span>
              </button>
            ))}
          </section>

          <section className="catalog-panel testimonials-admin-panel" aria-label="Liste des témoignages">
            <div className="registrations-panel-heading">
              <div>
                <h2>Témoignages reçus</h2>
                <p>Le témoignage original reste intact ; vous pouvez ajouter sa traduction anglaise.</p>
              </div>
              <span className="registrations-total">{testimonials.length} au total</span>
            </div>

            <div className="registration-toolbar">
              <label className="registration-search">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  aria-label="Rechercher un témoignage"
                  placeholder="Rechercher un nom ou un texte…"
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                />
              </label>
              <label className="registration-filter">
                <span>Affichage</span>
                <select value={statusFilter} onChange={(event) => {
                  const filter = event.currentTarget.value
                  if (filter === 'all' || filter === 'pending' || filter === 'approved') setStatusFilter(filter)
                }}>
                  <option value="all">Tous</option>
                  <option value="pending">En attente</option>
                  <option value="approved">Publiés</option>
                </select>
              </label>
            </div>

            <div className="testimonial-admin-list">
              {loading ? (
                <p className="catalog-empty">Chargement des témoignages…</p>
              ) : visibleTestimonials.length === 0 ? (
                <div className="testimonial-admin-empty">
                  <span aria-hidden="true">❝</span>
                  <strong>{testimonials.length === 0 ? 'Aucun témoignage reçu' : 'Aucun résultat trouvé'}</strong>
                  <p>{testimonials.length === 0
                    ? 'Les nouveaux témoignages soumis par les clients apparaîtront ici.'
                    : 'Essayez un autre terme ou modifiez le filtre.'}</p>
                </div>
              ) : visibleTestimonials.map((testimonial) => (
                <article className="testimonial-admin-card" key={testimonial.id}>
                  <div className="testimonial-admin-card-content">
                    <div className="testimonial-admin-card-heading">
                      <div>
                        <strong>{testimonial.authorName}</strong>
                        {testimonial.role && <span>{testimonial.role}</span>}
                      </div>
                      <time dateTime={testimonial.createdAt}>{formatDate(testimonial.createdAt)}</time>
                    </div>
                    <blockquote>{testimonial.quote}</blockquote>
                    {testimonial.quoteEn && (
                      <blockquote lang="en"><small>Traduction anglaise</small><br />{testimonial.quoteEn}</blockquote>
                    )}
                    <span className={`testimonial-admin-status ${testimonial.approved ? 'approved' : 'pending'}`}>
                      <span aria-hidden="true" />
                      {testimonial.approved ? 'Publié' : 'En attente'}
                    </span>
                  </div>
                  <div className="testimonial-admin-actions">
                    <button
                      className="testimonial-admin-action"
                      type="button"
                      disabled={savingTranslation || deletingId === testimonial.id}
                      onClick={() => openTranslationForm(testimonial)}
                    >
                      {testimonial.quoteEn ? 'Modifier la traduction' : 'Ajouter une traduction'}
                    </button>
                    <button
                      className={`testimonial-admin-action ${testimonial.approved ? 'unpublish' : 'approve'}`}
                      type="button"
                      disabled={updatingId === testimonial.id || deletingId === testimonial.id}
                      onClick={() => void changeApproval(testimonial, !testimonial.approved)}
                    >
                      {updatingId === testimonial.id
                        ? 'Mise à jour…'
                        : testimonial.approved ? 'Retirer du site' : 'Valider et publier'}
                    </button>
                    <button
                      className="testimonial-admin-action delete"
                      type="button"
                      disabled={deletingId === testimonial.id || updatingId === testimonial.id}
                      onClick={() => void removeTestimonial(testimonial)}
                    >
                      {deletingId === testimonial.id ? 'Suppression…' : 'Supprimer'}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <footer className="registrations-table-footer">
              <span>{loading ? 'Chargement…' : `Affichage de ${visibleTestimonials.length} sur ${testimonials.length} témoignage${testimonials.length > 1 ? 's' : ''}`}</span>
            </footer>
          </section>
        </div>
      </section>
      {editingTestimonial && (
        <div className="catalog-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !savingTranslation) setEditingTestimonial(null)
        }}>
          <section className="catalog-modal" role="dialog" aria-modal="true" aria-labelledby="testimonial-translation-title">
            <div className="catalog-modal-heading">
              <div>
                <h2 id="testimonial-translation-title">Traduire le témoignage</h2>
                <p>Le nom de l’auteur et le texte original ne seront pas modifiés.</p>
              </div>
              <button type="button" aria-label="Fermer" onClick={() => setEditingTestimonial(null)} disabled={savingTranslation}>×</button>
            </div>
            <form onSubmit={saveTranslation}>
              {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}
              <label className="catalog-field">
                <span>Fonction ou activité (anglais)</span>
                <input maxLength={120} value={roleEn} onChange={(event) => setRoleEn(event.currentTarget.value)} />
              </label>
              <label className="catalog-field">
                <span>Témoignage (anglais)</span>
                <textarea rows={6} maxLength={1500} value={quoteEn} onChange={(event) => setQuoteEn(event.currentTarget.value)} />
              </label>
              <div className="catalog-modal-actions">
                <button type="button" className="catalog-secondary-button" onClick={() => setEditingTestimonial(null)} disabled={savingTranslation}>Annuler</button>
                <button type="submit" className="catalog-primary-button" disabled={savingTranslation}>
                  {savingTranslation ? 'Enregistrement…' : 'Enregistrer la traduction'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

export default AdminTestimonialsPage
