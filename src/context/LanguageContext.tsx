import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { translations } from '../i18n/translations'

export type Language = 'sv' | 'en'

interface LanguageContextType {
  language: Language
  setLanguage: (lang: Language) => void
  t: (typeof translations)['sv']
}

const LanguageContext = createContext<LanguageContextType | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const selected = new URLSearchParams(window.location.search).get('lang')
    return selected === 'sv' ? 'sv' : 'en'
  })
  useEffect(() => {
    document.documentElement.lang = language
    const url = new URL(location.href)
    if (language === 'sv') url.searchParams.set('lang', 'sv')
    else url.searchParams.delete('lang')
    if (url.href !== location.href) history.replaceState(history.state, '', url.href)
  }, [language])

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: translations[language] }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider')
  return ctx
}
