import boaTechLogo from '../assets/logo.jpeg'
import { Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import LanguageSwitcher from '../components/LanguageSwitcher'

function RegisterPage() {
  const { t } = useLanguage()

  return (
    <section className="auth-card" aria-labelledby="register-title">
      <div className="auth-language-switcher"><LanguageSwitcher /></div>
      <Link className="auth-brand" to="/" aria-label={t('BOA TECH, accueil')}>
        <img src={boaTechLogo} alt="BOA Tech" />
      </Link>
      <p className="eyebrow">{t('Espace client')}</p>
      <h1 id="register-title">{t('Créer un compte')}</h1>
      <p className="auth-description">
        {t('La création de compte sera disponible dans une prochaine étape.')}
      </p>
      <Link className="button button-orange auth-submit" to="/login">
        {t('Aller à la connexion')}
      </Link>
      <Link className="auth-back-link" to="/">
        {t('Retour à l’accueil')}
      </Link>
    </section>
  )
}

export default RegisterPage
