import { type FormEvent, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import StorefrontHeader from '../components/StorefrontHeader'
import LoadError from '../components/LoadError'
import {
  getStorefrontTraining,
  registerForTraining,
  type StorefrontTraining,
} from '../services/storefrontTrainingService'
import { localizeText, useLanguage } from '../contexts/LanguageContext'

const formatPrice = (price: number, locale: string) => `${new Intl.NumberFormat(locale).format(price)} GNF`

function StorefrontTrainingDetailPage() {
  const { t, locale, language } = useLanguage()
  const { id: idParam } = useParams()
  const trainingId = Number(idParam)
  const [loadState, setLoadState] = useState<{
    trainingId: number
    training: StorefrontTraining | null
    error: string | null
  } | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [registrationMessage, setRegistrationMessage] = useState('')
  const [registrationError, setRegistrationError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    if (Number.isInteger(trainingId) && trainingId > 0) {
      getStorefrontTraining(trainingId, controller.signal)
        .then((training) => setLoadState({ trainingId, training, error: null }))
        .catch((requestError: unknown) => {
          if (requestError instanceof Error && requestError.name === 'AbortError') return
          setLoadState({
            trainingId,
            training: null,
            error: requestError instanceof Error ? requestError.message : 'Impossible de charger cette formation.',
          })
        })
    }

    return () => controller.abort()
  }, [trainingId])

  const currentState = loadState?.trainingId === trainingId ? loadState : null
  const training = currentState?.training ?? null
  const error = Number.isInteger(trainingId) && trainingId > 0
    ? currentState?.error ?? null
    : t('Cette formation est introuvable ou n’est plus disponible.')
  const trainingTitle = training ? localizeText(training.title, training.titleEn, language) : ''
  const trainingDescription = training ? localizeText(training.description, training.descriptionEn, language) : ''
  const trainingLevel = training ? localizeText(training.level, training.levelEn, language) : ''
  const trainingDuration = training ? localizeText(training.duration, training.durationEn, language) : ''
  const trainingBadge = training ? localizeText(training.badge, training.badgeEn, language) : ''

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!training) return

    setSubmitting(true)
    setRegistrationError('')
    setRegistrationMessage('')
    try {
      const result = await registerForTraining(training.id, { name, email, phone })
      setRegistrationMessage(t(result.message))
      setName('')
      setEmail('')
      setPhone('')
    } catch (requestError) {
      setRegistrationError(requestError instanceof Error
        ? t(requestError.message)
        : t('Votre inscription n’a pas pu être envoyée.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <StorefrontHeader activePage="trainings" />
      <main className="storefront-main training-detail-main">
        {error && <LoadError message={error} />}
        {!training && !error && <p className="loading-message training-detail-loading">{t('Chargement de la formation…')}</p>}
        {training && (
          <div className="training-detail-container">
            <nav className="training-detail-breadcrumb" aria-label={t('Fil d’Ariane')}>
              <Link to="/">{t('Accueil')}</Link><span aria-hidden="true">/</span>
              <Link to="/formations">{t('Formations')}</Link><span aria-hidden="true">/</span>
              <span aria-current="page">{trainingTitle}</span>
            </nav>

            <section className="training-detail-hero">
              <div
                className={`training-hero-media${training.image ? '' : ' placeholder'}`}
                role={training.image ? 'img' : undefined}
                aria-label={training.image ? trainingTitle : undefined}
                style={training.image ? { backgroundImage: `url("${training.image}")` } : undefined}
              >
                {!training.image && <span className="training-hero-placeholder-mark" aria-hidden="true">BT</span>}
                {trainingBadge && <span className="training-hero-badge">{trainingBadge}</span>}
                <span className="training-hero-caption">BOA TECH <i /> {t('FORMATION PROFESSIONNELLE')}</span>
              </div>

              <div className="training-hero-copy">
                <p className="eyebrow"><span /> {t('FORMATION · BOA TECH')}</p>
                <h1>{trainingTitle}</h1>
                <p className="training-hero-intro">
                  {t('Développez des compétences concrètes grâce à un programme conçu pour vous accompagner vers vos objectifs professionnels.')}
                </p>
                <div className="training-hero-facts">
                  <div>
                    <span className="training-fact-icon" aria-hidden="true">◷</span>
                    <span><small>{t('Durée')}</small><strong>{trainingDuration}</strong></span>
                  </div>
                  <div>
                    <span className="training-fact-icon" aria-hidden="true">▦</span>
                    <span><small>{t('Niveau')}</small><strong>{trainingLevel}</strong></span>
                  </div>
                </div>
                <div className="training-hero-action">
                  <div>
                    <small>{t('Frais de formation')}</small>
                    <strong>{formatPrice(training.price, locale)}</strong>
                  </div>
                  <a className="button button-orange" href="#inscription">{t('Demander mon inscription')} <span aria-hidden="true">→</span></a>
                </div>
              </div>
            </section>

            <div className="training-detail-content">
              <section className="training-description-card" aria-labelledby="training-description-title">
                <p className="eyebrow">{t('LE PROGRAMME')}</p>
                <h2 id="training-description-title">{t('À propos de cette formation')}</h2>
                <p className="training-description-copy">
                  {trainingDescription || t('Contactez notre équipe pour obtenir plus de détails sur le programme et les objectifs de cette formation.')}
                </p>
                <div className="training-description-note">
                  <span aria-hidden="true">✓</span>
                  <p>{t('Un membre de notre équipe vous contactera pour répondre à vos questions et vous guider dans la suite de votre inscription.')}</p>
                </div>
              </section>

              <aside className="training-registration-card" id="inscription" aria-labelledby="registration-title">
                <div className="training-registration-heading">
                  <p className="eyebrow">{t('VOTRE PROCHAINE ÉTAPE')}</p>
                  <h2 id="registration-title">{t('Réserver ma place')}</h2>
                  <p>{t('Renseignez vos coordonnées. Notre équipe vous recontactera rapidement.')}</p>
                </div>
                <form className="training-registration-form" onSubmit={submitRegistration}>
                  {registrationError && <p className="catalog-alert" role="alert">{registrationError}</p>}
                  {registrationMessage && <p className="training-registration-success" role="status">{registrationMessage}</p>}
                  <label>
                    <span>{t('Nom complet')} <i>*</i></span>
                    <input required minLength={2} maxLength={120} autoComplete="name" placeholder={t('Ex. Aissatou Diallo')} value={name} onChange={(event) => setName(event.currentTarget.value)} />
                  </label>
                  <label>
                    <span>{t('Adresse e-mail')} <i>*</i></span>
                    <input required type="email" maxLength={180} autoComplete="email" placeholder={t('vous@exemple.com')} value={email} onChange={(event) => setEmail(event.currentTarget.value)} />
                  </label>
                  <label>
                    <span>{t('Téléphone')} <i>*</i></span>
                    <input required type="tel" minLength={7} maxLength={30} autoComplete="tel" placeholder="+224 6XX XX XX XX" value={phone} onChange={(event) => setPhone(event.currentTarget.value)} />
                  </label>
                  <button className="button button-orange" type="submit" disabled={submitting}>
                    {submitting ? t('Envoi en cours…') : t('Envoyer ma demande')}
                    {!submitting && <span aria-hidden="true">→</span>}
                  </button>
                  <p className="training-form-privacy">{t('En envoyant ce formulaire, vous acceptez d’être recontacté au sujet de cette formation.')}</p>
                </form>
              </aside>
            </div>
          </div>
        )}
      </main>
    </>
  )
}

export default StorefrontTrainingDetailPage
