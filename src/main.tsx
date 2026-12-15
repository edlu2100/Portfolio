import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Welcome from './Welcome'
import { LanguageProvider } from './context/LanguageContext'
import { ThemeProvider } from './context/ThemeContext'
import './index.css'
import './welcome.css'

const root = createRoot(document.getElementById('root')!)
const classic = new URLSearchParams(location.search).get('view') === 'classic'

if (classic) {
  void import('./App').then(({ default: App }) => root.render(<StrictMode><App /></StrictMode>))
} else {
  root.render(<StrictMode><ThemeProvider><LanguageProvider><Welcome /></LanguageProvider></ThemeProvider></StrictMode>)
}
