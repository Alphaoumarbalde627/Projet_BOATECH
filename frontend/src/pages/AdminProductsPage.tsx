import { type ChangeEvent, type FormEvent, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import {
  deleteProduct,
  getCategories,
  getProducts,
  saveProduct,
  type AdminProductPage,
  type Category,
  type Product,
} from '../services/catalogService'

interface ProductDraft {
  name: string
  nameEn: string
  description: string
  descriptionEn: string
  price: string
  stockQuantity: string
  categoryId: string
  published: boolean
  image: File | null
  removeImage: boolean
}

const emptyDraft: ProductDraft = {
  name: '',
  nameEn: '',
  description: '',
  descriptionEn: '',
  price: '',
  stockQuantity: '0',
  categoryId: '',
  published: false,
  image: null,
  removeImage: false,
}

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat('fr-GN').format(price)} GNF`
}

function AdminProductsPage() {
  const location = useLocation()
  const [categories, setCategories] = useState<Category[]>([])
  const [filters, setFilters] = useState({ search: '', categoryId: '', status: '' })
  const [page, setPage] = useState(1)
  const [loadedPage, setLoadedPage] = useState<{ requestKey: string; data: AdminProductPage } | null>(null)
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [categoryError, setCategoryError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(() => Boolean(location.state?.openCreate))
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft)
  const [dialogError, setDialogError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const root = document.getElementById('root')
  const logoutToken = root?.dataset.logoutCsrfToken ?? ''
  const requestKey = JSON.stringify({ filters, page })
  const productPage = loadedPage?.requestKey === requestKey ? loadedPage.data : null
  const products = productPage?.items ?? []

  useEffect(() => {
    const controller = new AbortController()
    getCategories(controller.signal)
      .then(setCategories)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setCategoryError(error instanceof Error ? error.message : 'Impossible de charger les catégories.')
        }
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => {
      setLoading(true)
      setPageError('')
      getProducts(filters, page, controller.signal)
        .then((response) => {
          setLoadedPage({ requestKey, data: response })
          if (response.page !== page) setPage(response.page)
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setPageError(error instanceof Error ? error.message : 'Impossible de charger les produits.')
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false)
        })
    }, 200)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [filters, page, refreshKey, requestKey])

  function updateFilters(nextFilters: typeof filters) {
    setLoading(true)
    setFilters(nextFilters)
    setPage(1)
  }

  function goToPage(nextPage: number) {
    setLoading(true)
    setPage(nextPage)
  }

  function openCreateForm() {
    setEditingProduct(null)
    setDraft({ ...emptyDraft, categoryId: categories[0] ? String(categories[0].id) : '' })
    setDialogError('')
    setDialogOpen(true)
  }

  function openEditForm(product: Product) {
    setEditingProduct(product)
    setDraft({
      name: product.name,
      nameEn: product.nameEn ?? '',
      description: product.description ?? '',
      descriptionEn: product.descriptionEn ?? '',
      price: String(product.price),
      stockQuantity: String(product.stockQuantity),
      categoryId: String(product.category.id),
      published: product.published,
      image: null,
      removeImage: false,
    })
    setDialogError('')
    setDialogOpen(true)
  }

  function updateDraft<Key extends keyof ProductDraft>(key: Key, value: ProductDraft[Key]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setDialogError('')

    const payload = new FormData()
    payload.set('name', draft.name)
    payload.set('nameEn', draft.nameEn)
    payload.set('description', draft.description)
    payload.set('descriptionEn', draft.descriptionEn)
    payload.set('price', draft.price)
    payload.set('stockQuantity', draft.stockQuantity)
    payload.set('categoryId', draft.categoryId)
    payload.set('published', String(draft.published))
    payload.set('removeImage', String(draft.removeImage))
    if (draft.image) payload.set('image', draft.image)

    try {
      await saveProduct(editingProduct?.id ?? null, payload)
      setDialogOpen(false)
      setFilters((current) => current.status ? { ...current, status: '' } : current)
      setPage(1)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setDialogError(error instanceof Error ? error.message : 'Le produit n’a pas pu être enregistré.')
    } finally {
      setSaving(false)
    }
  }

  async function removeProduct(product: Product) {
    if (!window.confirm(`Supprimer le produit « ${product.name} » ?`)) return

    setDeletingId(product.id)
    setPageError('')
    try {
      await deleteProduct(product.id)
      setRefreshKey((key) => key + 1)
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Le produit n’a pas pu être supprimé.')
    } finally {
      setDeletingId(null)
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    updateDraft('image', event.currentTarget.files?.[0] ?? null)
    if (event.currentTarget.files?.[0]) updateDraft('removeImage', false)
  }

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="products" logoutToken={logoutToken} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span><strong>Produits</strong>
          </div>
          <span className="catalog-header-label">BOA TECH · Catalogue</span>
        </header>

        <div className="dashboard-body catalog-body">
          <div className="dashboard-title-row">
            <div>
              <h1>Produits</h1>
              <p>Gérez votre catalogue, les prix, le stock et la publication.</p>
            </div>
            <button type="button" className="catalog-primary-button" onClick={openCreateForm}>
              <span aria-hidden="true">＋</span> Ajouter un produit
            </button>
          </div>

          <section className="catalog-panel" aria-label="Liste des produits">
            <div className="catalog-toolbar">
              <label className="catalog-search">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  placeholder="Rechercher un produit..."
                  value={filters.search}
                  onChange={(event) => updateFilters({ ...filters, search: event.currentTarget.value })}
                />
              </label>
              <select
                aria-label="Filtrer par catégorie"
                value={filters.categoryId}
                onChange={(event) => updateFilters({ ...filters, categoryId: event.currentTarget.value })}
              >
                <option value="">Toutes les catégories</option>
                {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
              </select>
              <select
                aria-label="Filtrer par statut"
                value={filters.status}
                onChange={(event) => updateFilters({ ...filters, status: event.currentTarget.value })}
              >
                <option value="">Tous les statuts</option>
                <option value="published">Publié</option>
                <option value="unpublished">Non publié</option>
              </select>
            </div>

            {pageError && <p className="catalog-alert" role="alert">{pageError}</p>}
            {categoryError && <p className="catalog-alert" role="alert">{categoryError}</p>}

            <div className="catalog-table-wrap">
              <table className="catalog-table">
                <thead>
                  <tr><th>Produit</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Statut</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td className="catalog-empty" colSpan={6}>Chargement des produits…</td></tr>
                  ) : products.length === 0 ? (
                    <tr><td className="catalog-empty" colSpan={6}>Aucun produit ne correspond à votre recherche.</td></tr>
                  ) : products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="catalog-product-cell">
                          {product.imageUrl
                            ? <img src={product.imageUrl} alt="" />
                            : <span className="catalog-image-placeholder" aria-hidden="true">⬡</span>}
                          <span><strong>{product.name}</strong><small>{product.description || 'Aucune description'}</small></span>
                        </div>
                      </td>
                      <td>{product.category.name}</td>
                      <td className="catalog-price">{formatPrice(product.price)}</td>
                      <td>
                        <span className={product.stockQuantity === 0 ? 'catalog-stock empty' : 'catalog-stock'}>
                          {product.stockQuantity} unité{product.stockQuantity > 1 ? 's' : ''}
                        </span>
                      </td>
                      <td><span className={`catalog-status ${product.published ? 'published' : 'unpublished'}`}>
                        {product.published ? 'Publié' : 'Non publié'}
                      </span></td>
                      <td>
                        <div className="catalog-row-actions">
                          <button type="button" onClick={() => openEditForm(product)}>Modifier</button>
                          <button
                            type="button"
                            className="danger"
                            disabled={deletingId === product.id}
                            onClick={() => removeProduct(product)}
                          >
                            {deletingId === product.id ? 'Suppression…' : 'Supprimer'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="catalog-table-footer">
              {productPage && productPage.total > 0
                ? `Affichage de ${(productPage.page - 1) * productPage.perPage + 1} à ${Math.min(productPage.page * productPage.perPage, productPage.total)} sur ${productPage.total} produit${productPage.total > 1 ? 's' : ''}`
                : `${productPage?.total ?? 0} produit${productPage?.total === 1 ? '' : 's'}`}
            </footer>
            {productPage && productPage.pages > 1 && (
              <nav className="admin-product-pagination storefront-pagination" aria-label="Pagination des produits">
                <button type="button" onClick={() => goToPage(page - 1)} disabled={page <= 1 || loading}>
                  ← Précédent
                </button>
                {getPageNumbers(page, productPage.pages).map((pageNumber, index) => pageNumber === '…' ? (
                  <span className="pagination-ellipsis" key={`ellipsis-${index}`}>…</span>
                ) : (
                  <button
                    type="button"
                    className={pageNumber === page ? 'current' : ''}
                    aria-current={pageNumber === page ? 'page' : undefined}
                    aria-label={`Page ${pageNumber}`}
                    disabled={loading}
                    onClick={() => goToPage(pageNumber)}
                    key={pageNumber}
                  >
                    {pageNumber}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => goToPage(page + 1)}
                  disabled={page >= productPage.pages || loading}
                >
                  Suivant →
                </button>
              </nav>
            )}
          </section>
        </div>
      </section>

      {dialogOpen && (
        <div className="catalog-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) setDialogOpen(false)
        }}>
          <section className="catalog-modal" role="dialog" aria-modal="true" aria-labelledby="product-dialog-title">
            <div className="catalog-modal-heading">
              <div>
                <h2 id="product-dialog-title">{editingProduct ? 'Modifier le produit' : 'Ajouter un produit'}</h2>
                <p>Les champs marqués d’un astérisque sont obligatoires.</p>
              </div>
              <button type="button" aria-label="Fermer" onClick={() => setDialogOpen(false)}>×</button>
            </div>
            <form onSubmit={submitProduct}>
              {dialogError && <p className="catalog-alert" role="alert">{dialogError}</p>}
              <div className="catalog-form-grid">
                <label className="catalog-field full">
                  <span>Nom du produit *</span>
                  <input required maxLength={160} value={draft.name} onChange={(event) => updateDraft('name', event.currentTarget.value)} />
                </label>
                <label className="catalog-field full">
                  <span>Nom du produit (anglais)</span>
                  <input maxLength={160} value={draft.nameEn} onChange={(event) => updateDraft('nameEn', event.currentTarget.value)} />
                </label>
                <label className="catalog-field full">
                  <span>Description</span>
                  <textarea rows={4} value={draft.description} onChange={(event) => updateDraft('description', event.currentTarget.value)} />
                </label>
                <label className="catalog-field full">
                  <span>Description (anglais)</span>
                  <textarea rows={4} value={draft.descriptionEn} onChange={(event) => updateDraft('descriptionEn', event.currentTarget.value)} />
                </label>
                <label className="catalog-field">
                  <span>Prix (GNF) *</span>
                  <input required min="0" step="1" type="number" value={draft.price} onChange={(event) => updateDraft('price', event.currentTarget.value)} />
                </label>
                <label className="catalog-field">
                  <span>Quantité en stock *</span>
                  <input required min="0" step="1" type="number" value={draft.stockQuantity} onChange={(event) => updateDraft('stockQuantity', event.currentTarget.value)} />
                </label>
                <label className="catalog-field full">
                  <span>Catégorie *</span>
                  <select required value={draft.categoryId} onChange={(event) => updateDraft('categoryId', event.currentTarget.value)}>
                    <option value="">Choisir une catégorie</option>
                    {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
                  </select>
                  {categories.length === 0 && <small><Link to="/admin/categories">Créez d’abord une catégorie.</Link></small>}
                </label>
                <div className="catalog-field full">
                  <span>Image (JPG, PNG ou WEBP, 5 Mo maximum)</span>
                  {editingProduct?.imageUrl && !draft.removeImage && !draft.image && (
                    <div className="catalog-current-image">
                      <img src={editingProduct.imageUrl} alt="" />
                      <label><input type="checkbox" checked={draft.removeImage} onChange={(event) => updateDraft('removeImage', event.currentTarget.checked)} /> Retirer l’image actuelle</label>
                    </div>
                  )}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} />
                </div>
                <label className="catalog-publish-option full">
                  <input type="checkbox" checked={draft.published} onChange={(event) => updateDraft('published', event.currentTarget.checked)} />
                  Publier ce produit
                </label>
              </div>
              <div className="catalog-modal-actions">
                <button type="button" className="catalog-secondary-button" onClick={() => setDialogOpen(false)} disabled={saving}>Annuler</button>
                <button type="submit" className="catalog-primary-button" disabled={saving || categories.length === 0}>
                  {saving ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  )
}

function getPageNumbers(currentPage: number, pageCount: number): Array<number | '…'> {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }

  const start = Math.max(2, currentPage - 1)
  const end = Math.min(pageCount - 1, currentPage + 1)
  const pages: Array<number | '…'> = [1]
  if (start > 2) pages.push('…')
  for (let pageNumber = start; pageNumber <= end; pageNumber += 1) pages.push(pageNumber)
  if (end < pageCount - 1) pages.push('…')
  pages.push(pageCount)

  return pages
}

export default AdminProductsPage
