import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FiArrowUpRight, FiMail, FiMessageCircle, FiPhone, FiSend, FiUser } from 'react-icons/fi'
import { sendContactForm } from '../config/emailjs'
import type { Language } from '../context/LanguageContext'
import { translations } from '../i18n/translations'

const name = 'Edwin Lundbäck'
const email = 'edwinlundback@gmail.com'
const phone = '+46730737735'
const displayPhone = '073-073 77 35'
const chatPath = '/api/desk-sms'
const historyKey = 'berget-sms-history'

type Outgoing = { id: string; text: string; at: number }

function readHistory(): Outgoing[] {
  try {
    const history: unknown = JSON.parse(sessionStorage.getItem(historyKey) ?? '[]')
    return Array.isArray(history) ? history.filter(item =>
      typeof item?.id === 'string' && typeof item?.text === 'string' && typeof item?.at === 'number') : []
  } catch { return [] }
}

function Avatar() {
  return <span className="desk-contact-avatar" aria-hidden="true">EL</span>
}

function ContactIdentity() {
  return <><Avatar /><strong>{name}</strong></>
}

export function DeskMessages({ language }: { language: Language }) {
  const sv = language === 'sv'
  const [delivery, setDelivery] = useState<'checking' | 'direct' | 'device'>('checking')
  const [outgoing, setOutgoing] = useState(readHistory)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<number | null>(null)
  const thread = useRef<HTMLDivElement>(null)
  const deviceLabel = sv ? 'Öppna SMS-appen' : 'Open your messaging app'
  useEffect(() => {
    const request = new AbortController()
    fetch(chatPath, { signal: request.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (!request.signal.aborted) setDelivery(data?.available ? 'direct' : 'device') })
      .catch(() => { if (!request.signal.aborted) setDelivery('device') })
    return () => request.abort()
  }, [])
  useEffect(() => {
    thread.current?.scrollTo({ top: thread.current.scrollHeight })
  }, [outgoing])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const message = draft.trim()
    if (!message || sending || delivery === 'checking') return
    if (delivery === 'device') {
      window.location.href = `sms:${phone}?body=${encodeURIComponent(message)}`
      return
    }
    setSending(true)
    setError(null)
    try {
      const response = await fetch(chatPath, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      if (!response.ok) {
        setError(response.status)
        return
      }
      const result = await response.json() as { id: string }
      const history = [...outgoing, { id: result.id, text: message, at: Date.now() }]
      setOutgoing(history)
      try { sessionStorage.setItem(historyKey, JSON.stringify(history)) } catch { /* Keep history for the current view. */ }
      setDraft('')
    } catch { setError(503) }
    finally { setSending(false) }
  }

  return <div className="desk-communication">
    <aside className="desk-app-sidebar">
      <h3>{sv ? 'Konversationer' : 'Conversations'}</h3>
      <div className="desk-sidebar-active"><ContactIdentity /></div>
    </aside>
    <section className="desk-conversation" aria-label={name}>
      <header className="desk-conversation-title">
        <ContactIdentity />
        <small>SMS</small>
      </header>
      <div className="desk-thread" ref={thread} role="log" aria-label={sv ? 'Konversation' : 'Conversation'}>
        {outgoing.length === 0 && <div className="desk-thread-empty"><FiMessageCircle aria-hidden="true" /><p>{sv ? 'Skriv till Edwin' : 'Text Edwin'}</p></div>}
        {outgoing.map(item => <article key={item.id}>
          <div className="desk-sms-bubble">{item.text}</div>
          <time dateTime={new Date(item.at).toISOString()}>
            {new Intl.DateTimeFormat(sv ? 'sv-SE' : 'en-GB', { timeStyle: 'short', timeZone: 'Europe/Stockholm' }).format(item.at)}
          </time>
        </article>)}
      </div>
      <form className="desk-compose-sms" onSubmit={submit}>
        <div>
          <input value={draft} onChange={event => setDraft(event.target.value)} maxLength={280} required
            placeholder="SMS" aria-label={sv ? 'Ditt SMS' : 'Your text message'} />
          <button type="submit" disabled={!draft.trim() || sending || delivery === 'checking'}
            aria-label={delivery === 'device' ? deviceLabel : sv ? 'Skicka SMS' : 'Send text message'}>
            {delivery === 'device' ? <FiArrowUpRight /> : <FiSend />}
          </button>
        </div>
        {delivery === 'device' && <small>{sv ? 'Öppnar SMS-appen på din enhet.' : 'Opens the messaging app on your device.'}</small>}
        {sending && <small role="status">{sv ? 'Skickar…' : 'Sending…'}</small>}
        {error && <small role="alert">{error === 429
          ? (sv ? 'Gränsen för SMS är nådd. Försök igen senare.' : 'The SMS limit was reached. Try again later.')
          : (sv ? 'SMS kunde inte skickas.' : 'The text could not be sent.')} <a href={`sms:${phone}?body=${encodeURIComponent(draft.trim())}`}>{deviceLabel}</a></small>}
      </form>
    </section>
  </div>
}

export function DeskMail({ language }: { language: Language }) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const c = translations[language].contact
  const sv = language === 'sv'
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending') return
    const form = event.currentTarget
    const fields = new FormData(form)
    const subject = String(fields.get('subject') ?? '').trim()
    const body = String(fields.get('body') ?? '').trim()
    const message = form.elements.namedItem('message') as HTMLInputElement
    message.value = subject ? `${subject}\n\n${body}` : body
    setStatus('sending')
    try {
      await sendContactForm(form)
      form.reset()
      setStatus('sent')
    } catch { setStatus('error') }
  }
  return <form className="desk-mail" onSubmit={submit}>
    <header>
      <h3>{sv ? 'Nytt mejl' : 'New email'}</h3>
      <button className="desk-app-action" disabled={status === 'sending'}><FiSend />{status === 'sending' ? c.sending : c.send}</button>
    </header>
    <div className="desk-mail-field"><span>{sv ? 'Till' : 'To'}</span><a className="desk-recipient" href={`mailto:${email}`}>{name}<small>{email}</small></a></div>
    <label className="desk-mail-field">{c.nameLabel}<input name="name" autoComplete="name" required maxLength={100} /></label>
    <label className="desk-mail-field">{sv ? 'Svarsadress' : 'Reply address'}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
    <label className="desk-mail-field">{sv ? 'Ämne' : 'Subject'}<input name="subject" maxLength={120} /></label>
    <textarea name="body" aria-label={c.messageLabel} placeholder={c.messageLabel} rows={4} required maxLength={3800} />
    <input type="hidden" name="message" />
    {status === 'sent' && <p role="status">{c.successMsg}</p>}
    {status === 'error' && <p role="alert">{sv ? 'Mejlet kunde inte skickas.' : 'The email could not be sent.'} <a href={`mailto:${email}`}>{sv ? 'Öppna din mejlapp' : 'Open your mail app'}</a></p>}
  </form>
}

export function DeskContacts({ language, openMessages, openMail }: {
  language: Language
  openMessages: (button: HTMLButtonElement) => void
  openMail: (button: HTMLButtonElement) => void
}) {
  const sv = language === 'sv'
  return <div className="desk-communication">
    <aside className="desk-app-sidebar">
      <h3>{sv ? 'Alla kontakter' : 'All contacts'}</h3>
      <div className="desk-sidebar-active"><FiUser aria-hidden="true" /><strong>{name}</strong></div>
    </aside>
    <article className="desk-contact-card">
      <header><Avatar /><h3>{name}</h3></header>
      <div className="desk-contact-actions">
        <a href={`tel:${phone}`}><FiPhone />{sv ? 'Ring' : 'Call'}</a>
        <button type="button" onClick={event => openMessages(event.currentTarget)}><FiMessageCircle />SMS</button>
        <button type="button" onClick={event => openMail(event.currentTarget)}><FiMail />{sv ? 'Mejl' : 'Email'}</button>
      </div>
      <dl>
        <div><dt>{sv ? 'Mobil' : 'Mobile'}</dt><dd><a href={`tel:${phone}`}>{displayPhone}</a></dd></div>
        <div><dt>{sv ? 'E-post' : 'Email'}</dt><dd><a href={`mailto:${email}`}>{email}</a></dd></div>
      </dl>
    </article>
  </div>
}
