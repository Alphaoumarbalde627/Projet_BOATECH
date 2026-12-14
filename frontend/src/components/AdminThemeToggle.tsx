import { useAdminTheme } from './AdminThemeContext'

function AdminThemeToggle() {
  const { theme, toggleTheme } = useAdminTheme()
  const nextTheme = theme === 'light' ? 'sombre' : 'clair'

  return (
    <button
      className="admin-theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-pressed={theme === 'dark'}
      aria-label={`Activer le mode ${nextTheme}`}
      title={`Activer le mode ${nextTheme}`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        {theme === 'light'
          ? <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z" />
          : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>}
      </svg>
      <span>Passer au mode {theme === 'light' ? 'sombre' : 'clair'}</span>
    </button>
  )
}

export default AdminThemeToggle
