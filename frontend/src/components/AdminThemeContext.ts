import { createContext, useContext } from 'react'

export type AdminTheme = 'light' | 'dark'

interface AdminThemeContextValue {
  theme: AdminTheme
  toggleTheme: () => void
}

export const AdminThemeContext = createContext<AdminThemeContextValue | null>(null)

export function useAdminTheme(): AdminThemeContextValue {
  const context = useContext(AdminThemeContext)
  if (!context) {
    throw new Error('useAdminTheme doit être utilisé dans AdminLayout.')
  }

  return context
}
