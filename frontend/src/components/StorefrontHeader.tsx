import { Link } from 'react-router-dom'
import boaTechLogo from '../assets/logo.jpeg'
import StorefrontThemeToggle from './StorefrontThemeToggle'
import { useCart } from '../contexts/useCart'
import { useLanguage } from '../contexts/LanguageContext'
import LanguageSwitcher from './LanguageSwitcher'

interface StorefrontHeaderProps {
  activePage?: 'home' | 'shop' | 'trainings'
}

function StorefrontHeader({ activePage }: StorefrontHeaderProps) {
  const { itemCount } = useCart()
  const { t } = useLanguage()

  return (
    <>
      <div className="topbar">
        <div className="topbar-inner">
          <span>{t('Livraison disponible à Conakry et dans toutes les régions de Guinée')}</span>
          <div className="topbar-contact">
            <a href="tel:+224624000000">+224 624 89 57 07</a>
            <a href="mailto:contact@boatech.gn">boatech38@gmail.com</a>
          </div>
        </div>
      </div>
      <header className="site-header">
        <Link className="brand" to="/" aria-label={t('BOA TECH, accueil')}>
          <img className="brand-logo" src={boaTechLogo} alt="BOA Tech" />
        </Link>
        <nav className="main-nav" aria-label={t('Navigation principale')}>
          <Link className={activePage === 'home' ? 'active' : ''} to="/">{t('Accueil')}</Link>
          <Link className={activePage === 'shop' ? 'active' : ''} to="/#produits">{t('Boutique')}</Link>
          <Link className={activePage === 'trainings' ? 'active' : ''} to="/formations">{t('Formations')}</Link>
          <a href="/#services">{t('Services')}</a>
          <a href="/#engagements">{t('À propos')}</a>
          <a href="/#temoignages">{t('Témoignages')}</a>
          <a href="/#contact">{t('Contact')}</a>
        </nav>
        <div className="header-actions">
          <LanguageSwitcher />
          <StorefrontThemeToggle />
          <Link className="icon-button cart-icon" to="/panier" aria-label={t('Panier, {count} article{plural}', { count: itemCount, plural: itemCount === 1 ? '' : 's' })}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 4h2l2.2 11.1a2 2 0 002 1.6h8.5a2 2 0 002-1.6L21 8H6" />
              <circle cx="10" cy="20" r="1" />
              <circle cx="18" cy="20" r="1" />
            </svg>
            {itemCount > 0 && <span>{itemCount}</span>}
          </Link>
          <Link className="button button-orange header-login" to="/login">{t('Se connecter')}</Link>
          <Link className="button button-orange header-cta" to="/boutique">{t('Voir la boutique')}</Link>
        </div>
      </header>
    </>
  )
}

export default StorefrontHeader
