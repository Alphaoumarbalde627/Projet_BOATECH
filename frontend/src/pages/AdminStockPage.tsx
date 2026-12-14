import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminSidebar from '../components/AdminSidebar'
import {
  getProducts,
  updateProductStock,
  type AdminProductPage,
  type Product,
} from '../services/catalogService'

function AdminStockPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loadedPage, setLoadedPage] = useState<{
    requestKey: string
    data: AdminProductPage
  } | null>(null)
  const [stockDrafts, setStockDrafts] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const requestKey = JSON.stringify({ search, page })
  const productPage = loadedPage?.requestKey === requestKey ? loadedPage.data : null
  const products = productPage?.items ?? []
  const root = document.getElementById('root')
  const logoutToken = root?.dataset.logoutCsrfToken ?? ''

  useEffect(() => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => {
      setLoading(true)
      setError('')
      getProducts({ search, categoryId: '', status: '' }, page, controller.signal)
        .then((response) => {
          setLoadedPage({ requestKey, data: response })
          if (response.page !== page) setPage(response.page)
        })
        .catch((requestError: unknown) => {
          if (!controller.signal.aborted) {
            setError(
              requestError instanceof Error
                ? requestError.message
                : 'Impossible de charger le stock.',
            )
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
  }, [page, requestKey, search])

  function getStockValue(product: Product): string {
    return stockDrafts[product.id] ?? String(product.stockQuantity)
  }

  function updateStockDraft(productId: number, value: string) {
    setStockDrafts((current) => ({ ...current, [productId]: value }))
  }

  async function saveStock(product: Product) {
    const value = getStockValue(product)
    const quantity = Number(value)
    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      setError('Saisissez une quantité entière positive ou nulle.')
      return
    }

    setSavingId(product.id)
    setError('')
    try {
      const updatedProduct = await updateProductStock(product.id, quantity)
      setLoadedPage((current) => current?.requestKey === requestKey
        ? {
            ...current,
            data: {
              ...current.data,
              items: current.data.items.map((item) =>
                item.id === updatedProduct.id ? updatedProduct : item,
              ),
            },
          }
        : current)
      setStockDrafts((current) => {
        const next = { ...current }
        delete next[product.id]
        return next
      })
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'La quantité n’a pas pu être mise à jour.',
      )
    } finally {
      setSavingId(null)
    }
  }

  function changePage(nextPage: number) {
    setLoading(true)
    setPage(nextPage)
  }

  return (
    <main className="admin-content dashboard-page">
      <AdminSidebar activeSection="stock" logoutToken={logoutToken} />
      <section className="dashboard-content">
        <header className="dashboard-header">
          <div className="dashboard-breadcrumb">
            <Link to="/admin/dashboard">Administration</Link><span>›</span>
            <Link to="/admin/products">Catalogue</Link><span>›</span><strong>Stock</strong>
          </div>
          <span className="catalog-header-label">BOA TECH · Inventaire</span>
        </header>

        <div className="dashboard-body catalog-body">
          <div className="dashboard-title-row">
            <div>
              <h1>Gestion du stock</h1>
              <p>Consultez et mettez à jour les quantités disponibles de vos produits.</p>
            </div>
            <Link className="catalog-secondary-button stock-products-link" to="/admin/products">
              Gérer les produits
            </Link>
          </div>

          <section className="catalog-panel" aria-label="Inventaire des produits">
            <div className="catalog-toolbar">
              <label className="catalog-search">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  placeholder="Rechercher un produit..."
                  value={search}
                  onChange={(event) => {
                    setLoading(true)
                    setSearch(event.currentTarget.value)
                    setPage(1)
                  }}
                />
              </label>
            </div>
            {error && <p className="catalog-alert" role="alert">{error}</p>}

            <div className="catalog-table-wrap">
              <table className="catalog-table stock-table">
                <thead>
                  <tr><th>Produit</th><th>Catégorie</th><th>Disponibilité</th><th>Quantité en stock</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td className="catalog-empty" colSpan={5}>Chargement du stock…</td></tr>
                  ) : products.length === 0 ? (
                    <tr><td className="catalog-empty" colSpan={5}>Aucun produit trouvé.</td></tr>
                  ) : products.map((product) => {
                    const stockValue = getStockValue(product)
                    const quantity = Number(stockValue)
                    const validQuantity = stockValue.trim() !== ''
                      && Number.isSafeInteger(quantity)
                      && quantity >= 0
                    const changed = validQuantity && quantity !== product.stockQuantity

                    return (
                      <tr key={product.id}>
                        <td>
                          <div className="catalog-product-cell">
                            {product.imageUrl
                              ? <img src={product.imageUrl} alt="" />
                              : <span className="catalog-image-placeholder" aria-hidden="true">⬡</span>}
                            <span><strong>{product.name}</strong><small>{product.published ? 'Publié' : 'Non publié'}</small></span>
                          </div>
                        </td>
                        <td>{product.category.name}</td>
                        <td>
                          <span className={`catalog-stock ${product.stockQuantity === 0 ? 'empty' : ''}`}>
                            {product.stockQuantity === 0 ? 'Rupture de stock' : 'En stock'}
                          </span>
                        </td>
                        <td>
                          <label className="stock-quantity-field">
                            <span className="visually-hidden">Quantité de {product.name}</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={stockValue}
                              onChange={(event) => updateStockDraft(product.id, event.currentTarget.value)}
                            />
                            <span>unité{quantity > 1 ? 's' : ''}</span>
                          </label>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="catalog-primary-button stock-save-button"
                            onClick={() => saveStock(product)}
                            disabled={!changed || !validQuantity || savingId !== null}
                          >
                            {savingId === product.id ? 'Enregistrement…' : 'Enregistrer'}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <footer className="catalog-table-footer">
              {productPage && productPage.total > 0
                ? `Affichage de ${(productPage.page - 1) * productPage.perPage + 1} à ${Math.min(productPage.page * productPage.perPage, productPage.total)} sur ${productPage.total} produit${productPage.total > 1 ? 's' : ''}`
                : `${productPage?.total ?? 0} produit${productPage?.total === 1 ? '' : 's'}`}
            </footer>
            {productPage && productPage.pages > 1 && (
              <nav className="admin-product-pagination storefront-pagination" aria-label="Pagination du stock">
                <button type="button" onClick={() => changePage(page - 1)} disabled={page <= 1 || loading}>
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
                    onClick={() => changePage(pageNumber)}
                    key={pageNumber}
                  >
                    {pageNumber}
                  </button>
                ))}
                <button type="button" onClick={() => changePage(page + 1)} disabled={page >= productPage.pages || loading}>
                  Suivant →
                </button>
              </nav>
            )}
          </section>
        </div>
      </section>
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

export default AdminStockPage
