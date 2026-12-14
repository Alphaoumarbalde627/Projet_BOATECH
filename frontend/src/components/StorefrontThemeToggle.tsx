import { useStorefrontTheme } from './StorefrontThemeContext'
import { useLanguage } from '../contexts/LanguageContext'

function StorefrontThemeToggle() {
  const { theme, toggleTheme } = useStorefrontTheme()
  const { t } = useLanguage()
  const nextTheme = theme === 'light' ? t('Sombre') : t('Clair')
  const accessibleLabel = t('Activer le mode {theme}', { theme: nextTheme.toLowerCase() })

  return (
    <button
      className="storefront-theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-label={accessibleLabel}
      title={accessibleLabel}
    >
      <span aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span>
      <span className="storefront-theme-toggle-label">{nextTheme}</span>
    </button>
  )
}

export default StorefrontThemeToggle
