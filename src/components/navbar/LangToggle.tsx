import { useLanguage } from '../../context/LanguageContext'

export default function LangToggle() {
  const { language, setLanguage } = useLanguage()
  const next = language === 'sv' ? 'en' : 'sv'
  const label = next === 'en' ? 'Switch to English' : 'Byt till svenska'
  return (
    <button
      type="button"
      className="portfolio-language-button"
      onClick={() => setLanguage(next)}
      aria-label={label}
      title={label}
    >
      {language === 'sv' ? '🇬🇧' : '🇸🇪'}
    </button>
  )
}
