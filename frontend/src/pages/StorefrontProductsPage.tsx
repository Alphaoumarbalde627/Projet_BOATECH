import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import StorefrontHeader from '../components/StorefrontHeader'
import LoadError from '../components/LoadError'
import SectionHeading from '../components/SectionHeading'
import { getStorefrontProducts, type ProductPage, type StorefrontProduct } from '../services/storefrontProductService'
import { localizeText, useLanguage } from '../contexts/LanguageContext'

const formatPrice = (price: number, locale: string) => `${new Intl.NumberFormat(locale).format(price)} GNF`

function StorefrontProductsPage() {
  const { t, locale, language } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const pageFromUrl = Number(searchParams.get('page') ?? '1')
  const currentPage = Number.isInteger(pageFromUrl) && pageFromUrl > 0 ? pageFromUrl : 1
  const [loadState, setLoadState] = useState<{
    requestedPage: number
    result: ProductPage | null
    error: string | null
  } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getStorefrontProducts(currentPage, controller.signal)
      .then((response) => {
        setLoadState({ requestedPage: currentPage, result: response, error: null })
        if (response.page !== currentPage) {
          setSearchParams({ page: String(response.page) }, { replace: true })
        }
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof Error && requestError.name === 'AbortError') return
        setLoadState({
          requestedPage: currentPage,
          result: null,
          error: requestError instanceof Error ? requestError.message : 'Impossible de charger les produits.',
        })
      })

    return () => controller.abort()
  }, [currentPage, setSearchParams])

  const currentState = loadState?.requestedPage === currentPage ? loadState : null
  const result = currentState?.result ?? null
  const error = currentState?.error ?? null
  function goToPage(page: number) {
    setSearchParams(page === 1 ? {} : { page: String(page) })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const products = result?.items ?? []
  const pageCount = result?.pages ?? 1

  return (
    <>
      <StorefrontHeader activePage="shop" />
      <main className="storefront-main">
        <section className="storefront-title">
          <SectionHeading eyebrow={t('Notre catalogue')} title={t('Tous nos produits')} />
          {result && <p>{t(result.total === 1 ? '{count} produit disponible' : '{count} produits disponibles', { count: result.total })}</p>}
        </section>

        <section className="section products-section storefront-products-section">
          {error && <LoadError message={error} />}
          {!result && !error && <p className="loading-message">{t('Chargement des produits…')}</p>}
          {result && (
            <>
              {products.length > 0 ? (
                <ProductGrid products={products} locale={locale} language={language} t={t} />
              ) : (
                <p className="loading-message">{t('Aucun produit publié pour le moment.')}</p>
              )}
              {result.total > result.perPage && (
                <nav className="storefront-pagination" aria-label={t('Pagination des produits')}>
                  <button type="button" onClick={() => goToPage(currentPage - 1)} disabled={currentPage <= 1}>
                    ← {t('Précédent')}
                  </button>
                  {getPageNumbers(currentPage, pageCount).map((page, index) => page === '…' ? (
                    <span className="pagination-ellipsis" key={`ellipsis-${index}`}>…</span>
                  ) : (
                    <button
                      type="button"
                      className={page === currentPage ? 'current' : ''}
                      aria-current={page === currentPage ? 'page' : undefined}
                      aria-label={t('Page {page}', { page })}
                      onClick={() => goToPage(page)}
                      key={page}
                    >
                      {page}
                    </button>
                  ))}
                  <button type="button" onClick={() => goToPage(currentPage + 1)} disabled={currentPage >= pageCount}>
                    {t('Suivant')} →
                  </button>
                </nav>
              )}
              <p className="pagination-summary">{t('Page {page} sur {pages}', { page: result.page, pages: result.pages })}</p>
            </>
          )}
        </section>
      </main>
    </>
  )
}

function ProductGrid({
  products,
  locale,
  language,
  t,
}: {
  products: StorefrontProduct[]
  locale: string
  language: 'fr' | 'en'
  t: (message: string, values?: Record<string, string | number>) => string
}) {
  return (
    <div className="product-grid">
      {products.map((product) => {
        const productName = localizeText(product.name, product.nameEn, language)
        const categoryName = localizeText(product.category, product.categoryEn, language)

        return (
        <article className="product-card" key={product.id}>
          <div className="storefront-product-image">
            <Link
              className="product-image"
              to={`/produits/${product.id}`}
              style={product.image ? { backgroundImage: `url("${product.image}")` } : undefined}
              aria-label={t('Voir les détails de {product}', { product: productName })}
            >
              {product.discountPercent && (
                <span className="product-badge">-{product.discountPercent} %</span>
              )}
            </Link>
            <Link className="storefront-product-overlay-link" to={`/produits/${product.id}`}>
              {t('Voir le produit')}
            </Link>
          </div>
          <div className="product-info">
            <span className="product-category">{categoryName}</span>
            <h3><Link to={`/produits/${product.id}`}>{productName}</Link></h3>
            <div className="product-prices">
              <strong>{formatPrice(product.price, locale)}</strong>
              {product.oldPrice && <del>{formatPrice(product.oldPrice, locale)}</del>}
            </div>
          </div>
        </article>
        )
      })}
    </div>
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
  for (let page = start; page <= end; page += 1) pages.push(page)
  if (end < pageCount - 1) pages.push('…')
  pages.push(pageCount)

  return pages
}

export default StorefrontProductsPage
