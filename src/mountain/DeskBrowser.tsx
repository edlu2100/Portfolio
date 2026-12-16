import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FaGithub, FaGoogle, FaLinkedin } from 'react-icons/fa'
import { FiArrowLeft, FiArrowRight, FiArrowUpRight, FiExternalLink, FiFileText, FiFolder, FiGlobe, FiHome, FiRotateCw, FiSearch } from 'react-icons/fi'
import type { Language } from '../context/LanguageContext'
import { translations } from '../i18n/translations'

export type DeskPage = {
  href: string
  title: string
  kind: 'home' | 'github' | 'portfolio' | 'appstore' | 'project' | 'web' | 'external' | 'linkedin' | 'google' | 'search'
  description?: string
  image?: string
}

export const linkedInPage: DeskPage = { href: 'https://www.linkedin.com/in/edwinlundback', title: 'LinkedIn', kind: 'linkedin' }
const googleHome: DeskPage = { href: 'https://www.google.com/', title: 'Google', kind: 'google' }
const googleSearch = 'https://www.google.com/search'

function googleResultsUrl(query: string) {
  return `${googleSearch}?${new URLSearchParams({ q: query })}`
}

type GitHubRepository = {
  name: string
  full_name: string
  description: string | null
  language: string | null
  stargazers_count: number
  html_url: string
}

type AppStoreListing = {
  trackName: string
  artistName: string
  version: string
  artworkUrl100: string
}

function usePublicData<T>(url: string) {
  const [result, setResult] = useState<{ url: string; data: T | null } | null>(null)
  useEffect(() => {
    const request = new AbortController()
    fetch(url, { signal: request.signal })
      .then(async response => {
        if (!response.ok) throw new Error(String(response.status))
        return response.json() as Promise<T>
      })
      .then(data => { if (!request.signal.aborted) setResult({ url, data }) })
      .catch(() => { if (!request.signal.aborted) setResult({ url, data: null }) })
    return () => request.abort()
  }, [url])
  return result?.url === url ? result.data : undefined
}

type RepositoryEntry = { name: string; path: string; type: string; html_url: string; size: number }
type RepositoryFile = RepositoryEntry & { content?: string; encoding?: string }

function RepositoryContents({ endpoint, language }: { endpoint: string; language: Language }) {
  const sv = language === 'sv'
  const [path, setPath] = useState('')
  const target = path.split('/').map(encodeURIComponent).join('/')
  const contents = usePublicData<RepositoryEntry[] | RepositoryFile>(`${endpoint}/contents/${target}`)
  let code: string | null = null
  if (contents && !Array.isArray(contents) && contents.encoding === 'base64' && contents.content) {
    try {
      const decoded = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(contents.content), char => char.charCodeAt(0)))
      if (!decoded.includes('\0')) code = decoded
    } catch { /* Binary files remain available through their GitHub link. */ }
  }
  return <section className="desk-source">
    <nav aria-label={sv ? 'Kodmappar' : 'Source folders'}>
      <button type="button" disabled={!path} onClick={() => setPath(path.split('/').slice(0, -1).join('/'))}><FiArrowLeft />{sv ? 'Upp en nivå' : 'Up one level'}</button>
      <span>{path || '/'}</span>
    </nav>
    {contents === undefined && <p role="status">{sv ? 'Hämtar filer…' : 'Loading files…'}</p>}
    {contents === null && <p>{sv ? 'Filerna kunde inte hämtas.' : 'The files could not be loaded.'}</p>}
    {Array.isArray(contents) && <ul className="desk-web-repositories">
      {[...contents].sort((a, b) => Number(b.type === 'dir') - Number(a.type === 'dir') || a.name.localeCompare(b.name)).map(entry =>
        <li key={entry.path}><button type="button" onClick={() => setPath(entry.path)}>
          {entry.type === 'dir' ? <FiFolder aria-hidden="true" /> : <FiFileText aria-hidden="true" />}<span>{entry.name}</span>
        </button></li>
      )}
    </ul>}
    {contents && !Array.isArray(contents) && <>
      {code !== null ? <pre tabIndex={0}><code>{code}</code></pre>
        : <p>{sv ? 'Den här filtypen öppnas på GitHub.' : 'This file can be opened on GitHub.'}</p>}
      {contents.html_url && <a className="desk-web-link" href={contents.html_url} target="_blank" rel="noreferrer">GitHub <FiArrowUpRight /></a>}
    </>}
  </section>
}

function PortfolioFrame({ page }: { page: DeskPage }) {
  const host = useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = useState({ width: 1440, height: 900, scale: 1 })
  useEffect(() => {
    const element = host.current
    if (!element) return
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width <= 0 || height <= 0) return
      const screenWidth = Math.max(width, width < 470 ? 760 : 1440)
      const scale = width / screenWidth
      setViewport({ width: screenWidth, height: Math.ceil(height / scale), scale })
    })
    resize.observe(element)
    return () => resize.disconnect()
  }, [])
  return <div className="desk-portfolio-frame" ref={host}><iframe key={page.href} src={page.href} title={page.title}
    style={{ width: viewport.width, height: viewport.height, transform: `scale(${viewport.scale})` }} /></div>
}

function GitHubPage({ page, language, visit }: { page: DeskPage; language: Language; visit: (page: DeskPage) => void }) {
  const sv = language === 'sv'
  const [owner, repo] = new URL(page.href).pathname.split('/').filter(Boolean)
  const api = repo
    ? `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
    : `https://api.github.com/users/${encodeURIComponent(owner)}/repos?sort=pushed&per_page=30`
  const result = usePublicData<GitHubRepository | GitHubRepository[]>(api)
  return <section className="desk-web-page">
    <header className="desk-web-heading">
      <FaGithub aria-hidden="true" />
      <div><h3>{repo ? `${owner}/${repo}` : owner}</h3><span>{sv ? 'Publika GitHub-repon' : 'Public GitHub repositories'}</span></div>
    </header>
    {result === undefined && <p role="status">{sv ? 'Hämtar från GitHub…' : 'Loading from GitHub…'}</p>}
    {result === null && <p>{sv ? 'GitHub kunde inte laddas här. Öppna sidan i en ny flik.' : 'GitHub could not load here. Open the page in a new tab.'}</p>}
    {Array.isArray(result) && <ul className="desk-web-repositories">
      {result.map(item => <li key={item.full_name}>
        <button type="button" onClick={() => visit({ kind: 'github', href: item.html_url, title: item.full_name })}>
          <FiFolder aria-hidden="true" />
          <span><strong>{item.name}</strong>{item.description && <small>{item.description}</small>}</span>
          {item.language && <small>{item.language}</small>}
        </button>
      </li>)}
      {!result.length && <li>{sv ? 'Inga publika repon.' : 'No public repositories.'}</li>}
    </ul>}
    {result && !Array.isArray(result) && <>
      {result.description && <p>{result.description}</p>}
      <p className="desk-web-meta">{[result.language, `★ ${result.stargazers_count}`].filter(Boolean).join(' · ')}</p>
      <RepositoryContents endpoint={api} language={language} />
      <a className="desk-web-link" href={page.href} target="_blank" rel="noreferrer">{sv ? 'Öppna repot på GitHub' : 'Open the repository on GitHub'}<FiArrowUpRight /></a>
    </>}
  </section>
}

function AppStorePage({ page, language }: { page: DeskPage; language: Language }) {
  const sv = language === 'sv'
  const [, country] = new URL(page.href).pathname.split('/')
  const id = page.href.match(/\/id(\d+)/)?.[1]
  const data = usePublicData<{ results: AppStoreListing[] }>(`https://itunes.apple.com/lookup?id=${id}&country=${country}`)
  const app = data?.results[0]
  return <section className="desk-web-page">
    <header className="desk-web-heading">
      {app?.artworkUrl100 ? <img src={app.artworkUrl100} alt="" /> : <FiGlobe aria-hidden="true" />}
      <div><h3>{app?.trackName ?? page.title}</h3><span>{app?.artistName ?? 'App Store'}</span></div>
    </header>
    {data === undefined && <p role="status">{sv ? 'Hämtar från App Store…' : 'Loading from the App Store…'}</p>}
    {app?.version && <p className="desk-web-meta">Version {app.version}</p>}
    {page.description && <p>{page.description}</p>}
    <a className="desk-web-link" href={page.href} target="_blank" rel="noreferrer">{sv ? 'Öppna i App Store' : 'Open in the App Store'}<FiArrowUpRight /></a>
  </section>
}

type WikiResult = { key: string; title: string; description: string | null }

function WikipediaResults({ query, language, visit }: { query: string; language: Language; visit: (page: DeskPage) => void }) {
  const sv = language === 'sv'
  const wiki = sv ? 'https://sv.wikipedia.org' : 'https://en.wikipedia.org'
  const params = new URLSearchParams({ q: query, limit: '9' })
  const result = usePublicData<{ pages: WikiResult[] }>(`${wiki}/w/rest.php/v1/search/page?${params}`)

  return <section className="desk-web-page desk-wiki-results" aria-label="Wikipedia">
    {result === undefined && <p role="status">{sv ? 'Hämtar sökresultat…' : 'Loading search results…'}</p>}
    {result === null && <p role="status">{sv ? 'Wikipedia kunde inte hämtas.' : 'Wikipedia could not be reached.'}</p>}
    {result && result.pages.length === 0 && <p>{sv ? 'Inga träffar på Wikipedia.' : 'No results on Wikipedia.'}</p>}
    {result && <ul>
      {result.pages.map(item => {
        const href = `${wiki}/wiki/${encodeURIComponent(item.key)}`
        return <li key={item.key}>
          <a href={href} target="_blank" rel="noreferrer" onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            visit({ href, title: item.title, kind: 'web' })
          }}>{item.title}</a>
          {item.description && <small>{item.description}</small>}
        </li>
      })}
    </ul>}
  </section>
}

function SearchResults({ page, language, visit }: { page: DeskPage; language: Language; visit: (page: DeskPage) => void }) {
  const sv = language === 'sv'
  const [source, setSource] = useState<'web' | 'wikipedia'>('web')
  const webResults = `https://wiby.me/?${new URLSearchParams({ q: page.title })}`

  return <section className="desk-search-results">
    <header>
      <div role="group" aria-label={sv ? 'Sökkällor' : 'Search sources'}>
        <button type="button" aria-pressed={source === 'web'} onClick={() => setSource('web')}>{sv ? 'Webben' : 'Web'}</button>
        <button type="button" aria-pressed={source === 'wikipedia'} onClick={() => setSource('wikipedia')}>Wikipedia</button>
      </div>
      <a className="desk-web-link" href={page.href} target="_blank" rel="noreferrer">
        {sv ? 'Visa resultat på Google' : 'View results on Google'}<FiArrowUpRight />
      </a>
    </header>
    {source === 'web'
      ? <iframe src={webResults} title={sv ? 'Webbresultat från Wiby' : 'Web results from Wiby'}
          sandbox="allow-scripts allow-forms allow-popups" referrerPolicy="no-referrer" />
      : <WikipediaResults query={page.title} language={language} visit={visit} />}
  </section>
}

function LinkedInPage({ page, language }: { page: DeskPage; language: Language }) {
  const { name, role } = translations[language].hero
  const sv = language === 'sv'
  return <section className="desk-web-page desk-linkedin-profile">
    <div className="desk-profile-source"><FaLinkedin aria-hidden="true" />LinkedIn</div>
    <header>
      <img src="/favicon.svg" alt="" />
      <div><h3>{name}</h3><p>{role}</p></div>
    </header>
    <a className="desk-web-link" href={page.href} target="_blank" rel="noreferrer">
      {sv ? 'Öppna hela profilen på LinkedIn' : 'Open the full profile on LinkedIn'}<FiArrowUpRight />
    </a>
  </section>
}

function GooglePage({ language, query }: { language: Language; query: string }) {
  const sv = language === 'sv'
  return <section className="desk-web-page desk-google">
    <h3><FaGoogle aria-hidden="true" />Google</h3>
    <form action={googleSearch} method="get" target="_blank" rel="noopener noreferrer">
      <label className="desk-browser-address">
        <FiSearch aria-hidden="true" />
        <input type="search" name="q" defaultValue={query} required
          aria-label={sv ? 'Sök på Google' : 'Search Google'} placeholder={sv ? 'Sök på Google' : 'Search Google'} />
      </label>
      <button className="desk-web-link" type="submit">{sv ? 'Sök på Google' : 'Search Google'}<FiArrowUpRight aria-hidden="true" /></button>
    </form>
  </section>
}

export function DeskBrowser({ page, language, back, forward, visit }: {
  page: DeskPage
  language: Language
  back?: () => void
  forward?: () => void
  visit: (page: DeskPage) => void
}) {
  const sv = language === 'sv'
  const currentAddress = page.kind === 'home' ? '' : page.kind === 'search' ? page.title : page.href
  const [address, setAddress] = useState(currentAddress)
  const [invalid, setInvalid] = useState(false)
  const [revision, setRevision] = useState(0)
  const addressField = useRef<HTMLInputElement>(null)
  const home: DeskPage = { kind: 'home', href: 'about:blank', title: sv ? 'Webbläsare' : 'Browser' }
  const openTabLabel = sv ? 'Öppna i ny flik' : 'Open in a new tab'

  function navigate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = address.trim()
    if (!text) return
    try {
      const explicitProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(text)
      const http = /^https?:/i.test(text)
      if (/^(?:javascript|data|file|vbscript|blob|about):/i.test(text)) throw new Error('address')
      const siteAddress = text.startsWith('/') || explicitProtocol || http || /^[^\s/:]+\.[^\s/:]+(?:[:/?#]|$)/.test(text)
      if (!siteAddress) {
        setInvalid(false)
        if (page.kind === 'google') {
          const href = googleResultsUrl(text)
          window.open(href, '_blank', 'noopener,noreferrer')
          visit({ href, title: 'Google', kind: 'google' })
        } else {
          visit({ href: googleResultsUrl(text), title: text, kind: 'search' })
        }
        return
      }
      const url = new URL(text.startsWith('/') || explicitProtocol || http ? text : `https://${text}`, location.origin)
      const local = url.origin === location.origin
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('address')
      if (local && /^\/berget(?:\/|$)/.test(decodeURIComponent(url.pathname))) throw new Error('address')
      const paths = url.pathname.split('/').filter(Boolean)
      const host = url.hostname.replace(/^www\./, '')
      const linkedin = host === 'linkedin.com' || host.endsWith('.linkedin.com')
      const profile = linkedin && paths.join('/').toLowerCase() === 'in/edwinlundback'
      const google = ['google.com', 'google.se'].includes(host) && (url.pathname === '/' || url.pathname === '/search')
      const project = translations[language].projects.items.find(item => item.live === url.href && host === 'i-portalen.se')
      const kind = local ? 'portfolio'
        : url.protocol === 'http:' ? 'external'
        : profile ? 'linkedin'
        : google ? 'google'
        : linkedin || ['duckduckgo.com', 'google.com', 'google.se', 'search.brave.com', 'bing.com'].includes(host) ? 'external'
        : host === 'github.com' && paths.length >= 1 && paths.length <= 2 && !url.search && !url.hash ? 'github'
        : host === 'apps.apple.com' && /\/id\d+/.test(url.pathname) ? 'appstore'
        : project ? 'project' : 'web'
      setInvalid(false)
      visit({ href: url.href, title: local ? 'Portfolio' : linkedin ? 'LinkedIn' : google ? 'Google' : project?.title ?? url.hostname, kind, description: project?.description, image: project?.images[0] })
    } catch { setInvalid(true) }
  }
  return <div className="desk-browser">
    <nav className="desk-browser-bar" aria-label={sv ? 'Webbläsare' : 'Browser'}>
      <button type="button" onClick={back} disabled={!back} aria-label={sv ? 'Bakåt' : 'Back'}><FiArrowLeft /></button>
      <button type="button" onClick={forward} disabled={!forward} aria-label={sv ? 'Framåt' : 'Forward'}><FiArrowRight /></button>
      <button type="button" onClick={() => visit(home)} aria-label={sv ? 'Startsida' : 'Home'} disabled={page.kind === 'home'}><FiHome /></button>
      <button type="button" onClick={() => { setAddress(currentAddress); setInvalid(false); setRevision(value => value + 1) }}
        aria-label={sv ? 'Ladda om sidan' : 'Reload page'} disabled={page.kind === 'home'}><FiRotateCw /></button>
      <form className="desk-browser-address" onSubmit={navigate}>
        {page.kind === 'search' || page.kind === 'home' ? <FiSearch aria-hidden="true" /> : <FiGlobe aria-hidden="true" />}
        <input ref={addressField} aria-label={sv ? 'Webbadress eller sökning' : 'Website address or search'} autoCapitalize="none" spellCheck={false}
          placeholder={sv ? 'Sök eller ange en webbadress' : 'Search or enter an address'}
          value={address} onChange={event => setAddress(event.target.value)} />
        <button type="submit" aria-label={sv ? 'Gå till adressen' : 'Go to address'}><FiArrowRight /></button>
      </form>
      {page.kind !== 'home' && <a href={page.href} target="_blank" rel="noreferrer" title={openTabLabel} aria-label={openTabLabel}><FiExternalLink /></a>}
    </nav>
    {invalid && <p className="desk-browser-error" role="alert">{sv ? 'Ange en giltig webbadress eller en sökning.' : 'Enter a valid website address or search.'}</p>}
    <div className="desk-browser-content" key={revision}>
      {page.kind === 'home' && <section className="desk-web-page desk-browser-start">
        <FiGlobe aria-hidden="true" />
        <button type="button" className="desk-web-link" onClick={() => addressField.current?.focus()}>{sv ? 'Sök på webben' : 'Search the web'}</button>
        <div>
          <button type="button" onClick={() => visit({ kind: 'portfolio', href: new URL(sv ? '/?lang=sv' : '/', location.origin).href, title: 'Portfolio' })}>Portfolio</button>
          <button type="button" onClick={() => visit({ kind: 'github', href: 'https://github.com/edlu2100', title: 'GitHub' })}><FaGithub />GitHub</button>
          <button type="button" onClick={() => visit(googleHome)}><FaGoogle />Google</button>
          <a href={linkedInPage.href} target="_blank" rel="noreferrer" onClick={() => visit(linkedInPage)}><FaLinkedin />LinkedIn<FiArrowUpRight aria-hidden="true" /></a>
        </div>
      </section>}
      {page.kind === 'github' && <GitHubPage page={page} language={language} visit={visit} />}
      {page.kind === 'appstore' && <AppStorePage page={page} language={language} />}
      {page.kind === 'portfolio' && <PortfolioFrame page={page} />}
      {page.kind === 'search' && <SearchResults page={page} language={language} visit={visit} />}
      {page.kind === 'linkedin' && <LinkedInPage page={page} language={language} />}
      {page.kind === 'google' && <GooglePage language={language} query={new URL(page.href).searchParams.get('q') ?? ''} />}
      {page.kind === 'web' && <section className="desk-web-frame">
        <div>
          <span>{sv ? 'Om sidan inte visas här' : 'If the page cannot be shown here'}</span>
          <a href={page.href} target="_blank" rel="noreferrer">{openTabLabel}<FiArrowUpRight /></a>
        </div>
        <iframe src={page.href} title={page.title} sandbox="allow-scripts allow-forms allow-popups" referrerPolicy="no-referrer" />
      </section>}
      {page.kind === 'external' && <section className="desk-web-page desk-browser-external">
        <h3>{page.title}</h3>
        <a className="desk-web-link" href={page.href} target="_blank" rel="noreferrer">{openTabLabel}<FiArrowUpRight /></a>
      </section>}
      {page.kind === 'project' && <section className="desk-web-page">
        <h3>{page.title}</h3>
        {page.description && <p>{page.description}</p>}
        {page.image && <img className="desk-web-project-image" src={page.image} alt={page.title} />}
        <a className="desk-web-link" href={page.href} target="_blank" rel="noreferrer">{sv ? 'Öppna webbplatsen' : 'Open website'}<FiArrowUpRight /></a>
      </section>}
    </div>
  </div>
}
