import { createContext, useContext } from 'react'

export type Language = 'fr' | 'en'
export type TranslationValues = Record<string, string | number>

interface LanguageContextValue {
  language: Language
  locale: string
  setLanguage: (language: Language) => void
  t: (message: string, values?: TranslationValues) => string
}

export const LanguageContext = createContext<LanguageContextValue | null>(null)

export function localizeText(
  french: string | null | undefined,
  english: string | null | undefined,
  language: Language,
): string {
  return language === 'en' && english?.trim() ? english : french ?? ''
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider')

  return context
}
