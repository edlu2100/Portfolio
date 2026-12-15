import { createRoot } from 'react-dom/client'
import { ThemeProvider } from '../context/ThemeContext'
import { LanguageProvider, useLanguage } from '../context/LanguageContext'
import { MountainMusic } from './Music'
import MountainPage from './MountainPage'
import './mountain.css'

function Mountain() {
  const { language } = useLanguage()
  return <MountainMusic language={language}><MountainPage /></MountainMusic>
}

createRoot(document.getElementById('root')!).render(<ThemeProvider><LanguageProvider><Mountain /></LanguageProvider></ThemeProvider>)
