import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import StorefrontHeader from '../components/StorefrontHeader'
import LoadError from '../components/LoadError'
import SectionHeading from '../components/SectionHeading'
import { getStorefrontTrainings, type TrainingPage, type StorefrontTraining } from '../services/storefrontTrainingService'
import { localizeText, useLanguage } from '../contexts/LanguageContext'

const formatPrice = (price: number, locale: string) => `${new Intl.NumberFormat(locale).format(price)} GNF`

function StorefrontTrainingsPage() {
  const { t, locale, language } = useLanguage()
  const [searchParams, setSearchParams] = useSearchParams()
  const pageFromUrl = Number(searchParams.get('page') ?? '1')
  const currentPage = Number.isInteger(pageFromUrl) && pageFromUrl > 0 ? pageFromUrl : 1
  const [loadState, setLoadState] = useState<{
    requestedPage: number
    result: TrainingPage | null
    error: string | null
  } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getStorefrontTrainings(currentPage, controller.signal)
      .then((response) => {
        setLoadState({ requestedPage: currentPage, result: response, error: null })
        if (response.page !== currentPage) {
          setSearchParams(response.page === 1 ? {} : { page: String(response.page) }, { replace: true })
        }
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof Error && requestError.name === 'AbortError') return
        setLoadState({
          requestedPage: currentPage,
          result: null,
          error: requestError instanceof Error ? requestError.message : 'Impossible de charger les formations.',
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

  return (
    <>
      <StorefrontHeader activePage="trainings" />
      <main className="storefront-main">
        <section className="storefront-title">
          <SectionHeading eyebrow={t('Apprendre avec BOA TECH')} title={t('Toutes nos formations')} />
          {result && <p>{t(result.total === 1 ? '{count} formation disponible' : '{count} formations disponibles', { count: result.total })}</p>}
        </section>

        <section className="section trainings-section storefront-trainings-section">
          {error && <LoadError message={error} />}
          {!result && !error && <p className="loading-message">{t('Chargement des formations…')}</p>}
          {result && (
            <>
              {result.items.length > 0 ? (
                <TrainingGrid trainings={result.items} locale={locale} language={language} t={t} />
              ) : (
                <p className="loading-message">{t('Aucune formation publiée pour le moment.')}</p>
              )}
              {result.total > result.perPage && (
                <nav className="storefront-pagination" aria-label={t('Pagination des formations')}>
                  <button type="button" onClick={() => goToPage(currentPage - 1)} disabled={currentPage <= 1}>
                    ← {t('Précédent')}
                  </button>
                  {getPageNumbers(currentPage, result.pages).map((page, index) => page === '…' ? (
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
                  <button type="button" onClick={() => goToPage(currentPage + 1)} disabled={currentPage >= result.pages}>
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

function TrainingGrid({
  trainings,
  locale,
  language,
  t,
}: {
  trainings: StorefrontTraining[]
  locale: string
  language: 'fr' | 'en'
  t: (message: string, values?: Record<string, string | number>) => string
}) {
  return (
    <div className="training-grid">
      {trainings.map((training) => {
        const title = localizeText(training.title, training.titleEn, language)
        const level = localizeText(training.level, training.levelEn, language)
        const duration = localizeText(training.duration, training.durationEn, language)
        const badge = localizeText(training.badge, training.badgeEn, language)

        return (
        <article className="training-card" key={training.id}>
          <Link
            className="training-image training-image-link"
            to={`/formations/${training.id}`}
            style={training.image ? { backgroundImage: `url("${training.image}")` } : undefined}
            aria-label={t('Voir les détails de {training}', { training: title })}
          >
            {badge && <span className="product-badge">{badge}</span>}
          </Link>
          <div className="training-info">
            <h3><Link to={`/formations/${training.id}`}>{title}</Link></h3>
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

export default StorefrontTrainingsPage
