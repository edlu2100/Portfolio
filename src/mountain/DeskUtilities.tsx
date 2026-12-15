import { useEffect, useState, type FormEvent } from 'react'
import { FiArrowUpRight, FiChevronLeft, FiChevronRight, FiMapPin, FiSettings, FiThermometer, FiWind } from 'react-icons/fi'
import { FaSpotify } from 'react-icons/fa'
import type { Language } from '../context/LanguageContext'
import { formatDeskClock } from './deskDisplay'
import { useMountainMusic } from './Music'

const stockholm = 'Europe/Stockholm'
const perth = 'Australia/Perth'
const calendarKey = 'berget-calendar'

function stored<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T ?? fallback }
  catch { return fallback }
}

function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)) }
  catch { /* The current session still works when storage is disabled. */ }
}

export function DeskWorldClock({ language }: { language: Language }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return <section className="desk-world-clock" aria-label={language === 'sv' ? 'Världsklocka' : 'World clock'}>
    {[['Stockholm', stockholm], ['Perth', perth]].map(([city, zone]) => {
      const { time, weekday, date } = formatDeskClock(now, language, zone)
      const [hours, minutes] = time.split(':').map(Number)
      return <article key={zone}>
        <div className="desk-clock-dial" aria-hidden="true">
          {Array.from({ length: 12 }, (_, index) => {
            const angle = index * Math.PI / 6
            return <span key={index} style={{ left: `${50 + Math.sin(angle) * 40}%`, top: `${50 - Math.cos(angle) * 40}%` }}>{index || 12}</span>
          })}
          <i className="desk-clock-hour" style={{ rotate: `${hours * 30 + minutes * 0.5}deg` }} />
          <i className="desk-clock-minute" style={{ rotate: `${minutes * 6}deg` }} />
          <i className="desk-clock-second" style={{ rotate: `${now.getUTCSeconds() * 6}deg` }} />
        </div>
        <div><h3>{city}</h3><time dateTime={now.toISOString()}>{time}</time><p>{weekday} {date}</p></div>
      </article>
    })}
  </section>
}

const dateKey = (date: Date) => date.toISOString().slice(0, 10)

export function DeskCalendar({ language }: { language: Language }) {
  const sv = language === 'sv'
  const locale = sv ? 'sv-SE' : 'en-GB'
  const today = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short', timeZone: stockholm }).format(new Date())
  const [selected, setSelected] = useState(today)
  const [month, setMonth] = useState(() => new Date(`${today.slice(0, 7)}-01T00:00:00Z`))
  const [notes, setNotes] = useState(() => stored<Record<string, string>>(calendarKey, {}))
  const [draft, setDraft] = useState(notes[today] ?? '')
  const [saved, setSaved] = useState(false)
  const firstDay = (month.getUTCDay() + 6) % 7
  const weekdays = sv ? ['Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör', 'Sön'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const caption = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(month)
  const selection = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${selected}T00:00:00Z`))
  function choose(day: string) {
    setSelected(day)
    setDraft(notes[day] ?? '')
    setSaved(false)
  }
  function jump(delta: number) {
    const next = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + delta, 1))
    setMonth(next)
    choose(dateKey(next))
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    const updated = { ...notes }
    if (draft.trim()) updated[selected] = draft.trim()
    else delete updated[selected]
    setNotes(updated)
    save(calendarKey, updated)
    setSaved(true)
  }
  return <section className="desk-calendar-app">
    <div className="desk-calendar-month">
      <header>
        <h3>{caption}</h3>
        <div>
          <button type="button" onClick={() => { setMonth(new Date(`${today.slice(0, 7)}-01T00:00:00Z`)); choose(today) }}>{sv ? 'I dag' : 'Today'}</button>
          <button type="button" aria-label={sv ? 'Föregående månad' : 'Previous month'} onClick={() => jump(-1)}><FiChevronLeft /></button>
          <button type="button" aria-label={sv ? 'Nästa månad' : 'Next month'} onClick={() => jump(1)}><FiChevronRight /></button>
        </div>
      </header>
      <div className="desk-calendar-grid">
        {weekdays.map(day => <b key={day}>{day}</b>)}
        {Array.from({ length: 42 }, (_, index) => {
          const day = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), index + 1 - firstDay))
          const key = dateKey(day)
          const outside = day.getUTCMonth() !== month.getUTCMonth()
          return <button type="button" key={key} aria-pressed={key === selected} aria-current={key === today ? 'date' : undefined}
            data-outside={outside || undefined} aria-label={new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }).format(day)}
            onClick={() => { if (outside) setMonth(new Date(`${key.slice(0, 7)}-01T00:00:00Z`)); choose(key) }}>
            <span>{day.getUTCDate()}</span>{notes[key] && <small>{notes[key]}</small>}
          </button>
        })}
      </div>
    </div>
    <form className="desk-form desk-calendar-note" onSubmit={submit}>
      <h3>{selection}</h3>
      <label>{sv ? 'Anteckning' : 'Note'}<textarea value={draft} maxLength={180} onChange={event => { setDraft(event.target.value); setSaved(false) }}
        placeholder={sv ? 'Skriv en anteckning' : 'Write a note'} rows={4} /></label>
      <button className="desk-app-action">{sv ? 'Spara anteckning' : 'Save note'}</button>
      {saved && <span role="status">{sv ? 'Sparad i den här webbläsaren.' : 'Saved in this browser.'}</span>}
    </form>
  </section>
}

export function DeskSpotify({ language }: { language: Language }) {
  const sv = language === 'sv'
  const { playlist: selected, published, setPlaylist, setAnchor } = useMountainMusic()
  const [editing, setEditing] = useState(!selected)
  const [error, setError] = useState(false)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const link = String(new FormData(event.currentTarget).get('playlist') ?? '')
    if (!setPlaylist(link)) { setError(true); return }
    setError(false)
    setEditing(false)
  }
  return <section className={`desk-spotify${selected && !editing ? ' desk-spotify--player' : ''}`}>
    {selected && !editing ? <>
      <div className="desk-spotify-anchor" ref={setAnchor} />
      <footer>
        {!published && <button type="button" onClick={() => setEditing(true)}><FiSettings />{sv ? 'Byt spellista' : 'Change playlist'}</button>}
        <a href={`https://open.spotify.com/playlist/${selected}`} target="_blank" rel="noreferrer">{sv ? 'Öppna i Spotify' : 'Open in Spotify'} <FiArrowUpRight /></a>
      </footer>
    </> : <form className="desk-form" onSubmit={submit}>
      <FaSpotify aria-hidden="true" />
      <label>{sv ? 'Länk till en publik Spotify-spellista' : 'Link to a public Spotify playlist'}
        <input type="url" name="playlist" placeholder="https://open.spotify.com/playlist/…" required />
      </label>
      <div>
        <button className="desk-app-action">{sv ? 'Öppna spelaren' : 'Open player'}</button>
        {selected && <button type="button" className="desk-app-action" onClick={() => setEditing(false)}>{sv ? 'Avbryt' : 'Cancel'}</button>}
      </div>
      {error && <span role="alert">{sv ? 'Ange en Spotify-länk till en spellista.' : 'Enter a Spotify playlist link.'}</span>}
    </form>}
  </section>
}

const cities = [
  { name: 'Stockholm', latitude: 59.33, longitude: 18.07 },
  { name: 'Kalix', latitude: 65.85, longitude: 23.15 },
  { name: 'Linköping', latitude: 58.41, longitude: 15.62 },
  { name: 'Gällivare', latitude: 67.13, longitude: 20.65 },
  { name: 'Åre', latitude: 63.40, longitude: 13.08 },
  { name: 'Perth', latitude: -31.95, longitude: 115.86 },
]

type WeatherReading = { current: { temperature_2m: number; apparent_temperature: number; wind_speed_10m: number }; daily: { time: string[]; temperature_2m_min: number[]; temperature_2m_max: number[] } }

export function DeskWeather({ language }: { language: Language }) {
  const sv = language === 'sv'
  const [index, setIndex] = useState(0)
  const [response, setResponse] = useState<{ index: number; value: WeatherReading | null } | null>(null)
  const city = cities[index]
  useEffect(() => {
    const request = new AbortController()
    const query = new URLSearchParams({
      latitude: String(city.latitude), longitude: String(city.longitude),
      current: 'temperature_2m,apparent_temperature,wind_speed_10m',
      daily: 'temperature_2m_min,temperature_2m_max', timezone: 'auto', forecast_days: '5',
    })
    fetch(`https://api.open-meteo.com/v1/forecast?${query}`, { signal: request.signal })
      .then(result => { if (!result.ok) throw new Error(String(result.status)); return result.json() as Promise<WeatherReading> })
      .then(value => { if (!request.signal.aborted) setResponse({ index, value }) })
      .catch(() => { if (!request.signal.aborted) setResponse({ index, value: null }) })
    return () => request.abort()
  }, [city, index])
  const data = response?.index === index ? response.value : undefined
  const low = data ? Math.min(...data.daily.temperature_2m_min) : 0
  const spread = data ? Math.max(1, Math.max(...data.daily.temperature_2m_max) - low) : 1
  return <div className="desk-weather">
    <aside className="desk-app-sidebar">
      <h3>{sv ? 'Platser' : 'Locations'}</h3>
      {cities.map((item, i) => <button type="button" key={item.name} aria-pressed={index === i} onClick={() => setIndex(i)}><FiMapPin aria-hidden="true" />{item.name}</button>)}
    </aside>
    <section className="desk-weather-main">
      <header>
        <h3>{city.name}</h3>
        {data && <strong>{Math.round(data.current.temperature_2m)}°</strong>}
        {data === undefined && <p role="status">{sv ? 'Hämtar väder…' : 'Loading weather…'}</p>}
        {data === null && <p role="status">{sv ? 'Vädret kunde inte hämtas.' : 'Weather could not be loaded.'}</p>}
      </header>
      {data && <>
        <div className="desk-weather-details">
          <div><FiThermometer aria-hidden="true" />{sv ? 'Känns som' : 'Feels like'} <strong>{Math.round(data.current.apparent_temperature)}°</strong></div>
          <div><FiWind aria-hidden="true" />{sv ? 'Vind' : 'Wind'} <strong>{Math.round(data.current.wind_speed_10m)} km/h</strong></div>
        </div>
        <ul>{data.daily.time.map((day, i) => <li key={day}>
          <span>{new Intl.DateTimeFormat(sv ? 'sv-SE' : 'en-GB', { weekday: 'short', timeZone: 'UTC' }).format(new Date(day))}</span>
          <span>{Math.round(data.daily.temperature_2m_min[i])}°</span>
          <span className="desk-temperature-range" aria-hidden="true"><i style={{
            left: `${(data.daily.temperature_2m_min[i] - low) / spread * 100}%`,
            right: `${100 - (data.daily.temperature_2m_max[i] - low) / spread * 100}%`,
          }} /></span>
          <strong>{Math.round(data.daily.temperature_2m_max[i])}°</strong>
        </li>)}</ul>
      </>}
      <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo <FiArrowUpRight /></a>
    </section>
  </div>
}
