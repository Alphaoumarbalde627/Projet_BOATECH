import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AdminThemeContext, type AdminTheme } from '../components/AdminThemeContext'

function AdminLayout() {
  const [theme, setTheme] = useState<AdminTheme>(() =>
    window.localStorage.getItem('boa-admin-theme') === 'dark' ? 'dark' : 'light',
  )

  useEffect(() => {
    window.localStorage.setItem('boa-admin-theme', theme)
  }, [theme])

  const value = {
    theme,
    toggleTheme: () => setTheme((currentTheme) => currentTheme === 'light' ? 'dark' : 'light'),
  }

  return (
    <AdminThemeContext.Provider value={value}>
      <div className="admin-page" data-theme={theme}>
        <Outlet />
      </div>
    </AdminThemeContext.Provider>
  )
}

export default AdminLayout
