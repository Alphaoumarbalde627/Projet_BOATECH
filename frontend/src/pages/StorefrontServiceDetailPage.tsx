import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import StorefrontHeader from '../components/StorefrontHeader'
import WhatsAppContactLink from '../components/WhatsAppContactLink'
import LoadError from '../components/LoadError'
import { getHomePageData } from '../services/homepageService'
import type { Service } from '../types/homepage'
import { localizeText, useLanguage } from '../contexts/LanguageContext'

function StorefrontServiceDetailPage() {
  const { t, language } = useLanguage()
  const { id: idParam } = useParams()
  const serviceId = Number(idParam)
  const [loadState, setLoadState] = useState<{
    serviceId: number
    service: Service | null
    error: string | null
  } | null>(null)

  useEffect(() => {
    if (!Number.isInteger(serviceId) || serviceId < 1) return

    const controller = new AbortController()
    getHomePageData(controller.signal)
      .then((data) => {
        const service = data.services.find((item) => item.id === serviceId) ?? null
        setLoadState({
          serviceId,
          service,
          error: service ? null : 'Ce service est introuvable ou n’est plus disponible.',
        })
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof Error && requestError.name === 'AbortError') return
        setLoadState({
          serviceId,
          service: null,
          error: requestError instanceof Error
            ? requestError.message
            : 'Impossible de charger ce service.',
        })
      })

    return () => controller.abort()
  }, [serviceId])

  const currentState = loadState?.serviceId === serviceId ? loadState : null
  const service = currentState?.service ?? null
  const error = Number.isInteger(serviceId) && serviceId > 0
    ? currentState?.error ?? null
    : t('Ce service est introuvable ou n’est plus disponible.')
  const serviceTitle = service ? localizeText(service.title, service.titleEn, language) : ''
  const serviceDescription = service ? localizeText(service.description, service.descriptionEn, language) : ''

  return (
    <>
      <StorefrontHeader />
      <main className="storefront-main service-detail-main">
        {error && <LoadError message={error} />}
        {!service && !error && (
          <p className="loading-message service-detail-loading">{t('Chargement du service…')}</p>
        )}
        {service && (
          <div className="service-detail-container">
            <nav className="service-detail-breadcrumb" aria-label={t('Fil d’Ariane')}>
              <Link to="/">{t('Accueil')}</Link><span aria-hidden="true">/</span>
              <Link to="/#services">{t('Services')}</Link><span aria-hidden="true">/</span>
              <span aria-current="page">{serviceTitle}</span>
            </nav>

            <section className="service-detail-layout" aria-labelledby="service-detail-title">
              <div className={`service-detail-media${service.image ? '' : ' placeholder'}`}>
                {service.image
                  ? <img src={service.image} alt={serviceTitle} />
                  : <span className="service-detail-placeholder-mark" aria-hidden="true">BT</span>}
                <span className="service-detail-caption">BOA TECH <i /> {t('SERVICES NUMÉRIQUES')}</span>
              </div>

              <div className="service-detail-copy">
                <p className="service-detail-eyebrow"><span /> {t('PRESTATION · BOA TECH')}</p>
                <h1 id="service-detail-title">{serviceTitle}</h1>

                <section className="service-detail-description" aria-labelledby="service-description-title">
                  <p className="eyebrow">{t('DESCRIPTION COMPLÈTE')}</p>
                  <h2 id="service-description-title">{t('Tout savoir sur cette prestation')}</h2>
                  <p className="service-detail-description-copy">
                    {serviceDescription || t('Contactez notre équipe pour obtenir plus de détails sur cette prestation.')}
                  </p>
                </section>

                <aside className="service-detail-contact">
                  <div>
                    <p className="eyebrow">{t('UN PROJET EN TÊTE ?')}</p>
                    <h2>{t('Parlons de vos besoins')}</h2>
                    <p>{t('Échangez directement avec notre équipe au sujet de cette prestation.')}</p>
                  </div>
                  <WhatsAppContactLink serviceTitle={serviceTitle} />
                </aside>
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  )
}

export default StorefrontServiceDetailPage
