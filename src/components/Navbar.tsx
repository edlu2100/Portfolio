import { useState, useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext'
import MobileMenu from './navbar/MobileMenu'
import PortfolioHeader from './navbar/PortfolioHeader'

export default function Navbar() {
  const { t } = useLanguage()
  const navLinks = t.nav.links
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('')

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20)
      const ids = navLinks.filter(link => link.href.startsWith('#')).map(link => link.href.slice(1))
      for (let i = ids.length - 1; i >= 0; i--) {
        const el = document.getElementById(ids[i])
        if (el && el.getBoundingClientRect().top <= 120) { setActiveSection(ids[i]); return }
      }
      setActiveSection('')
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [navLinks])

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  return (
    <>
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
        transition: 'background-color 0.5s ease, box-shadow 0.5s ease',
        backgroundColor: scrolled ? 'var(--navbar-bg)' : 'transparent',
        backdropFilter: scrolled ? 'blur(20px)' : 'none',
        WebkitBackdropFilter: scrolled ? 'blur(20px)' : 'none',
        boxShadow: scrolled ? '0 1px 0 var(--color-border)' : 'none',
      }}>
        <PortfolioHeader homeHref="#">
          {/* Desktop nav */}
          <ul className="hidden lg:flex items-center gap-5 xl:gap-8">
            {navLinks.map(link => {
              const isActive = link.href === `#${activeSection}`
              const isMountain = link.href.startsWith('/berget/')
              return (
                <li key={link.href}>
                  <a href={link.href} className={`relative tracking-wide transition-colors duration-300 ${isMountain ? 'text-accent hover:text-text' : isActive ? 'text-text' : 'text-text-text hover:text-text'}`}>
                    {link.label}
                    <span className={`absolute -bottom-1 left-0 h-px bg-primary transition-all duration-300 ${isActive ? 'w-full' : 'w-0'}`} />
                  </a>
                </li>
              )
            })}
          </ul>

          {/* Hamburger */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            type="button"
            className="lg:hidden w-11 h-11 flex items-center justify-center"
            style={{ zIndex: 200 }}
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobileOpen}
          >
            <div className="relative w-6 h-5">
              <span style={{ position: 'absolute', left: 0, height: '1.5px', width: '24px', borderRadius: '99px', backgroundColor: 'var(--color-text)', top: mobileOpen ? '9px' : '0px', transform: mobileOpen ? 'rotate(45deg)' : 'rotate(0deg)', transition: 'top 0.3s ease, transform 0.3s ease 0.15s' }} />
              <span style={{ position: 'absolute', left: 0, top: '9px', height: '1.5px', width: mobileOpen ? '0px' : '16px', borderRadius: '99px', backgroundColor: 'var(--color-text)', opacity: mobileOpen ? 0 : 1, transition: 'width 0.2s ease, opacity 0.2s ease' }} />
              <span style={{ position: 'absolute', left: 0, height: '1.5px', width: mobileOpen ? '24px' : '20px', borderRadius: '99px', backgroundColor: 'var(--color-text)', top: mobileOpen ? '9px' : '18px', transform: mobileOpen ? 'rotate(-45deg)' : 'rotate(0deg)', transition: 'top 0.3s ease, transform 0.3s ease 0.15s, width 0.2s ease' }} />
            </div>
          </button>
        </PortfolioHeader>
      </nav>

      <MobileMenu open={mobileOpen} activeSection={activeSection} onClose={() => setMobileOpen(false)} />
    </>
  )
}
