import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import StorefrontHeader from '../components/StorefrontHeader'
import { useCart } from '../contexts/useCart'
import { placeOrder, type PaymentMethod, type SalesOrder } from '../services/orderService'
import { getStorefrontProduct } from '../services/storefrontProductService'
import { localizeText, useLanguage } from '../contexts/LanguageContext'

const formatPrice = (price: number, locale: string) => `${new Intl.NumberFormat(locale).format(price)} GNF`
const paymentMethodLabels: Record<PaymentMethod, string> = {
  orange_money: 'Orange Money',
  stripe: 'Carte bancaire (Stripe)',
}

function PaymentMethodIllustration({ method }: { method: PaymentMethod }) {
  if (method === 'orange_money') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect x="14" y="5" width="36" height="54" rx="8" fill="#f97316" />
        <rect x="18" y="11" width="28" height="40" rx="4" fill="#fff" />
        <circle cx="32" cy="31" r="10" fill="#fff0e6" />
        <path d="M27 31h10m-5-5v10" fill="none" stroke="#ed5b12" strokeLinecap="round" strokeWidth="2.5" />
        <circle cx="32" cy="55" r="1.5" fill="#fff" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="5" y="12" width="54" height="40" rx="8" fill="#4757d9" />
      <rect x="9" y="20" width="46" height="7" fill="#aeb8ff" />
      <rect x="13" y="35" width="12" height="8" rx="2" fill="#fff" opacity=".9" />
      <path d="M32 37h15m-15 6h9" fill="none" stroke="#fff" strokeLinecap="round" strokeWidth="2" />
    </svg>
  )
}

function StorefrontCartPage() {
  const { t, locale, language } = useLanguage()
  const { items, setQuantity, removeItem, clearCart, updateProduct } = useCart()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [priceRefresh, setPriceRefresh] = useState<{ key: string; loading: boolean; error: string }>({
    key: '',
    loading: false,
    error: '',
  })
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | ''>('')
  const [confirmedOrder, setConfirmedOrder] = useState<SalesOrder | null>(null)
  const cartProductIds = items.map(({ product }) => product.id).sort((left, right) => left - right).join(',')
  const refreshIsPending = items.length > 0 && (priceRefresh.key !== cartProductIds || priceRefresh.loading)
  const priceRefreshError = priceRefresh.key === cartProductIds ? priceRefresh.error : ''
  const hasStockIssue = items.some(({ product, quantity }) => quantity > product.stockQuantity)
  const total = items.reduce((sum, line) => sum + line.product.price * line.quantity, 0)

  useEffect(() => {
    if (!cartProductIds) return

    const controller = new AbortController()
    const productIds = cartProductIds.split(',').map(Number)
    Promise.all(productIds.map((id) => getStorefrontProduct(id, controller.signal)))
      .then((freshProducts) => {
        freshProducts.forEach(updateProduct)
        setPriceRefresh({ key: cartProductIds, loading: false, error: '' })
      })
      .catch((requestError: unknown) => {
        if (controller.signal.aborted) return
        setPriceRefresh({
          key: cartProductIds,
          loading: false,
          error: requestError instanceof Error
            ? requestError.message
            : 'Les prix et disponibilités n’ont pas pu être actualisés.',
        })
      })

    return () => controller.abort()
  }, [cartProductIds, updateProduct])

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting || items.length === 0) return

    setIsSubmitting(true)
    setError('')
    const formData = new FormData(event.currentTarget)
    const paymentMethod = formData.get('paymentMethod')
    if (paymentMethod !== 'orange_money' && paymentMethod !== 'stripe') {
      setError(t('Choisissez un moyen de paiement.'))
      setIsSubmitting(false)
      return
    }

    try {
      const order = await placeOrder({
        customerName: String(formData.get('customerName') ?? ''),
        customerPhone: String(formData.get('customerPhone') ?? ''),
        deliveryAddress: String(formData.get('deliveryAddress') ?? ''),
        paymentMethod,
        items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      })
      clearCart()
      setConfirmedOrder(order)
    } catch (requestError) {
      setError(requestError instanceof Error ? t(requestError.message) : t('Impossible de valider la commande.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <StorefrontHeader activePage="shop" />
      <main className="storefront-main">
        <div className="storefront-title"><h1>{t('Votre panier')}</h1></div>
        <section className="storefront-cart">
          {confirmedOrder ? (
            <div className="storefront-order-success" role="status">
              <span aria-hidden="true">✓</span>
              <h2>{t('Commande enregistrée')}</h2>
              <p>{t('Votre référence de commande est')} <strong>{confirmedOrder.reference}</strong>.</p>
              <p>{t('Moyen choisi :')} <strong>{confirmedOrder.paymentMethod ? t(paymentMethodLabels[confirmedOrder.paymentMethod]) : t('Non renseigné')}</strong>.</p>
              <p>{t('Montant total :')} <strong>{formatPrice(confirmedOrder.total, locale)}</strong>.</p>
              <p>{t('Le paiement en ligne n’est pas encore connecté ; notre équipe vous contactera au {phone} pour finaliser le règlement et confirmer la livraison.', { phone: confirmedOrder.customerPhone })}</p>
              <Link className="button button-orange" to="/boutique">{t('Continuer mes achats')}</Link>
            </div>
          ) : items.length === 0 ? (
            <div className="storefront-cart-empty">
              <h2>{t('Votre panier est vide')}</h2>
              <p>{t('Découvrez notre catalogue et ajoutez-y les produits qui vous intéressent.')}</p>
              <Link className="button button-orange" to="/boutique">{t('Voir la boutique')}</Link>
            </div>
          ) : (
            <form onSubmit={submitOrder}>
              {refreshIsPending && <p className="storefront-cart-refresh" role="status">{t('Actualisation des prix et des disponibilités…')}</p>}
              {priceRefreshError && <p className="catalog-alert" role="alert">{t(priceRefreshError)} {t('Le panier ne peut pas être validé avant actualisation.')}</p>}
              {hasStockIssue && <p className="catalog-alert" role="alert">{t('La quantité de certains produits dépasse le stock disponible. Ajustez le panier avant de commander.')}</p>}
              <div className="storefront-cart-items">
                {items.map(({ product, quantity }) => {
                  const productName = localizeText(product.name, product.nameEn, language)

                  return (
                  <article className="storefront-cart-item" key={product.id}>
                    <Link
                      className="storefront-cart-image"
                      to={`/produits/${product.id}`}
                      style={product.image ? { backgroundImage: `url("${product.image}")` } : undefined}
                      aria-label={productName}
                    />
                    <div className="storefront-cart-product">
                      <Link to={`/produits/${product.id}`}><strong>{productName}</strong></Link>
                      <span>
                        {formatPrice(product.price, locale)} {t('l’unité')}
                        {product.oldPrice && <del className="storefront-cart-old-price">{formatPrice(product.oldPrice, locale)}</del>}
                      </span>
                      <small>{t('{count} disponible(s)', { count: product.stockQuantity })}</small>
                    </div>
                    <label className="storefront-cart-quantity">
                      {t('Quantité')}
                      <input
                        type="number"
                        min="1"
                        max={product.stockQuantity}
                        value={quantity}
                        onChange={(event) => setQuantity(product.id, Number(event.target.value))}
                        aria-label={t('Quantité de {product}', { product: productName })}
                      />
                    </label>
                    <strong className="storefront-cart-line-total">{formatPrice(product.price * quantity, locale)}</strong>
                    <button className="storefront-cart-remove" type="button" onClick={() => removeItem(product.id)}>
                      {t('Retirer')}
                    </button>
                  </article>
                  )
                })}
              </div>

              <div className="storefront-checkout">
                <div>
                  <h2>{t('Coordonnées de livraison')}</h2>
                  <label className="storefront-checkout-field">
                    {t('Nom complet')}
                    <input name="customerName" autoComplete="name" maxLength={160} required />
                  </label>
                  <label className="storefront-checkout-field">
                    {t('Téléphone')}
                    <input name="customerPhone" type="tel" autoComplete="tel" minLength={7} maxLength={30} required />
                  </label>
                  <label className="storefront-checkout-field">
                    {t('Adresse de livraison')}
                    <textarea name="deliveryAddress" autoComplete="street-address" minLength={8} maxLength={2000} rows={3} required />
                  </label>
                  <fieldset className="storefront-payment-methods">
                    <legend>{t('Moyen de paiement')}</legend>
                    <div className="storefront-payment-grid">
                      <label className={`storefront-payment-option${selectedPaymentMethod === 'orange_money' ? ' selected' : ''}`}>
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="orange_money"
                          checked={selectedPaymentMethod === 'orange_money'}
                          onChange={() => setSelectedPaymentMethod('orange_money')}
                          required
                        />
                        <span className="storefront-payment-icon orange">
                          <PaymentMethodIllustration method="orange_money" />
                        </span>
                        <span className="storefront-payment-copy">
                          <strong>Orange Money</strong>
                          <small>{t('Paiement mobile')}</small>
                        </span>
                        <span className="storefront-payment-check" aria-hidden="true">
                          {selectedPaymentMethod === 'orange_money' ? '✓' : ''}
                        </span>
                      </label>
                      <label className={`storefront-payment-option${selectedPaymentMethod === 'stripe' ? ' selected' : ''}`}>
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="stripe"
                          checked={selectedPaymentMethod === 'stripe'}
                          onChange={() => setSelectedPaymentMethod('stripe')}
                          required
                        />
                        <span className="storefront-payment-icon card">
                          <PaymentMethodIllustration method="stripe" />
                        </span>
                        <span className="storefront-payment-copy">
                          <strong>{t('Carte bancaire')}</strong>
                          <small>{t('Via Stripe')}</small>
                        </span>
                        <span className="storefront-payment-check" aria-hidden="true">
                          {selectedPaymentMethod === 'stripe' ? '✓' : ''}
                        </span>
                      </label>
                    </div>
                  </fieldset>
                  <p className="storefront-checkout-note">{t('Le choix sera enregistré avec la commande. Le paiement en ligne sera activé après la configuration des prestataires.')}</p>
                </div>
                <aside className="storefront-cart-summary">
                  <h2>{t('Récapitulatif')}</h2>
                  <p><span>{t('Sous-total')}</span><strong>{formatPrice(total, locale)}</strong></p>
                  <p><span>{t('Livraison')}</span><span>{t('À confirmer')}</span></p>
                  <p className="storefront-cart-grand-total"><span>{t('Total produits')}</span><strong>{formatPrice(total, locale)}</strong></p>
                  {error && <p className="catalog-alert" role="alert">{error}</p>}
                  <button className="button button-orange" type="submit" disabled={isSubmitting || refreshIsPending || Boolean(priceRefreshError) || hasStockIssue}>
                    {isSubmitting ? t('Envoi en cours…') : refreshIsPending ? t('Actualisation…') : t('Valider la commande')}
                  </button>
                  <Link to="/boutique">{t('Continuer mes achats')}</Link>
                </aside>
              </div>
            </form>
          )}
        </section>
      </main>
    </>
  )
}

export default StorefrontCartPage
