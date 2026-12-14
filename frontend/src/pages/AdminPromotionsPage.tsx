import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import {
  deletePromotion,
  getPromotionProducts,
  getPromotions,
  savePromotion,
  type Promotion,
  type PromotionDraft,
  type PromotionProduct,
  type PromotionStatus,
} from '../services/promotionService'

const formatPrice = (price: number) => `${new Intl.NumberFormat('fr-GN').format(price)} GNF`
const statusLabels: Record<PromotionStatus, string> = {
  draft: 'Brouillon',
  scheduled: 'Programmée',
  active: 'Active',
  expired: 'Terminée',
}

function localDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function createEmptyDraft(): PromotionDraft {
  const start = new Date()
  const end = new Date(start)
  end.setDate(end.getDate() + 7)

  return {
    title: '',
    description: '',
    titleEn: '',
    descriptionEn: '',
    discountPercent: 10,
    startDate: localDate(start),
    endDate: localDate(end),
    published: true,
    productIds: [],
  }
}

function AdminPromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([])
  const [products, setProducts] = useState<PromotionProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null)
  const [draft, setDraft] = useState<PromotionDraft>(createEmptyDraft)
  const [productSearch, setProductSearch] = useState('')
  const [dialogError, setDialogError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const root = document.getElementById('root')
  const logoutToken = root?.dataset.logoutCsrfToken ?? ''

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      getPromotions(controller.signal),
      getPromotionProducts(controller.signal),
    ])
      .then(([campaigns, eligibleProducts]) => {
        setPromotions(campaigns)
        setProducts(eligibleProducts)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setPageError(error instanceof Error ? error.message : 'Impossible de charger les promotions.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [refreshKey])

  const visibleProducts = useMemo(() => {
    const normalizedSearch = productSearch.trim().toLocaleLowerCase('fr')
    return products.filter((product) => product.name.toLocaleLowerCase('fr').includes(normalizedSearch))
  }, [productSearch, products])

  function openCreateForm() {
    setEditingPromotion(null)
    setDraft(createEmptyDraft())
    setProductSearch('')
    setDialogError('')
    setDialogOpen(true)
  }

  function openEditForm(promotion: Promotion) {
    setEditingPromotion(promotion)
    setDraft({
      title: promotion.title,
      description: promotion.description,
      titleEn: promotion.titleEn ?? '',
      descriptionEn: promotion.descriptionEn ?? '',
      discountPercent: promotion.discountPercent,
      startDate: promotion.startDate,
      endDate: promotion.endDate,
      published: promotion.published,
      productIds: promotion.products.map((product) => product.id),
    })
    setProductSearch('')
    setDialogError('')
    setDialogOpen(true)
  }

  function updateDraft<Key extends keyof PromotionDraft>(key: Key, value: PromotionDraft[Key]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function toggleProduct(productId: number) {
    setDraft((current) => ({
      ...current,
      productIds: current.productIds.includes(productId)
        ? current.productIds.filter((id) => id !== productId)
        : [...current.productIds, productId],
    }))
  }

  async function submitPromotion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (draft.productIds.length === 0) {
      setDialogError('Sélectionnez au moins un produit à inclure dans la promotion.')
      return
    }

    setSaving(true)
    setDialogError('')
    try {
      await savePromotion(editingPromotion?.id ?? null, draft)
      setDialogOpen(false)
      setLoading(true)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setDialogError(error instanceof Error ? error.message : 'La promotion n’a pas pu être enregistrée.')
    } finally {
      setSaving(false)
    }
  }

  async function removePromotion(promotion: Promotion) {
    if (!window.confirm(`Supprimer la promotion « ${promotion.title} » ?`)) return

    setPageError('')
    setDeletingId(promotion.id)
    try {
      await deletePromotion(promotion.id)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'La promotion n’a pas pu être supprimée.')
    } finally {
      setDeletingId(null)
    }
  }

  const activeCount = promotions.filter((promotion) => promotion.status === 'active').length
  const scheduledCount = promotions.filter((promotion) => promotion.status === 'scheduled').length
  const productCount = products.length

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="promotions" logoutToken={logoutToken} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span>
            <strong>Promotions</strong>
          </div>
          <span className="catalog-header-label">BOA TECH · Marketing</span>
        </header>

        <div className="dashboard-body catalog-body promotions-body">
          <div className="dashboard-title-row">
            <div>
              <span className="registrations-eyebrow">OFFRES COMMERCIALES</span>
              <h1>Promotions</h1>
              <p>Créez des campagnes datées et appliquez des remises aux produits de votre boutique.</p>
            </div>
            <button type="button" className="catalog-primary-button" onClick={openCreateForm} disabled={productCount === 0}>
              <span aria-hidden="true">＋</span> Créer une promotion
            </button>
          </div>

          {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}

          <section className="promotion-overview" aria-label="Résumé des promotions">
            <article className="promotion-metric">
              <span className="promotion-metric-icon active" aria-hidden="true">％</span>
              <div><small>Campagnes actives</small><strong>{activeCount}</strong></div>
            </article>
            <article className="promotion-metric">
              <span className="promotion-metric-icon scheduled" aria-hidden="true">◷</span>
              <div><small>Campagnes programmées</small><strong>{scheduledCount}</strong></div>
            </article>
            <article className="promotion-metric">
              <span className="promotion-metric-icon products" aria-hidden="true">▦</span>
              <div><small>Produits éligibles</small><strong>{productCount}</strong></div>
            </article>
          </section>

          <section className="catalog-panel" aria-label="Liste des promotions">
            <div className="promotions-panel-heading">
              <div>
                <h2>Vos campagnes</h2>
                <p>Les campagnes actives sont visibles dans la boutique et sur l’accueil.</p>
              </div>
              <span className="promotions-total">{promotions.length} campagne{promotions.length === 1 ? '' : 's'}</span>
            </div>
            <div className="catalog-table-wrap">
              <table className="catalog-table promotions-table">
                <thead>
                  <tr><th>Campagne</th><th>Remise</th><th>Période</th><th>Produits</th><th>Statut</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td className="catalog-empty" colSpan={6}>Chargement des promotions…</td></tr>
                  ) : promotions.length === 0 ? (
                    <tr><td className="catalog-empty" colSpan={6}>
                      Aucune promotion pour le moment. Créez une campagne pour afficher une offre dans la boutique.
                    </td></tr>
                  ) : promotions.map((promotion) => (
                    <tr key={promotion.id}>
                      <td className="promotion-campaign-cell">
                        <strong>{promotion.title}</strong>
                        <small>{promotion.description}</small>
                      </td>
                      <td><span className="promotion-discount">{promotion.discountPercent} %</span></td>
                      <td className="promotion-period">
                        <span>{promotion.startDate}</span><small>au</small><span>{promotion.endDate}</span>
                      </td>
                      <td>
                        <span className="promotion-product-count">{promotion.products.length} produit{promotion.products.length === 1 ? '' : 's'}</span>
                      </td>
                      <td><span className={`promotion-status ${promotion.status}`}>{statusLabels[promotion.status]}</span></td>
                      <td>
                        <div className="catalog-row-actions">
                          <button type="button" onClick={() => openEditForm(promotion)}>Modifier</button>
                          <button type="button" className="danger" onClick={() => removePromotion(promotion)} disabled={deletingId === promotion.id}>
                            {deletingId === promotion.id ? 'Suppression…' : 'Supprimer'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="catalog-table-footer">
              {products.length === 0
                ? 'Publiez des produits avant de créer une promotion.'
                : `${promotions.length} campagne${promotions.length === 1 ? '' : 's'} · ${products.length} produit${products.length === 1 ? '' : 's'} éligible${products.length === 1 ? '' : 's'}`}
            </footer>
          </section>
        </div>
      </section>

      {dialogOpen && (
        <div className="catalog-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) setDialogOpen(false)
        }}>
          <section className="catalog-modal promotion-modal" role="dialog" aria-modal="true" aria-labelledby="promotion-dialog-title">
            <div className="catalog-modal-heading">
              <div>
                <h2 id="promotion-dialog-title">{editingPromotion ? 'Modifier la promotion' : 'Créer une promotion'}</h2>
                <p>Définissez l’offre, sa période et les produits concernés.</p>
              </div>
              <button type="button" aria-label="Fermer" onClick={() => setDialogOpen(false)} disabled={saving}>×</button>
            </div>
            <form onSubmit={submitPromotion}>
              {dialogError && <p className="catalog-alert" role="alert">{dialogError}</p>}
              <label className="catalog-field">
                <span>Nom de la campagne *</span>
                <input required maxLength={120} value={draft.title} onChange={(event) => updateDraft('title', event.currentTarget.value)} placeholder="Ex. Offre de rentrée" />
              </label>
              <label className="catalog-field">
                <span>Message affiché aux clients *</span>
                <textarea required rows={3} maxLength={2000} value={draft.description} onChange={(event) => updateDraft('description', event.currentTarget.value)} placeholder="Présentez brièvement l’offre." />
              </label>
              <label className="catalog-field">
                <span>Titre anglais (facultatif)</span>
                <input maxLength={120} value={draft.titleEn} onChange={(event) => updateDraft('titleEn', event.currentTarget.value)} placeholder="e.g. Summer offer" />
              </label>
              <label className="catalog-field">
                <span>Message anglais (facultatif)</span>
                <textarea rows={3} maxLength={2000} value={draft.descriptionEn} onChange={(event) => updateDraft('descriptionEn', event.currentTarget.value)} placeholder="Briefly describe the offer." />
              </label>
              <p className="promotion-form-note">Si les champs anglais sont laissés vides, le titre et le message français seront affichés lorsque la langue anglaise est sélectionnée.</p>
              <div className="catalog-form-grid promotions-form-grid">
                <label className="catalog-field">
                  <span>Remise en pourcentage *</span>
                  <div className="promotion-percent-input">
                    <input type="number" min="1" max="99" required value={draft.discountPercent} onChange={(event) => updateDraft('discountPercent', Number(event.currentTarget.value))} />
                    <span>%</span>
                  </div>
                </label>
                <label className="catalog-field">
                  <span>Début de l’offre *</span>
                  <input type="date" required value={draft.startDate} onChange={(event) => updateDraft('startDate', event.currentTarget.value)} />
                </label>
                <label className="catalog-field">
                  <span>Fin de l’offre *</span>
                  <input type="date" min={draft.startDate} required value={draft.endDate} onChange={(event) => updateDraft('endDate', event.currentTarget.value)} />
                </label>
              </div>
              <fieldset className="promotion-product-picker">
                <legend>Produits concernés *</legend>
                <label className="catalog-search promotion-product-search">
                  <span aria-hidden="true">⌕</span>
                  <input type="search" placeholder="Rechercher un produit…" value={productSearch} onChange={(event) => setProductSearch(event.currentTarget.value)} />
                </label>
                <div className="promotion-product-list">
                  {visibleProducts.length === 0 ? (
                    <p className="promotion-no-products">Aucun produit ne correspond à la recherche.</p>
                  ) : visibleProducts.map((product) => (
                    <label className="promotion-product-option" key={product.id}>
                      <input type="checkbox" checked={draft.productIds.includes(product.id)} onChange={() => toggleProduct(product.id)} />
                      <span><strong>{product.name}</strong><small>{formatPrice(product.price)}</small></span>
                    </label>
                  ))}
                </div>
                <small className="promotion-selection-count">{draft.productIds.length} produit{draft.productIds.length === 1 ? '' : 's'} sélectionné{draft.productIds.length === 1 ? '' : 's'}</small>
              </fieldset>
              <label className="catalog-publish-option">
                <input type="checkbox" checked={draft.published} onChange={(event) => updateDraft('published', event.currentTarget.checked)} />
                Publier cette campagne à ses dates de validité
              </label>
              <p className="promotion-form-note">Le prix remisé est calculé automatiquement. Un même produit ne peut pas avoir deux promotions publiées sur une période qui se chevauche.</p>
              <div className="catalog-modal-actions">
                <button type="button" className="catalog-secondary-button" onClick={() => setDialogOpen(false)} disabled={saving}>Annuler</button>
                <button type="submit" className="catalog-primary-button" disabled={saving}>
                  {saving ? 'Enregistrement…' : 'Enregistrer la campagne'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

export default AdminPromotionsPage
