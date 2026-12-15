import { FiArrowRight, FiMap, FiCompass } from 'react-icons/fi'
import PortfolioHeader from './components/navbar/PortfolioHeader'
import { useLanguage } from './context/LanguageContext'

export default function Welcome() {
  const { language } = useLanguage()
  const sv = language === 'sv'
  const classic = new URLSearchParams({ view: 'classic', ...(sv ? { lang: 'sv' } : {}) }).toString()
  const choices = [
    { href: `/?${classic}`, label: sv ? 'Den klassiska' : 'The Classic', Icon: FiCompass },
    { href: `/berget/${sv ? '?lang=sv' : ''}`, label: sv ? 'Den roliga sidan' : 'The Fun Design', Icon: FiMap },
  ]

  return (
    <main className="welcome-page" lang={language}>
      <header className="welcome-header">
        <PortfolioHeader homeHref={sv ? '/?lang=sv' : '/'} />
      </header>

      <section className="welcome-content" aria-labelledby="welcome-title">
        <div className="welcome-intro">
          <h1 id="welcome-title"><span className="welcome-roll-line"><span className="welcome-roll-text welcome-roll-text--title">{sv ? 'Välkommen till min portfolio.' : 'Welcome to my portfolio.'}</span></span></h1>
          <p><span className="welcome-roll-line"><span className="welcome-roll-text welcome-roll-text--subtitle">{sv ? 'Välj hur du vill uppleva den.' : 'Choose how you’d like to experience it.'}</span></span></p>
        </div>

        <nav className="welcome-choices" aria-label={sv ? 'Portfoliovarianter' : 'Portfolio options'}>
          {choices.map(({ href, label, Icon }) => (
            <a className="welcome-card" href={href} key={href}>
              <span className="welcome-card-icon"><Icon aria-hidden="true" /></span>
              <span className="welcome-card-copy">{label}</span>
              <FiArrowRight className="welcome-card-arrow" aria-hidden="true" />
            </a>
          ))}
        </nav>
      </section>
    </main>
  )
}
