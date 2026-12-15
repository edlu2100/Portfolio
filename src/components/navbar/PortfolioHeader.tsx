import type { ReactNode } from 'react'
import LangToggle from './LangToggle'
import ThemeToggle from './ThemeToggle'

export default function PortfolioHeader({ homeHref, children }: { homeHref: string; children?: ReactNode }) {
  return (
    <div className="portfolio-header-row">
      <a className="portfolio-wordmark" href={homeHref}>Edwin Lundbäck</a>
      <div className="portfolio-header-actions">
        {children}
        <div className="portfolio-header-preferences">
          <LangToggle />
          <ThemeToggle />
        </div>
      </div>
    </div>
  )
}
