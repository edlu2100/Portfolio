import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { FiArrowLeft, FiArrowUpRight, FiCheck, FiClock, FiDownload, FiFileText, FiFolder, FiGlobe, FiGrid, FiImage, FiList, FiMaximize2, FiMinimize2, FiMinus, FiSave, FiShare, FiX } from 'react-icons/fi'
import { FaGithub, FaLinkedin, FaSpotify } from 'react-icons/fa'
import { LuMountainSnow } from 'react-icons/lu'
import type { Language } from '../context/LanguageContext'
import { translations } from '../i18n/translations'
import { desktopScale, formatDeskClock } from './deskDisplay'
import { DeskAbout, DeskLibrary } from './DeskLibrary'
import { DeskBrowser, linkedInPage, type DeskPage } from './DeskBrowser'
import { DeskCalendar, DeskSpotify, DeskWeather, DeskWorldClock } from './DeskUtilities'
import { DeskContacts, DeskMail, DeskMessages } from './DeskContact'

export const resumePath = (language: Language) => language === 'sv' ? '/Edwin_Lundback_SV_26_CV.pdf' : '/Edwin_Lundback_ENG_26.pdf'

export function ResumeViewer({ language, heading = true, onBack }: { language: Language; heading?: boolean; onBack?: () => void }) {
  const [large, setLarge] = useState(false)
  const [shareStatus, setShareStatus] = useState<'copied' | 'open' | null>(null)
  const sv = language === 'sv'
  const path = resumePath(language)
  const filename = path.slice(1)
  async function share() {
    try {
      const url = new URL(path, location.origin).href
      if (navigator.share) await navigator.share({ title: filename, url })
      else {
        await navigator.clipboard.writeText(url)
        setShareStatus('copied')
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) setShareStatus('open')
    }
  }
  async function save() {
    type Picker = (options: { suggestedName: string }) => Promise<{ createWritable: () => Promise<{ write: (data: Blob) => Promise<void>; close: () => Promise<void> }> }>
    const picker = (window as Window & { showSaveFilePicker?: Picker }).showSaveFilePicker
    if (picker) {
      try {
        const handle = await picker.call(window, { suggestedName: filename })
        const pdf = await fetch(path)
        if (!pdf.ok) throw new Error('PDF')
        const output = await handle.createWritable()
        await output.write(await pdf.blob())
        await output.close()
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    const link = document.createElement('a')
    link.href = path
    link.download = filename
    link.click()
  }
  return <section className="desk-cv" aria-label="CV">
    <header className="desk-pdf-toolbar">
      {heading && <h2 id="world-dialog-title" title={filename}>{filename}</h2>}
      <nav className="desk-file-actions" aria-label={sv ? 'PDF-verktyg' : 'PDF tools'}>
        {onBack && <button type="button" onClick={onBack}><FiArrowLeft />Finder</button>}
        <button type="button" aria-pressed={large} onClick={() => setLarge(value => !value)} title={large ? (sv ? 'Anpassa sidan' : 'Fit page') : (sv ? 'Förstora sidan' : 'Enlarge page')}>{large ? <FiMinimize2 /> : <FiMaximize2 />}</button>
        <a href={path} download={filename} title={sv ? 'Ladda ner PDF' : 'Download PDF'} aria-label={sv ? 'Ladda ner PDF' : 'Download PDF'}><FiDownload /></a>
        <button type="button" onClick={share} title={sv ? 'Dela PDF' : 'Share PDF'} aria-label={sv ? 'Dela PDF' : 'Share PDF'}>{shareStatus === 'copied' ? <FiCheck /> : <FiShare />}</button>
        <button type="button" onClick={save}><FiSave />{sv ? 'Spara' : 'Save'}</button>
        <a href={path} target="_blank" rel="noreferrer">{sv ? 'Öppna PDF' : 'Open PDF'}<FiArrowUpRight /></a>
      </nav>
    </header>
    {shareStatus === 'copied' && <span className="desk-pdf-status" role="status">{sv ? 'Länken kopierades.' : 'Link copied.'}</span>}
    {shareStatus === 'open' && <input className="desk-pdf-status" readOnly aria-label={sv ? 'Länk till PDF' : 'PDF link'} value={new URL(path, location.origin).href} onFocus={event => event.currentTarget.select()} />}
    <div tabIndex={0} className={large ? 'desk-cv-page desk-cv-page--large' : 'desk-cv-page'}>
      <img src={`/berget-cv-${language}.webp`} width={2280} height={2950} alt={sv ? 'Edwin Lundbäcks CV. Öppna PDF-filen för den tillgängliga dokumentversionen.' : 'Edwin Lundbäck’s resumé. Open the PDF for the accessible document version.'} />
    </div>
  </section>
}

type DeskApp = 'projects' | 'cv' | 'browser' | 'messages' | 'mail' | 'contacts' | 'spotify' | 'calendar' | 'clock' | 'weather' | 'media' | 'about'

export function PdfIcon() {
  return <svg className="desk-pdf-icon" viewBox="0 0 32 36" aria-hidden="true">
    <path d="M7 1h13l9 9v21a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4Z" fill="#fff7f4" stroke="#ddaba8" />
    <path d="M20 1v6a3 3 0 0 0 3 3h6" fill="#efd5ce" />
    <path d="M8 11h7m-7 4h15" stroke="#d7a29c" strokeWidth="1.5" strokeLinecap="round" />
    <rect x="4" y="19" width="24" height="11" rx="2" fill="#b73146" />
    <path d="M8.2 27.1v-5.3h2.6a1.35 1.35 0 0 1 0 2.7H8.2m7.1 2.6v-5.3h1.7a2.65 2.65 0 1 1 0 5.3h-1.7m7.4 0v-5.3h3.1m-3.1 2.5h2.6"
      fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

function DeskIcon({ kind }: { kind: DeskApp | 'github' | 'portfolio' | 'linkedin' }) {
  const marks: Record<typeof kind, ReactNode> = {
    projects: null,
    cv: <PdfIcon />,
    github: <FaGithub />,
    portfolio: <img src="/favicon-96.png" alt="" />,
    browser: <FiGlobe />,
    messages: <img src="/hemmet/ikoner/messages.png" alt="" />,
    mail: <img src="/hemmet/ikoner/mail.png" alt="" />,
    contacts: <img src="/hemmet/ikoner/contacts.png" alt="" />,
    linkedin: <FaLinkedin />,
    media: <FiImage />,
    about: <FiFolder />,
    spotify: <FaSpotify />,
    calendar: null,
    clock: <FiClock />,
    weather: <img src="/hemmet/ikoner/weather.png" alt="" />,
  }
  return <span className={`desk-icon desk-icon--${kind}`} aria-hidden="true">{marks[kind]}</span>
}

function useDeskClock(language: Language) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(timer)
  }, [])
  return formatDeskClock(now, language)
}

function desktopPoint(event: PointerEvent, desktop: HTMLElement) {
  const surface = desktop.parentElement!
  const transform = getComputedStyle(surface).transform
  if (transform === 'none') {
    const bounds = desktop.getBoundingClientRect()
    return { x: (event.clientX - bounds.left) / desktopScale, y: (event.clientY - bounds.top) / desktopScale }
  }
  // Pointer events are in viewport pixels while the window uses monitor coordinates.
  const point = new DOMMatrix(transform).inverse().transformPoint(new DOMPoint(event.clientX, event.clientY))
  return { x: point.x / (point.w * desktopScale), y: point.y / (point.w * desktopScale) }
}

const resizeEdges = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const
type ResizeEdge = typeof resizeEdges[number]
type WindowRect = { x: number; y: number; width: number; height: number }
type WindowBounds = ReturnType<typeof windowBounds>

const clamp = (value: number, lower: number, upper: number) => Math.min(upper, Math.max(lower, value))
function windowBounds(desktop: HTMLElement) {
  const left = 4, top = desktop.querySelector('header')?.offsetHeight ?? 27
  const right = desktop.clientWidth - 4, bottom = desktop.clientHeight - 49
  return { left, top, right, bottom, minWidth: Math.min(325, right - left), minHeight: Math.min(230, bottom - top) }
}

function measuredWindow(panel: HTMLElement): WindowRect {
  return { x: panel.offsetLeft, y: panel.offsetTop, width: panel.offsetWidth, height: panel.offsetHeight }
}

function resizedWindow(rect: WindowRect, edge: ResizeEdge, dx: number, dy: number, bounds: WindowBounds): WindowRect {
  const right = rect.x + rect.width, bottom = rect.y + rect.height
  const x = edge.includes('w') ? clamp(rect.x + dx, bounds.left, right - bounds.minWidth) : rect.x
  const y = edge.includes('n') ? clamp(rect.y + dy, bounds.top, bottom - bounds.minHeight) : rect.y
  const nextRight = edge.includes('e') ? clamp(right + dx, x + bounds.minWidth, bounds.right) : right
  const nextBottom = edge.includes('s') ? clamp(bottom + dy, y + bounds.minHeight, bounds.bottom) : bottom
  return { x, y, width: nextRight - x, height: nextBottom - y }
}

function magnifyDock(event: PointerEvent<HTMLElement>, desktop: HTMLElement) {
  if (event.pointerType !== 'mouse') return
  const dock = event.currentTarget
  const pointer = desktopPoint(event, desktop)
  const icons = Array.from(dock.children).filter((child): child is HTMLElement => child instanceof HTMLElement)
  const distances = icons.map(icon => dock.offsetLeft - dock.offsetWidth / 2 + icon.offsetLeft + icon.offsetWidth / 2 - pointer.x)
  const scales = icons.map((icon, index) => {
    const distance = Math.abs(distances[index]) / icon.offsetWidth
    return 1 + 0.72 * Math.max(0, 1 - (distance / 2.45) ** 2) ** 2
  })
  const growth = icons.map((icon, index) => (scales[index] - 1) * icon.offsetWidth)
  const total = growth.reduce((sum, width) => sum + width, 0)
  let shift = -total / 2
  icons.forEach((icon, index) => {
    icon.style.setProperty('--dock-scale', scales[index].toFixed(3))
    icon.style.setProperty('--dock-shift', `${shift + growth[index] / 2}px`)
    icon.style.setProperty('--dock-rise', `${(1 - scales[index]) * 13}px`)
    shift += growth[index]
  })
  dock.style.setProperty('--dock-growth', `${total / 2}px`)
}

function resetDock(dock: HTMLElement) {
  for (const child of dock.children) {
    if (!(child instanceof HTMLElement)) continue
    for (const prop of ['--dock-scale', '--dock-shift', '--dock-rise']) child.style.removeProperty(prop)
  }
  dock.style.removeProperty('--dock-growth')
}

export function MacDesk({ language, compact = false }: { language: Language; compact?: boolean }) {
  const [app, setApp] = useState<DeskApp | null>(null)
  const [maximized, setMaximized] = useState(false)
  const [minimized, setMinimized] = useState(false)
  const [menu, setMenu] = useState<'file' | 'window' | null>(null)
  const [windowRect, setWindowRect] = useState<WindowRect | null>(null)
  const [resizing, setResizing] = useState(false)
  const [projectIndex, setProjectIndex] = useState<number | null>(null)
  const [fileLayout, setFileLayout] = useState<'grid' | 'list'>('grid')
  const [webHistory, setWebHistory] = useState<{ pages: DeskPage[]; index: number }>({ pages: [], index: -1 })
  const desktopRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; rect: WindowRect } | null>(null)
  const resizeDrag = useRef<{ id: number; x: number; y: number; rect: WindowRect; edge: ResizeEdge } | null>(null)
  const fileMenu = useRef<HTMLButtonElement>(null)
  const windowMenu = useRef<HTMLButtonElement>(null)
  const launcher = useRef<HTMLElement | null>(null)
  const windowTitle = useRef<HTMLHeadingElement>(null)
  const windowBody = useRef<HTMLDivElement>(null)
  const projectFiles = useRef(new Map<number, HTMLButtonElement>())
  const lastFile = useRef<number | null>(null)
  const [finderOrigin, setFinderOrigin] = useState<{ index: number | null } | null>(null)
  const data = translations[language]
  const project = projectIndex === null ? null : data.projects.items[projectIndex]
  const sv = language === 'sv'
  const portfolio = new URL(sv ? '/?lang=sv' : '/', location.origin).href
  const github = 'https://github.com/edlu2100'
  const desktop = sv ? 'Skrivbord' : 'Desktop'
  const projectLabel = sv ? 'Projekt' : 'Projects'
  const webPage = webHistory.pages[webHistory.index]
  const browserLabel = sv ? 'Webbläsare' : 'Browser'
  const clockLabel = sv ? 'Världsklocka' : 'World clock'
  const calendarLabel = sv ? 'Kalender' : 'Calendar'
  const apps = {
    projects: projectLabel, cv: 'CV.pdf', browser: browserLabel,
    messages: sv ? 'Meddelanden' : 'Messages', mail: sv ? 'E-post' : 'Mail', contacts: sv ? 'Kontakter' : 'Contacts', spotify: 'Spotify',
    media: sv ? 'Skidmedia' : 'Ski Media', about: sv ? 'Om mig' : 'About',
    calendar: calendarLabel, clock: clockLabel, weather: sv ? 'Väder' : 'Weather',
  }
  const appTitle = app === 'cv' ? resumePath(language).slice(1) : app === 'browser' ? webPage?.title ?? browserLabel : app === 'projects' ? project?.title ?? 'Finder' : app ? apps[app] : desktop
  const activeWindow = Boolean(app && !minimized)
  const activeName = activeWindow && app ? (app === 'projects' ? 'Finder' : apps[app]) : desktop
  const { date, time, weekday, day, month } = useDeskClock(language)
  const titleClose = sv ? 'Stäng fönstret' : 'Close window'
  const titleMinimize = sv ? 'Minimera fönstret' : 'Minimize window'
  const titleRestore = sv ? 'Återställ fönstret' : 'Restore window'
  const titleMaximize = maximized ? titleRestore : sv ? 'Maximera fönstret' : 'Maximize window'

  useEffect(() => {
    if (!app) return
    if (windowBody.current) windowBody.current.scrollTop = 0
    const previousFile = app === 'projects' && projectIndex === null && lastFile.current !== null
      ? projectFiles.current.get(lastFile.current) : undefined
    lastFile.current = null
    const focusTarget = previousFile ?? windowTitle.current
    focusTarget?.focus({ preventScroll: true })
  }, [app, projectIndex])

  useEffect(() => {
    const desktop = desktopRef.current
    if (!desktop) return
    const observer = new ResizeObserver(() => {
      if (!desktop.clientWidth || !desktop.clientHeight) return
      const { left, right, top, bottom } = windowBounds(desktop)
      setWindowRect(rect => {
        if (!rect) return rect
        const width = Math.min(rect.width, right - left), height = Math.min(rect.height, bottom - top)
        const x = clamp(rect.x, left, right - width), y = clamp(rect.y, top, bottom - height)
        return x === rect.x && y === rect.y && width === rect.width && height === rect.height ? rect : { x, y, width, height }
      })
    })
    observer.observe(desktop)
    return () => observer.disconnect()
  }, [])

  function openApp(next: DeskApp, button: HTMLElement | null) {
    launcher.current = button
    setMenu(null)
    if (app === next) {
      setMinimized(false)
      requestAnimationFrame(() => windowTitle.current?.focus({ preventScroll: true }))
      return
    }
    setFinderOrigin(app === 'projects' && ['cv', 'browser', 'about', 'media'].includes(next) ? { index: projectIndex } : null)
    setProjectIndex(null)
    setMaximized(false)
    setMinimized(false)
    setWindowRect(null)
    setApp(next)
  }

  function backToFinder() {
    const index = finderOrigin?.index ?? null
    setFinderOrigin(null)
    setProjectIndex(index)
    setWindowRect(null)
    setMaximized(false)
    setMinimized(false)
    setMenu(null)
    setApp('projects')
  }

  function closeApp() {
    if (finderOrigin) {
      backToFinder()
      return
    }
    setWindowRect(null)
    setApp(null)
    setMaximized(false)
    setMinimized(false)
    setMenu(null)
    setProjectIndex(null)
    launcher.current?.focus({ preventScroll: true })
  }

  function visitWeb(page: DeskPage) {
    setWebHistory(current => {
      if (current.pages[current.index]?.href === page.href) return current
      return { pages: [...current.pages.slice(0, current.index + 1), page], index: current.index + 1 }
    })
  }

  function openWebsite(page: DeskPage, button: HTMLButtonElement) {
    visitWeb(page)
    openApp('browser', button)
  }

  function goWeb(delta: number) {
    setWebHistory(current => ({ ...current, index: Math.max(0, Math.min(current.pages.length - 1, current.index + delta)) }))
  }

  function showProjectFiles() {
    lastFile.current = projectIndex
    setProjectIndex(null)
  }

  function minimize() {
    setMinimized(true)
    setMenu(null)
    requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }))
  }

  function toggleMaximized() {
    setMaximized(value => !value)
    setMenu(null)
  }

  function startWindowDrag(event: PointerEvent<HTMLElement>) {
    const desktop = desktopRef.current
    const panel = panelRef.current
    if (compact || !desktop || !panel || maximized || event.button !== 0 || (event.target as Element).closest('button')) return
    const pointer = desktopPoint(event, desktop)
    drag.current = { id: event.pointerId, ...pointer, rect: measuredWindow(panel) }
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }

  function moveWindow(event: PointerEvent<HTMLElement>) {
    const desktop = desktopRef.current
    const start = drag.current
    if (!desktop || !start || start.id !== event.pointerId) return
    const pointer = desktopPoint(event, desktop)
    const { left, right, top, bottom } = windowBounds(desktop)
    setWindowRect({
      ...start.rect,
      x: clamp(start.rect.x + pointer.x - start.x, left, right - start.rect.width),
      y: clamp(start.rect.y + pointer.y - start.y, top, bottom - start.rect.height),
    })
  }

  function startWindowResize(event: PointerEvent<HTMLButtonElement>, edge: ResizeEdge) {
    const desktop = desktopRef.current
    const panel = panelRef.current
    if (!desktop || !panel || maximized || event.button !== 0) return
    const pointer = desktopPoint(event, desktop)
    resizeDrag.current = { id: event.pointerId, ...pointer, rect: measuredWindow(panel), edge }
    event.currentTarget.setPointerCapture(event.pointerId)
    setResizing(true)
    event.preventDefault()
  }

  function resizeWindow(event: PointerEvent<HTMLButtonElement>) {
    const start = resizeDrag.current
    const desktop = desktopRef.current
    if (!start || !desktop || start.id !== event.pointerId) return
    const pointer = desktopPoint(event, desktop)
    setWindowRect(resizedWindow(start.rect, start.edge, pointer.x - start.x, pointer.y - start.y, windowBounds(desktop)))
  }

  function onDesktopKey(event: KeyboardEvent) {
    if (event.key !== 'Escape') return
    if (menu) {
      event.stopPropagation()
      const menuButton = menu === 'file' ? fileMenu : windowMenu
      menuButton.current?.focus()
      setMenu(null)
    } else if (activeWindow) {
      event.stopPropagation()
      if (app === 'projects' && project) showProjectFiles()
      else closeApp()
    }
  }

  return <section className={`desk-desktop${compact ? ' desk-desktop--compact' : ''}`} aria-label={sv ? 'Edwins skrivbord' : 'Edwin’s desktop'} ref={desktopRef}
    style={compact ? undefined : { width: `${100 / desktopScale}%`, height: `${100 / desktopScale}%`, transform: `scale(${desktopScale})` }}
    onKeyDown={onDesktopKey} onPointerDownCapture={event => { if (menu && !(event.target as Element).closest('.desk-menu-group')) setMenu(null) }}>
    <header className="desk-menu">
      <nav className="desk-menubar" aria-label={sv ? 'Menyrad' : 'Menu bar'}>
        <button type="button" className="desk-menu-active" onClick={() => { if (activeWindow) minimize() }} aria-label={sv ? 'Visa skrivbordet' : 'Show desktop'}><LuMountainSnow aria-hidden="true" />{activeName}</button>
        <div className="desk-menu-group">
          <button type="button" aria-expanded={menu === 'file'} aria-controls="desk-file-menu" ref={fileMenu} onClick={() => setMenu(menu === 'file' ? null : 'file')}>{sv ? 'Arkiv' : 'File'}</button>
          {menu === 'file' && <div className="desk-menu-popover" id="desk-file-menu">
            <button type="button" onClick={() => openApp('projects', fileMenu.current)}>{sv ? 'Öppna projekt' : 'Open projects'}</button>
            <button type="button" onClick={() => openApp('cv', fileMenu.current)}>{sv ? 'Öppna CV.pdf' : 'Open CV.pdf'}</button>
          </div>}
        </div>
        <div className="desk-menu-group">
          <button type="button" aria-expanded={menu === 'window'} aria-controls="desk-window-menu" ref={windowMenu} onClick={() => setMenu(menu === 'window' ? null : 'window')}>{sv ? 'Fönster' : 'Window'}</button>
          {menu === 'window' && <div className="desk-menu-popover" id="desk-window-menu">
            <button type="button" disabled={!activeWindow} onClick={minimize}>{titleMinimize}</button>
            {!compact && <button type="button" disabled={!activeWindow} onClick={toggleMaximized}>{titleMaximize}</button>}
            <button type="button" disabled={!app} onClick={closeApp}>{titleClose}</button>
          </div>}
        </div>
      </nav>
      <button className="desk-menu-clock" type="button" aria-label={clockLabel} onClick={event => openApp('clock', event.currentTarget)}><time><span>{date}</span><span>{time}</span></time></button>
    </header>
    <div className="desk-launcher" inert={compact && activeWindow}>
    <div className="desk-widgets">
      <button type="button" className="desk-widget desk-widget--calendar" aria-label={calendarLabel} onClick={event => openApp('calendar', event.currentTarget)}><span>{weekday}</span><strong>{day}</strong><small>{month}</small></button>
      <button type="button" className="desk-widget desk-widget--clock" aria-label={clockLabel} onClick={event => openApp('clock', event.currentTarget)}><span>Stockholm</span><strong>{time}</strong><FiClock aria-hidden="true" /></button>
    </div>
    <nav className="desk-items" aria-label={sv ? 'Filer och genvägar' : 'Files and shortcuts'}>
      <button type="button" onClick={event => openApp('projects', event.currentTarget)} aria-haspopup="dialog"><DeskIcon kind="projects" /><span>{projectLabel}</span></button>
      <button type="button" onClick={event => openApp('cv', event.currentTarget)} aria-haspopup="dialog"><DeskIcon kind="cv" /><span>CV.pdf</span></button>
      <button type="button" onClick={event => openWebsite({ kind: 'github', href: github, title: 'GitHub' }, event.currentTarget)}><DeskIcon kind="github" /><span>GitHub</span></button>
      <button type="button" onClick={event => openWebsite({ kind: 'portfolio', href: portfolio, title: 'Portfolio' }, event.currentTarget)}><DeskIcon kind="portfolio" /><span>Portfolio</span></button>
      {(['messages', 'mail', 'contacts', 'spotify'] as const).map(item =>
        <button key={item} type="button" onClick={event => openApp(item, event.currentTarget)}><DeskIcon kind={item} /><span>{apps[item]}</span></button>
      )}
      <a className="desk-linkedin" href={linkedInPage.href} target="_blank" rel="noreferrer"
        aria-label={sv ? 'Öppna LinkedIn i en ny flik' : 'Open LinkedIn in a new tab'}
        onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          visitWeb(linkedInPage)
          openApp('browser', event.currentTarget)
        }}><DeskIcon kind="linkedin" /><span>LinkedIn</span></a>
    </nav>
    </div>
    {app && <section className={`desk-window desk-window--${app}${maximized ? ' desk-window--maximized' : ''}${resizing ? ' desk-window--resizing' : ''}`} role="dialog" aria-labelledby="desk-app-title" ref={panelRef} hidden={minimized}
      style={!compact && !maximized && windowRect ? { inset: 'auto', top: windowRect.y, left: windowRect.x, width: windowRect.width, height: windowRect.height } : undefined}>
      <header className="desk-window-bar" onPointerDown={startWindowDrag} onPointerMove={moveWindow}
        onLostPointerCapture={() => { drag.current = null }} onDoubleClick={event => { if (!compact && !(event.target as Element).closest('button')) toggleMaximized() }}>
        <div className="desk-window-controls">
          <button type="button" className="desk-window-close" aria-label={titleClose} onClick={closeApp}><FiX /></button>
          <button type="button" className="desk-window-minimize" aria-label={titleMinimize} onClick={minimize}><FiMinus /></button>
          {!compact && <button type="button" className="desk-window-zoom" aria-label={titleMaximize} onClick={toggleMaximized}>
            {maximized ? <FiMinimize2 /> : <FiMaximize2 />}
          </button>}
        </div>
        <h2 id="desk-app-title" ref={windowTitle} tabIndex={-1}>{appTitle}</h2>
      </header>
      <div className="desk-window-content" ref={windowBody}>
        {finderOrigin && app !== 'cv' && <button type="button" className="desk-finder-back" onClick={backToFinder}><FiArrowLeft />Finder</button>}
        {app === 'projects' && !project && <div className="desk-file-browser">
          <aside className="desk-app-sidebar">
            <h3>{sv ? 'Platser' : 'Locations'}</h3>
            <div className="desk-sidebar-active"><FiFolder aria-hidden="true" /><strong>{projectLabel}</strong></div>
            <button type="button" onClick={event => openApp('cv', event.currentTarget)}><FiFileText aria-hidden="true" />CV.pdf</button>
            <button type="button" onClick={event => openApp('about', event.currentTarget)}><FiFolder aria-hidden="true" />{apps.about}</button>
            <button type="button" onClick={event => openApp('media', event.currentTarget)}><FiImage aria-hidden="true" />{apps.media}</button>
          </aside>
          <div className="desk-file-pane">
            <header>
              <span><FiFolder aria-hidden="true" />{projectLabel}</span>
              <div role="group" aria-label={sv ? 'Visningsläge' : 'View mode'}>
                <button type="button" aria-pressed={fileLayout === 'grid'} aria-label={sv ? 'Ikonvy' : 'Icon view'} onClick={() => setFileLayout('grid')}><FiGrid /></button>
                <button type="button" aria-pressed={fileLayout === 'list'} aria-label={sv ? 'Listvy' : 'List view'} onClick={() => setFileLayout('list')}><FiList /></button>
              </div>
            </header>
            <ul className={`desk-project-files desk-project-files--${fileLayout}`} aria-label={sv ? 'Projektfiler' : 'Project files'}>
              {data.projects.items.map((item, index) =>
                <li key={item.id}><button type="button" onClick={() => setProjectIndex(index)} ref={element => {
                  if (element) projectFiles.current.set(index, element)
                  else projectFiles.current.delete(index)
                }}>
                  <span className="desk-project-document" aria-hidden="true">
                    {item.images[0] ? <img src={item.images[0]} alt="" loading="lazy" /> : <FiFileText />}
                  </span>
                  <span>{item.title}</span>
                </button></li>
              )}
            </ul>
            <footer>{data.projects.items.length} {sv ? 'filer' : 'files'}</footer>
          </div>
        </div>}
        {app === 'projects' && project && <article className="desk-project" key={project.id}>
          <button type="button" className="desk-folder-back" onClick={showProjectFiles}><FiArrowLeft />{projectLabel}</button>
          <p>{project.description}</p>
          {project.images[0] && <img src={project.images[0]} alt={project.title} loading="lazy" />}
          <div className="desk-file-actions">
            {project.github && <button type="button" onClick={event => openWebsite({ kind: 'github', href: project.github, title: project.title }, event.currentTarget)}><FaGithub />{data.projects.viewCode}</button>}
            {project.live && <button type="button" onClick={event => openWebsite({
              kind: new URL(project.live).hostname === 'apps.apple.com' ? 'appstore' : 'project',
              href: project.live, title: project.title, description: project.description, image: project.images[0],
            }, event.currentTarget)}>{data.projects.viewLive}<FiArrowUpRight /></button>}
            <button type="button" onClick={event => openWebsite({ kind: 'portfolio', href: `${portfolio}#projekt`, title: projectLabel }, event.currentTarget)}>{sv ? 'Alla projekt' : 'All projects'}<FiArrowUpRight /></button>
          </div>
        </article>}
        {app === 'cv' && <ResumeViewer language={language} heading={false} onBack={finderOrigin ? backToFinder : undefined} />}
        {app === 'browser' && webPage && <DeskBrowser key={webPage.href} page={webPage} language={language}
          back={webHistory.index > 0 ? () => goWeb(-1) : undefined}
          forward={webHistory.index < webHistory.pages.length - 1 ? () => goWeb(1) : undefined}
          visit={visitWeb} />}
        {app === 'media' && <DeskLibrary language={language} />}
        {app === 'about' && <DeskAbout language={language} />}
        {app === 'messages' && <DeskMessages language={language} />}
        {app === 'mail' && <DeskMail language={language} />}
        {app === 'contacts' && <DeskContacts language={language} openMessages={button => openApp('messages', button)} openMail={button => openApp('mail', button)} />}
        {app === 'spotify' && <DeskSpotify language={language} />}
        {app === 'calendar' && <DeskCalendar language={language} />}
        {app === 'clock' && <DeskWorldClock language={language} />}
        {app === 'weather' && <DeskWeather language={language} />}
      </div>
      {!compact && !maximized && resizeEdges.map(edge => <button key={edge} className={`desk-window-resize desk-window-resize--${edge}`} type="button"
        tabIndex={edge === 'se' ? 0 : -1} aria-hidden={edge !== 'se'}
        aria-label={edge === 'se' ? (sv ? 'Ändra fönsterstorlek med piltangenterna' : 'Resize window with arrow keys') : undefined}
        onPointerDown={event => startWindowResize(event, edge)} onPointerMove={resizeWindow}
        onLostPointerCapture={() => { resizeDrag.current = null; setResizing(false) }}
        onKeyDown={event => {
          const panel = panelRef.current
          const desktop = desktopRef.current
          if (!panel || !desktop || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
          event.preventDefault()
          const dx = event.key === 'ArrowRight' ? 24 : event.key === 'ArrowLeft' ? -24 : 0
          const dy = event.key === 'ArrowDown' ? 24 : event.key === 'ArrowUp' ? -24 : 0
          setWindowRect(resizedWindow(measuredWindow(panel), edge, dx, dy, windowBounds(desktop)))
        }} />)}
    </section>}
    <nav className="desk-dock" aria-label={sv ? 'Docka' : 'Dock'}
      onPointerMove={event => { if (desktopRef.current) magnifyDock(event, desktopRef.current) }}
      onPointerLeave={event => resetDock(event.currentTarget)}>
      <button type="button" title="Finder" aria-label="Finder" aria-pressed={app === 'projects'} onClick={event => openApp('projects', event.currentTarget)}><DeskIcon kind="projects" /></button>
      <button type="button" title="CV.pdf" aria-label="CV.pdf" aria-pressed={app === 'cv'} onClick={event => openApp('cv', event.currentTarget)}><DeskIcon kind="cv" /></button>
      <button type="button" title={browserLabel} aria-label={browserLabel} aria-pressed={app === 'browser'} onClick={event => {
        if (webPage) openWebsite(webPage, event.currentTarget)
        else openWebsite({ kind: 'home', href: 'about:blank', title: browserLabel }, event.currentTarget)
      }}><DeskIcon kind="browser" /></button>
      <button type="button" title="GitHub" aria-label="GitHub" onClick={event => openWebsite({ kind: 'github', href: github, title: 'GitHub' }, event.currentTarget)}><DeskIcon kind="github" /></button>
      <button type="button" title="Portfolio" aria-label="Portfolio" onClick={event => openWebsite({ kind: 'portfolio', href: portfolio, title: 'Portfolio' }, event.currentTarget)}><DeskIcon kind="portfolio" /></button>
      {(['messages', 'mail', 'contacts', 'weather', 'media', 'spotify'] as const).map(item =>
        <button key={item} type="button" title={apps[item]} aria-label={apps[item]} aria-pressed={app === item} onClick={event => openApp(item, event.currentTarget)}><DeskIcon kind={item} /></button>
      )}
    </nav>
  </section>
}
