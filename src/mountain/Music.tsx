import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { FaSpotify } from 'react-icons/fa'
import { FiChevronDown, FiMusic, FiPause, FiPlay } from 'react-icons/fi'
import type { Language } from '../context/LanguageContext'

const spotifyOrigin = 'https://open.spotify.com'
const defaultPlaylistUrl = `${spotifyOrigin}/playlist/4fJBmQuZNsCpHXBCWzERrx`
const storageKey = 'berget-spotify-playlist'
type Controller = {
  addListener: (event: string, callback: (event: { data?: { isPaused?: boolean; isBuffering?: boolean } }) => void) => void
  togglePlay: () => void
  destroy: () => void
}
type SpotifyApi = {
  createController: (element: HTMLElement, options: { url: string; width: string; height: string }, callback: (controller: Controller) => void) => void
}
type SpotifyWindow = Window & { onSpotifyIframeApiReady?: (api: SpotifyApi) => void }
type Music = {
  playlist: string | null
  published: boolean
  playing: boolean
  setVisible: (visible: boolean) => void
  setPlaylist: (url: string) => boolean
  setAnchor: (node: HTMLDivElement | null) => void
}
const MusicContext = createContext<Music | null>(null)

function playlistFrom(value: string) {
  try {
    const url = new URL(value.trim())
    return url.origin === spotifyOrigin && /^\/playlist\/[a-zA-Z0-9]+\/?$/.test(url.pathname)
      ? url.pathname.split('/')[2] : null
  } catch { return null }
}

function storedPlaylist() {
  try { return playlistFrom(JSON.parse(localStorage.getItem(storageKey) ?? '""')) } catch { return null }
}

let spotifyApi: Promise<SpotifyApi> | undefined
function loadSpotify() {
  spotifyApi ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const browser = window as SpotifyWindow
    const timeout = window.setTimeout(() => reject(new Error('Spotify timed out')), 4200)
    browser.onSpotifyIframeApiReady = api => { window.clearTimeout(timeout); resolve(api) }
    script.src = `${spotifyOrigin}/embed/iframe-api/v1`
    script.async = true
    script.onerror = () => { window.clearTimeout(timeout); reject(new Error('Spotify is unavailable')) }
    document.head.append(script)
  })
  return spotifyApi
}

export function useMountainMusic() {
  const music = useContext(MusicContext)
  if (!music) throw new Error('Missing mountain music provider')
  return music
}

export function MountainMusic({ language, children }: { language: Language; children: ReactNode }) {
  const sv = language === 'sv'
  const published = playlistFrom(import.meta.env.VITE_DESK_SPOTIFY_PLAYLIST ?? defaultPlaylistUrl)
  const [custom, setCustom] = useState(storedPlaylist)
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null)
  const [open, setOpen] = useState(false)
  const [started, setStarted] = useState(false)
  const [docked, setDocked] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [visible, setVisible] = useState(false)
  const [ready, setReady] = useState(false)
  const [fallback, setFallback] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const controller = useRef<Controller | null>(null)
  const playlist = published ?? custom
  const playlistUrl = `${spotifyOrigin}/playlist/${playlist}?theme=0`

  useEffect(() => { if (anchor) setStarted(true) }, [anchor])
  useEffect(() => {
    if (!anchor) { setDocked(false); return }
    const surface = anchor
    let id = 0
    function position() {
      const rect = surface.getBoundingClientRect()
      const width = surface.offsetWidth
      const height = surface.offsetHeight
      const visible = rect.width > 40 && rect.height > 25 && width > 0 && height > 0
      setDocked(current => current === visible ? current : visible)
      if (visible && wrapper.current) {
        const { style } = wrapper.current
        style.setProperty('--spotify-x', `${rect.left}px`)
        style.setProperty('--spotify-y', `${rect.top}px`)
        style.setProperty('--spotify-width', `${width}px`)
        style.setProperty('--spotify-height', `${height}px`)
        style.setProperty('--spotify-scale-x', String(rect.width / width))
        style.setProperty('--spotify-scale-y', String(rect.height / height))
      }
      id = requestAnimationFrame(position)
    }
    position()
    return () => cancelAnimationFrame(id)
  }, [anchor])

  useEffect(() => {
    if (!playlist || !started || !frame.current) return
    const container = frame.current
    const mount = document.createElement('div')
    container.append(mount)
    let active = true
    let timeout = 0
    setReady(false)
    setFallback(false)
    setPlaying(false)
    const useFallback = () => {
      active = false
      controller.current?.destroy()
      controller.current = null
      setFallback(true)
      mount.remove()
    }
    void loadSpotify().then(api => {
      if (!active) return
      timeout = window.setTimeout(useFallback, 5200)
      api.createController(mount, { url: playlistUrl, width: '100%', height: '100%' }, player => {
        if (!active) { player.destroy(); return }
        controller.current = player
        player.addListener('ready', () => { if (active) { window.clearTimeout(timeout); setReady(true) } })
        player.addListener('playback_started', () => { if (active) setPlaying(true) })
        player.addListener('playback_update', event => { if (active && typeof event.data?.isPaused === 'boolean') setPlaying(!event.data.isPaused) })
      })
    }).catch(() => { if (active) useFallback() })
    return () => {
      active = false
      window.clearTimeout(timeout)
      controller.current?.destroy()
      controller.current = null
      container.replaceChildren()
    }
  }, [playlist, playlistUrl, started])

  const setPlaylist = (url: string) => {
    const id = playlistFrom(url)
    if (!id) return false
    try { localStorage.setItem(storageKey, JSON.stringify(url.trim())) } catch { /* Playback is available for this visit. */ }
    setCustom(id)
    return true
  }
  const embedded = started && Boolean(playlist)
  return <MusicContext.Provider value={{ playlist, published: Boolean(published), playing, setPlaylist, setAnchor, setVisible }}>
    {children}
    {playlist && createPortal(<>
      <div ref={wrapper} className={`world-spotify-surface ${docked ? 'is-docked' : open ? 'is-open' : 'is-parked'}${visible ? '' : ' is-hidden'}`}
        aria-hidden={!visible || (!docked && !open)} inert={!visible || (!docked && !open)}>
        {embedded && <div className="world-spotify-embed">
          <div ref={frame} hidden={fallback} />
          {fallback && <iframe title="Spotify" src={`${spotifyOrigin}/embed/playlist/${playlist}?theme=0`} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" />}
        </div>}
      </div>
      {visible && !docked && <aside className="world-spotify-control" aria-label="Spotify">
        {ready && <button type="button" onClick={() => controller.current?.togglePlay()}
          aria-label={playing ? (sv ? 'Pausa musik' : 'Pause music') : (sv ? 'Spela musik' : 'Play music')}>{playing ? <FiPause /> : <FiPlay />}</button>}
        <button type="button" aria-expanded={open} onClick={() => { setOpen(value => !value); setStarted(true) }}>
          <FaSpotify aria-hidden="true" />Spotify {open ? <FiChevronDown aria-hidden="true" /> : <FiMusic aria-hidden="true" />}
        </button>
      </aside>}
    </>, document.body)}
  </MusicContext.Provider>
}
