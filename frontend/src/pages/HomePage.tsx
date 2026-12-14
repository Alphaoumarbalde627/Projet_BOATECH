import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import boaTechLogo from '../assets/logo.jpeg'
import LoadError from '../components/LoadError'
import SectionHeading from '../components/SectionHeading'
import StorefrontThemeToggle from '../components/StorefrontThemeToggle'
import WhatsAppContactLink from '../components/WhatsAppContactLink'
import { useCart } from '../contexts/useCart'
import { localizeText, useLanguage } from '../contexts/LanguageContext'
import LanguageSwitcher from '../components/LanguageSwitcher'
import { getHomePageData } from '../services/homepageService'
import { submitTestimonial, type TestimonialDraft } from '../services/testimonialService'
import type { HomePageData } from '../types/homepage'

const formatPrice = (price: number, locale: string) =>
  `${new Intl.NumberFormat(locale).format(price)} GNF`

const formatPromotionDate = (date: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(`${date}T00:00:00`))

const formatTestimonialDate = (date: string, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    .format(new Date(date))

const emptyTestimonialDraft: TestimonialDraft = {
  authorName: '',
  role: '',
  quote: '',
  consent: false,
  website: '',
}

const categoryFallbackImages = [
  'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=500&q=80',
]

function HomePage() {
  const location = useLocation()
  const { t, locale, language } = useLanguage()
  const [data, setData] = useState<HomePageData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [testimonialFormOpen, setTestimonialFormOpen] = useState(false)
  const [testimonialDraft, setTestimonialDraft] = useState<TestimonialDraft>(emptyTestimonialDraft)
  const [testimonialFeedback, setTestimonialFeedback] = useState('')
  const [testimonialSubmitted, setTestimonialSubmitted] = useState(false)
  const [testimonialSubmitting, setTestimonialSubmitting] = useState(false)
  const { itemCount } = useCart()

  useEffect(() => {
    if (!testimonialFormOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !testimonialSubmitting) {
        setTestimonialFormOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [testimonialFormOpen, testimonialSubmitting])

  useEffect(() => {
    const controller = new AbortController()

    getHomePageData(controller.signal)
      .then(setData)
      .catch((requestError: unknown) => {
        if (requestError instanceof Error && requestError.name === 'AbortError') {
          return
        }

        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Impossible de charger la page d’accueil.',
        )
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!location.hash) return

    const frame = window.requestAnimationFrame(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView()
    })

    return () => window.cancelAnimationFrame(frame)
  }, [location.hash])

  function openTestimonialForm() {
    setTestimonialDraft(emptyTestimonialDraft)
    setTestimonialFeedback('')
    setTestimonialSubmitted(false)
    setTestimonialFormOpen(true)
  }

  function closeTestimonialForm() {
    if (testimonialSubmitting) return
    setTestimonialFormOpen(false)
  }

  async function handleTestimonialSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTestimonialFeedback('')
    setTestimonialSubmitting(true)

    try {
      await submitTestimonial(testimonialDraft)
      setTestimonialDraft(emptyTestimonialDraft)
      setTestimonialSubmitted(true)
    } catch (requestError) {
      setTestimonialFeedback(
        requestError instanceof Error
          ? requestError.message
          : 'Votre témoignage n’a pas pu être envoyé. Réessayez.',
      )
    } finally {
      setTestimonialSubmitting(false)
    }
  }

  const promotion = data?.promotion
  const localizedPromotion = promotion
    ? {
      ...promotion,
      title: language === 'en' ? promotion.titleEn?.trim() || promotion.title : promotion.title,
      description: language === 'en'
        ? promotion.descriptionEn?.trim() || promotion.description
        : promotion.description,
    }
    : null

  return (
    <>
      <div className="topbar">
        <div className="topbar-inner">
          <span>
            {t('Livraison disponible à Conakry et dans toutes les régions de Guinée')}
          </span>
          <div className="topbar-contact">
            <a href="tel:+224624000000">+224 624 89 57 07</a>
            <a href="mailto:contact@boatech.gn">boatech38@gmail.com</a>
          </div>
        </div>
      </div>

      <header className="site-header">
        <a className="brand" href="/" aria-label={t('BOA TECH, accueil')}>
          <img className="brand-logo" src={boaTechLogo} alt="BOA Tech" />
        </a>
        <nav className="main-nav" aria-label={t('Navigation principale')}>
          <a className="active" href="/">{t('Accueil')}</a>
          <a href="#produits">{t('Boutique')}</a>
          <a href="#formations">{t('Formations')}</a>
          <a href="#services">{t('Services')}</a>
          <a href="#engagements">{t('À propos')}</a>
          <a href="#temoignages">{t('Témoignages')}</a>
          <a href="#contact">{t('Contact')}</a>
        </nav>
        <div className="header-actions">
          <a className="icon-button" href="#produits" aria-label={t('Rechercher')}>⌕</a>
          <LanguageSwitcher />
          <StorefrontThemeToggle />
          <Link className="button button-orange header-login" to="/login">
            {t('Se connecter')}
          </Link>
          <Link className="icon-button cart-icon" to="/panier" aria-label={t('Panier, {count} article{plural}', { count: itemCount, plural: itemCount === 1 ? '' : 's' })}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 4h2l2.2 11.1a2 2 0 002 1.6h8.5a2 2 0 002-1.6L21 8H6" />
              <circle cx="10" cy="20" r="1" />
              <circle cx="18" cy="20" r="1" />
            </svg>
            {itemCount > 0 && <span>{itemCount}</span>}
          </Link>
          <a className="button button-orange header-cta" href="#produits">
            {t('Voir la boutique')}
          </a>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <p className="eyebrow"><span /> {t('Technologie · Commerce · Numérique')}</p>
            <h1>{t('Votre partenaire en technologie, commerce et solutions numériques')}</h1>
            <p className="hero-description">
              {t('BOA TECH vous accompagne dans votre transformation digitale — formations spécialisées, développement de solutions sur mesure, conseil en digitalisation et boutique de produits de qualité.')}
            </p>
            <div className="hero-buttons">
              <a className="button button-orange" href="#produits">
                {t('Découvrir nos produits')} <span>→</span>
              </a>
              <a className="button button-outline" href="#services">{t('Nos services')}</a>
            </div>
            <div className="hero-stats">
              <div><strong>10+</strong><span>{t('ans d’expérience')}</span></div>
              <div><strong>500+</strong><span>{t('clients satisfaits')}</span></div>
              <div><strong>50+</strong><span>{t('formations dispensées')}</span></div>
            </div>
          </div>
          <div
            className="hero-art"
            role="img"
            aria-label={t('Illustration numérique et technologique')}
          >
            <div className="circuit-glow" />
            <div className="circuit-chip"><span>BT</span></div>
            <div className="hero-product-note">
              <span className="status-dot" /> {t('Nouveau produit')}
              <strong>MacBook Pro M3</strong>
            </div>
          </div>
        </section>

        <section className="section categories-section">
          <SectionHeading
            eyebrow={t('Parcourir')}
            title={t('Nos catégories')}
            action={t('Tout voir')}
            href="/categories"
          />
          {error && <LoadError message={error} />}
          {!data && !error && (
            <p className="loading-message">{t('Chargement du catalogue…')}</p>
          )}
          {data && (
            <div className="category-grid">
              {data.categories.map((category, index) => (
                <a
                  className="category-card"
                  href="#produits"
                  key={category.id}
                  style={{
                    backgroundImage: `linear-gradient(0deg, rgba(7, 18, 37, .68), transparent 70%), url("${category.image ?? categoryFallbackImages[index % categoryFallbackImages.length]}")`,
                  }}
                >
                  <span>{localizeText(category.name, category.nameEn, language)}</span>
                </a>
              ))}
            </div>
          )}
        </section>

        <section className="section products-section" id="produits">
          <SectionHeading
            eyebrow={t('Sélection')}
            title={t('Produits en vedette')}
            action={t('Voir tout')}
            href="/boutique"
          />
          {data && (
            <>
              <div className="product-grid">
                {data.products.map((product) => {
                  const productName = localizeText(product.name, product.nameEn, language)
                  const categoryName = localizeText(product.category, product.categoryEn, language)

                  return (
                  <article className="product-card" key={product.id}>
                    <div className="storefront-product-image">
                      <Link
                        className="product-image"
                        to={`/produits/${product.id}`}
                        style={product.image ? { backgroundImage: `url("${product.image}")` } : undefined}
                        aria-label={t('Découvrir {product}', { product: productName })}
                      >
                        {product.badge && <span className="product-badge">{product.badge}</span>}
                      </Link>
                    </div>
                    <div className="product-info">
                      <span className="product-category">{categoryName}</span>
                      <h3><Link to={`/produits/${product.id}`}>{productName}</Link></h3>
                      {undefined !== product.rating && (
                        <div className="rating" aria-label={t('Note : {rating} sur 5', { rating: product.rating })}>
                          {'★'.repeat(Math.floor(product.rating))}
                          {'☆'.repeat(5 - Math.floor(product.rating))}
                        </div>
                      )}
                      <div className="product-prices">
                        <strong>{formatPrice(product.price, locale)}</strong>
                        {product.oldPrice && <del>{formatPrice(product.oldPrice, locale)}</del>}
                      </div>
                    </div>
                  </article>
                  )
                })}
              </div>
              {data.products.length === 0 && (
                <p className="loading-message">{t('Aucun produit en vedette pour le moment.')}</p>
              )}
              <Link className="button button-navy centered-button" to="/boutique">
                {t('Voir toute la boutique')} <span>→</span>
              </Link>
            </>
          )}
        </section>

        <section className="section services-section" id="services">
          <div className="services-intro">
            <p className="eyebrow">{t('Nos expertises')}</p>
            <h2>{t('Services numériques')}</h2>
            <p>
              {t('BOA TECH accompagne entreprises et particuliers dans leur transformation numérique.')}
            </p>
            <a className="button button-orange" href="#contact">
              {t('Voir nos services')} <span>→</span>
            </a>
          </div>
          {data && (
            <div className="services-grid">
              {data.services.map((service) => {
                const serviceTitle = localizeText(service.title, service.titleEn, language)
                const serviceDescription = localizeText(service.description, service.descriptionEn, language)

                return (
                <article className="service-card" key={service.id}>
                  {service.image
                    ? <img className="service-image" src={service.image} alt="" loading="lazy" />
                    : <div className="service-image-placeholder" aria-hidden="true" />}
                  <h3>{serviceTitle}</h3>
                  <p>{serviceDescription}</p>
                  <Link className="service-details-link" to={`/services/${service.id}`}>
                    {t('Découvrir la prestation')} <span aria-hidden="true">→</span>
                  </Link>
                  <WhatsAppContactLink serviceTitle={serviceTitle} />
                </article>
                )
              })}
            </div>
          )}
        </section>

        <section className="section trainings-section" id="formations">
          <SectionHeading eyebrow={t('Compétences')} title={t('Nos formations phares')} />
          {data && (
            <div className="training-grid">
              {data.trainings.map((training) => {
                const trainingTitle = localizeText(training.title, training.titleEn, language)
                const badge = localizeText(training.badge, training.badgeEn, language)
                const level = localizeText(training.level, training.levelEn, language)
                const duration = localizeText(training.duration, training.durationEn, language)

                return (
                <article className="training-card" key={training.id}>
                  <Link
                    className="training-image training-image-link"
                    to={`/formations/${training.id}`}
                    style={training.image ? { backgroundImage: `url("${training.image}")` } : undefined}
                    aria-label={t('Voir les détails de {training}', { training: trainingTitle })}
                  >
                    {badge && (
                      <span className="product-badge">{badge}</span>
                    )}
                  </Link>
                  <div className="training-info">
                    <h3><Link to={`/formations/${training.id}`}>{trainingTitle}</Link></h3>
                    <div>
                      <span>{level} · {duration}</span>
                      <strong>{formatPrice(training.price, locale)}</strong>
                    </div>
                    <Link className="training-details-link" to={`/formations/${training.id}`}>{t('Voir les détails')} →</Link>
                  </div>
                </article>
                )
              })}
            </div>
          )}
          {data && data.trainings.length === 0 && (
            <p className="loading-message">{t('Aucune formation publiée pour le moment.')}</p>
          )}
          <Link className="button button-outline-dark centered-button" to="/formations">
            {t('Voir toutes les formations')}
          </Link>
        </section>

        {localizedPromotion && (
          <section className="promo-banner" aria-labelledby="homepage-promotion-title">
            <div>
              <p className="eyebrow">{t('OFFRE EN COURS · {title}', { title: localizedPromotion.title })}</p>
              <h2 id="homepage-promotion-title">{localizedPromotion.description}</h2>
              <p className="promo-banner-period">
                {t('{discount} % de réduction sur {count} produit{plural}', {
                  discount: localizedPromotion.discountPercent,
                  count: localizedPromotion.productCount,
                  plural: localizedPromotion.productCount === 1 ? '' : 's',
                })}
                {' · '}{t('du {start} au {end}', {
                  start: formatPromotionDate(localizedPromotion.startDate, locale),
                  end: formatPromotionDate(localizedPromotion.endDate, locale),
                })}
              </p>
            </div>
            <Link className="button button-white" to="/boutique">{t('Voir les produits concernés')}</Link>
          </section>
        )}

        <section className="section about-section" id="engagements" aria-labelledby="about-title">
          <div className="about-overview">
            <div className="about-copy">
              <p className="eyebrow">{t('À propos de BOA TECH')}</p>
              <h2 id="about-title">{t('La technologie au service de vos projets.')}</h2>
              <p className="about-lead">
                {t('BOA TECH accompagne les particuliers et les organisations en Guinée dans leurs besoins liés à la technologie, au commerce et au numérique.')}
              </p>
              <p>
                {t('Notre activité réunit la vente de produits technologiques, des formations et des services numériques, notamment le développement et l’accompagnement à la digitalisation. Cette complémentarité nous permet de vous aider à choisir les bons outils, développer vos compétences et faire avancer vos projets.')}
              </p>
              <div className="about-actions">
                <a className="button button-orange" href="#services">
                  {t('Découvrir nos expertises')} <span>→</span>
                </a>
                <a className="about-contact-link" href="#contact">
                  {t('Échanger avec notre équipe')} <span aria-hidden="true">↗</span>
                </a>
              </div>
            </div>

            <aside className="about-expertise-panel" aria-label={t('Domaines d’intervention de BOA TECH')}>
              <p className="eyebrow">{t('Nos domaines d’intervention')}</p>
              <h3>{t('Une offre qui relie équipements, compétences et numérique.')}</h3>
              <nav className="about-expertise-list" aria-label={t('Découvrir nos domaines')}>
                <a href="#produits"><span>01</span>{t('Commerce & équipements')}<span aria-hidden="true">↗</span></a>
                <a href="#formations"><span>02</span>{t('Formation professionnelle')}<span aria-hidden="true">↗</span></a>
                <a href="#services"><span>03</span>{t('Services numériques')}<span aria-hidden="true">↗</span></a>
              </nav>
            </aside>
          </div>

          <div className="about-pillars">
            <article className="about-pillar">
              <span className="about-pillar-label">{t('Notre mission')}</span>
              <h3>{t('Rendre la technologie utile et accessible.')}</h3>
              <p>
                {t('Conseiller, équiper, former et accompagner avec des réponses adaptées aux besoins et aux objectifs de chacun.')}
              </p>
            </article>
            <article className="about-pillar">
              <span className="about-pillar-label">{t('Notre vision')}</span>
              <h3>{t('Contribuer à un avenir numérique en Guinée.')}</h3>
              <p>
                {t('Nous souhaitons participer à un environnement où les personnes et les organisations peuvent mieux s’équiper, se former et concrétiser leurs projets grâce au numérique.')}
              </p>
            </article>
          </div>

          <div className="about-values">
            <div className="about-values-heading">
              <p className="eyebrow">{t('Nos principes')}</p>
              <h3>{t('Une relation fondée sur l’écoute et la confiance.')}</h3>
            </div>
            <div className="about-values-grid">
              <article className="about-value-card">
                <span aria-hidden="true">01</span>
                <h4>{t('Écoute')}</h4>
                <p>{t('Comprendre votre besoin avant de vous orienter vers une solution.')}</p>
              </article>
              <article className="about-value-card">
                <span aria-hidden="true">02</span>
                <h4>{t('Solutions adaptées')}</h4>
                <p>{t('Tenir compte de votre contexte, de vos priorités et de vos objectifs.')}</p>
              </article>
              <article className="about-value-card">
                <span aria-hidden="true">03</span>
                <h4>{t('Accompagnement')}</h4>
                <p>{t('Vous guider avec clarté, du premier échange à la mise en œuvre.')}</p>
              </article>
            </div>
          </div>
        </section>

        <section className="section testimonials-section" id="temoignages" aria-labelledby="testimonials-title">
          <div className="testimonials-heading-row">
            <SectionHeading eyebrow={t('Ils nous font confiance')} title={t('Ce que disent nos clients')} titleId="testimonials-title" />
            <button className="button button-orange testimonial-open-button" type="button" onClick={openTestimonialForm}>
              {t('Témoigner')} <span aria-hidden="true">→</span>
            </button>
          </div>
          {data && data.testimonials.length > 0 && (
            <div className="testimonial-grid">
              {data.testimonials.map((testimonial) => {
                const quote = localizeText(testimonial.quote, testimonial.quoteEn, language)
                const role = localizeText(testimonial.role, testimonial.roleEn, language)

                return (
                <blockquote className="testimonial-card" key={testimonial.id}>
                  <span className="quote-mark" aria-hidden="true">“</span>
                  <p>{quote}</p>
                  <footer>
                    <strong>{testimonial.authorName}</strong>
                    {role && <span>{role}</span>}
                    <time dateTime={testimonial.createdAt}>{formatTestimonialDate(testimonial.createdAt, locale)}</time>
                  </footer>
                </blockquote>
                )
              })}
            </div>
          )}
          {data && data.testimonials.length === 0 && (
            <div className="testimonial-empty-state">
              <span aria-hidden="true">❝</span>
              <h3>{t('Votre expérience compte.')}</h3>
              <p>{t('Les témoignages apparaîtront ici après validation par notre équipe.')}</p>
              <button className="text-link" type="button" onClick={openTestimonialForm}>{t('Partager votre expérience')} →</button>
            </div>
          )}
          {!data && !error && <p className="loading-message">{t('Chargement des témoignages…')}</p>}
          {error && <LoadError message={error} />}
        </section>

        <section className="contact-banner" id="contact">
          <p className="eyebrow">{t('Parlons de votre projet')}</p>
          <h2>
            {t('Un projet ? Un besoin ?')}
            <br />{t('BOA TECH vous accompagne.')}
          </h2>
          <p>
            {t('Que ce soit pour un projet digital, une formation ou l’achat de matériel, notre équipe est prête à vous conseiller.')}
          </p>
          <div className="hero-buttons">
            <a className="button button-orange" href="mailto:contact@boatech.gn">
              {t('Demander un devis')} <span>→</span>
            </a>
            <a className="button button-outline" href="tel:+224625000000">
              {t('Nous contacter')}
            </a>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand">
            <a className="brand brand-light" href="/" aria-label={t('BOA TECH, accueil')}>
              <img className="brand-logo" src={boaTechLogo} alt="BOA Tech" />
            </a>
            <p>{t('Votre partenaire en technologie, commerce et solutions numériques en Guinée.')}</p>
          </div>
          <div>
            <h3>{t('Navigation')}</h3>
            <a href="/">{t('Accueil')}</a>
            <a href="#produits">{t('Boutique')}</a>
            <a href="#formations">{t('Formations')}</a>
            <a href="#services">{t('Services')}</a>
          </div>
          <div>
            <h3>{t('Catégories')}</h3>
            <a href="#produits">{t('Technologie')}</a>
            <a href="#produits">{t('Informatique')}</a>
            <a href="#produits">{t('Maison & bureau')}</a>
            <a href="#produits">{t('Mode')}</a>
          </div>
          <div>
            <h3>{t('Services')}</h3>
            <a href="#services">{t('Développement web')}</a>
            <a href="#services">{t('Formation digitale')}</a>
            <a href="#services">{t('Conseil numérique')}</a>
            <a href="#services">{t('Communication digitale')}</a>
          </div>
          <div>
            <h3>{t('Contact')}</h3>
            <a href="tel:+224625000000">+224 625 00 00 00</a>
            <a href="mailto:contact@boatech.gn">contact@boatech.gn</a>
            <span>{t('Conakry, Guinée')}</span>
          </div>
        </div>
        <div className="footer-bottom">
          <span>{t('© 2026 BOA TECH. Tous droits réservés.')}</span>
          <div>
            <a href="#contact">{t('Confidentialité')}</a>
            <a href="#contact">{t('Conditions générales')}</a>
          </div>
        </div>
      </footer>

      {testimonialFormOpen && (
        <div
          className="testimonial-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeTestimonialForm()
          }}
        >
          <section className="testimonial-modal" role="dialog" aria-modal="true" aria-labelledby="testimonial-modal-title">
            <header className="testimonial-modal-header">
              <div>
                <p className="eyebrow">{t('Votre retour d’expérience')}</p>
                <h2 id="testimonial-modal-title">{t('Témoigner')}</h2>
              </div>
              <button
                className="testimonial-modal-close"
                type="button"
                aria-label={t('Fermer le formulaire')}
                onClick={closeTestimonialForm}
                disabled={testimonialSubmitting}
              >
                ×
              </button>
            </header>

            {testimonialSubmitted ? (
              <div className="testimonial-submission-success" role="status">
                <span aria-hidden="true">✓</span>
                <h3>{t('Merci pour votre témoignage.')}</h3>
                <p>{t('Il a bien été envoyé et apparaîtra sur le site après validation par notre équipe.')}</p>
                <button className="button button-orange" type="button" onClick={closeTestimonialForm}>{t('Terminer')}</button>
              </div>
            ) : (
              <form className="testimonial-form" onSubmit={(event) => void handleTestimonialSubmit(event)}>
                <p className="testimonial-form-intro">
                  {t('Partagez votre expérience avec BOA TECH. Votre témoignage ne sera publié qu’après validation.')}
                </p>
                <label>
                  {t('Nom affiché')}
                  <input
                    type="text"
                    name="authorName"
                    autoFocus
                    autoComplete="name"
                    minLength={2}
                    maxLength={120}
                    required
                    value={testimonialDraft.authorName}
                    onChange={(event) => {
                      const authorName = event.currentTarget.value
                      setTestimonialDraft((current) => ({ ...current, authorName }))
                    }}
                  />
                </label>
                <label>
                  {t('Fonction ou activité')} <span>{t('(facultatif)')}</span>
                  <input
                    type="text"
                    name="role"
                    autoComplete="organization-title"
                    maxLength={120}
                    value={testimonialDraft.role}
                    onChange={(event) => {
                      const role = event.currentTarget.value
                      setTestimonialDraft((current) => ({ ...current, role }))
                    }}
                  />
                </label>
                <label>
                  {t('Votre témoignage')}
                  <textarea
                    name="quote"
                    rows={5}
                    minLength={20}
                    maxLength={1500}
                    required
                    value={testimonialDraft.quote}
                    onChange={(event) => {
                      const quote = event.currentTarget.value
                      setTestimonialDraft((current) => ({ ...current, quote }))
                    }}
                  />
                  <small>{t('{count}/1 500 caractères', { count: testimonialDraft.quote.length })}</small>
                </label>
                <label className="testimonial-consent">
                  <input
                    type="checkbox"
                    name="consent"
                    required
                    checked={testimonialDraft.consent}
                    onChange={(event) => {
                      const consent = event.currentTarget.checked
                      setTestimonialDraft((current) => ({ ...current, consent }))
                    }}
                  />
                  <span>{t('J’autorise BOA TECH à afficher mon nom, mon activité si renseignée, et mon témoignage si celui-ci est approuvé.')}</span>
                </label>
                <div className="testimonial-honeypot" aria-hidden="true">
                  <label>
                    {t('Ne pas remplir')}
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={testimonialDraft.website}
                      onChange={(event) => {
                        const website = event.currentTarget.value
                        setTestimonialDraft((current) => ({ ...current, website }))
                      }}
                    />
                  </label>
                </div>
                {testimonialFeedback && <p className="catalog-alert" role="alert">{t(testimonialFeedback)}</p>}
                <div className="testimonial-form-actions">
                  <button className="button button-outline-dark" type="button" onClick={closeTestimonialForm} disabled={testimonialSubmitting}>
                    {t('Annuler')}
                  </button>
                  <button className="button button-orange" type="submit" disabled={testimonialSubmitting}>
                    {testimonialSubmitting ? t('Envoi en cours…') : t('Envoyer pour validation')}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </>
  )
}

export default HomePage
