import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import StorefrontHeader from '../components/StorefrontHeader'
import LoadError from '../components/LoadError'
import { getStorefrontProduct, type StorefrontProduct } from '../services/storefrontProductService'
import { useCart } from '../contexts/useCart'
import { localizeText, useLanguage } from '../contexts/LanguageContext'

const formatPrice = (price: number, locale: string) => `${new Intl.NumberFormat(locale).format(price)} GNF`

function StorefrontProductDetailPage() {
  const { t, locale, language } = useLanguage()
  const { id: idParam } = useParams()
  const productId = Number(idParam)
  const { addItem } = useCart()
  const [added, setAdded] = useState(false)
  const [loadState, setLoadState] = useState<{
    productId: number
    product: StorefrontProduct | null
    error: string | null
  } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    if (Number.isInteger(productId) && productId > 0) {
      getStorefrontProduct(productId, controller.signal)
        .then((product) => setLoadState({ productId, product, error: null }))
        .catch((requestError: unknown) => {
          if (requestError instanceof Error && requestError.name === 'AbortError') return
          setLoadState({
            productId,
            product: null,
            error: requestError instanceof Error ? requestError.message : 'Impossible de charger ce produit.',
          })
        })
    }

    return () => controller.abort()
  }, [productId])

  const currentState = loadState?.productId === productId ? loadState : null
  const product = currentState?.product ?? null
  const error = Number.isInteger(productId) && productId > 0
    ? currentState?.error ?? null
    : t('Ce produit est introuvable ou n’est pas disponible.')
  const productName = product ? localizeText(product.name, product.nameEn, language) : ''
  const categoryName = product ? localizeText(product.category, product.categoryEn, language) : ''
  const description = product ? localizeText(product.description, product.descriptionEn, language) : ''

  return (
    <>
      <StorefrontHeader activePage="shop" />
      <main className="storefront-main">
        {added && (
          <div className="storefront-add-success" role="status">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m5 12 4 4L19 6" />
            </svg>
            <span>{t('Article ajouté au panier avec succès.')}</span>
          </div>
        )}
        <div className="storefront-detail-back">
          <Link to="/boutique">{t('← Retour à la boutique')}</Link>
        </div>
        {error && <LoadError message={error} />}
        {!product && !error && <p className="loading-message">{t('Chargement de ce produit…')}</p>}
        {product && (
          <article className="storefront-product-detail">
            <div
              className={`storefront-detail-image${product.image ? '' : ' empty'}`}
              role={product.image ? 'img' : undefined}
              aria-label={product.image ? productName : undefined}
              style={product.image ? { backgroundImage: `url("${product.image}")` } : undefined}
            >
              {!product.image && <span aria-hidden="true">⬡</span>}
            </div>
            <div className="storefront-detail-copy">
              <span className="product-category">{categoryName}</span>
              <h1>{productName}</h1>
              <div className="storefront-detail-pricing">
                <p className="storefront-detail-price">{formatPrice(product.price, locale)}</p>
                {product.oldPrice && <del>{formatPrice(product.oldPrice, locale)}</del>}
                {product.discountPercent && (
                  <span className="storefront-discount-label">-{product.discountPercent} %</span>
                )}
              </div>
              <p
                className={`storefront-detail-stock${product.stockQuantity > 0 ? ' available' : ''}`}
                role={product.stockQuantity > 0 ? undefined : 'alert'}
              >
                {product.stockQuantity > 0
                  ? `${product.stockQuantity} ${product.stockQuantity > 1 ? t('unités en stock') : t('unité en stock')}`
                  : t('Rupture de produit : cet article n’est plus disponible.')}
              </p>
              <div className="storefront-detail-description">
                <h2>{t('Description')}</h2>
                <p>{description || t('Aucune description supplémentaire pour ce produit.')}</p>
              </div>
              <div className="storefront-detail-actions">
                <button
                  type="button"
                  className="button button-orange storefront-add-to-cart"
                  aria-label={t(added ? 'Produit ajouté au panier' : 'Ajouter au panier')}
                  disabled={product.stockQuantity < 1}
                  onClick={() => {
                    addItem(product)
                    setAdded(true)
                  }}
                >
                  {added ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m5 12 4 4L19 6" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 8H6" />
                      <circle cx="10" cy="20" r="1" />
                      <circle cx="18" cy="20" r="1" />
                    </svg>
                  )}
                  <span>{t(product.stockQuantity < 1 ? 'Indisponible' : added ? 'Ajouté' : 'Ajouter')}</span>
                </button>
                <Link className="button button-orange storefront-browse-button" to="/boutique" aria-label={t('Retourner à la boutique')}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 10h18l-2-6H5l-2 6Z" />
                    <path d="M5 10v10h14V10M9 20v-6h6v6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
                  </svg>
                  <span>{t('Boutique')}</span>
                </Link>
              </div>
            </div>
          </article>
        )}
      </main>
    </>
  )
}

export default StorefrontProductDetailPage
