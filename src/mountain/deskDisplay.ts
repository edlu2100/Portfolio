import type { Language } from '../context/LanguageContext'

export const desktopScale = 0.8

export function formatDeskClock(now: Date, language: Language, timeZone = 'Europe/Stockholm') {
  const locale = language === 'sv' ? 'sv-SE' : 'en-GB'
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone }).format(now)
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone }).format(now)
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone }).format(now)
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', timeZone }).format(now)
  const month = new Intl.DateTimeFormat(locale, { month: 'long', timeZone }).format(now)
  return { time, date, weekday, day, month }
}
