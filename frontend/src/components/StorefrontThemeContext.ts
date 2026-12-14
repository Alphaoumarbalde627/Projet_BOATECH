import { createContext, useContext } from 'react'

export type StorefrontTheme = 'light' | 'dark'
export interface ThemeContextValue {
  theme: StorefrontTheme
  toggleTheme: () => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

export function useStorefrontTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useStorefrontTheme doit être utilisé dans StorefrontLayout.')
  }

  return context
}
