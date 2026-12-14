import { useEffect, useState, type ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import { ThemeContext, type StorefrontTheme } from './StorefrontThemeContext'

function getSavedTheme(): StorefrontTheme {
  return window.localStorage.getItem('boa-storefront-theme') === 'dark' ? 'dark' : 'light'
}

function StorefrontLayout({ children }: { children?: ReactNode }) {
  const [theme, setTheme] = useState<StorefrontTheme>(getSavedTheme)

  useEffect(() => {
    window.localStorage.setItem('boa-storefront-theme', theme)
  }, [theme])

  const value = {
    theme,
    toggleTheme: () => setTheme((currentTheme) => currentTheme === 'light' ? 'dark' : 'light'),
  }

  return (
    <ThemeContext.Provider value={value}>
      <div className="storefront-theme" data-theme={theme}>
        {children ?? <Outlet />}
      </div>
    </ThemeContext.Provider>
  )
}

export default StorefrontLayout
