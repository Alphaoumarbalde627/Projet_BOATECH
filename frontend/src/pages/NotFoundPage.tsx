import { Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import LanguageSwitcher from '../components/LanguageSwitcher'

function NotFoundPage() {
  const { t } = useLanguage()

  return (
    <main className="not-found-page">
      <LanguageSwitcher />
      <p className="eyebrow">{t('Erreur 404')}</p>
      <h1>{t('Page introuvable')}</h1>
      <Link className="button button-orange" to="/">
        {t('Retour à l’accueil')}
      </Link>
    </main>
  )
}

export default NotFoundPage
