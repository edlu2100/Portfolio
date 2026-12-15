import { useEffect, useRef, useState } from 'react'
import { FiArrowUpRight, FiChevronLeft, FiChevronRight, FiFileText, FiFilm, FiImage, FiUpload } from 'react-icons/fi'
import type { Language } from '../context/LanguageContext'
import { fileTitle, readHomeContent, type HomeFile } from './homeContent'

type LibraryKind = 'photos' | 'videos'

function useHomeFiles() {
  const [content, setContent] = useState<Awaited<ReturnType<typeof readHomeContent>> | null>(null)
  useEffect(() => {
    let active = true
    void readHomeContent().then(data => { if (active) setContent(data) })
    return () => { active = false }
  }, [])
  return content
}

export function DeskLibrary({ language }: { language: Language }) {
  const sv = language === 'sv'
  const content = useHomeFiles()
  const [kind, setKind] = useState<LibraryKind>('photos')
  const [index, setIndex] = useState(0)
  const [local, setLocal] = useState<Record<LibraryKind, HomeFile[]>>({ photos: [], videos: [] })
  const urls = useRef<string[]>([])
  const entries = [...(content?.[kind] ?? []), ...local[kind]]
  const file = entries[index] ?? entries[0]
  useEffect(() => () => urls.current.forEach(url => URL.revokeObjectURL(url)), [])

  function importFiles(input: HTMLInputElement) {
    const selected = Array.from(input.files ?? []).filter(file => file.type.startsWith(kind === 'photos' ? 'image/' : 'video/'))
    if (!selected.length) return
    const entries = selected.map(file => {
      const src = URL.createObjectURL(file)
      urls.current.push(src)
      return { title: file.name, src }
    })
    setIndex((content?.[kind]?.length ?? 0) + local[kind].length)
    setLocal(current => ({ ...current, [kind]: [...current[kind], ...entries] }))
    input.value = ''
  }

  return <section className="desk-library">
    <header>
      <div role="group" aria-label={sv ? 'Mediatyp' : 'Media type'}>
        <button type="button" aria-pressed={kind === 'photos'} onClick={() => { setKind('photos'); setIndex(0) }}><FiImage />{sv ? 'Bilder' : 'Photos'}</button>
        <button type="button" aria-pressed={kind === 'videos'} onClick={() => { setKind('videos'); setIndex(0) }}><FiFilm />{sv ? 'Videor' : 'Videos'}</button>
      </div>
      <label className="desk-library-import"><FiUpload />{sv ? 'Öppna fil' : 'Open file'}
        <input key={kind} type="file" accept={kind === 'photos' ? 'image/*' : 'video/*'} multiple onChange={event => importFiles(event.currentTarget)} />
      </label>
    </header>
    <div className="desk-library-view">
      {file ? kind === 'photos' ? <img key={file.src} src={file.src} alt={fileTitle(file, language)} />
        : <video key={file.src} src={file.src} title={fileTitle(file, language)} controls playsInline preload="metadata" />
        : <p>{content ? (kind === 'photos' ? (sv ? 'Inga bilder ännu.' : 'No photos yet.') : (sv ? 'Inga videor ännu.' : 'No videos yet.')) : (sv ? 'Laddar…' : 'Loading…')}</p>}
    </div>
    {file && <footer>
      <button type="button" disabled={index === 0} onClick={() => setIndex(current => current - 1)} aria-label={sv ? 'Föregående' : 'Previous'}><FiChevronLeft /></button>
      <span>{fileTitle(file, language)} · {index + 1}/{entries.length}</span>
      <button type="button" disabled={index >= entries.length - 1} onClick={() => setIndex(current => current + 1)} aria-label={sv ? 'Nästa' : 'Next'}><FiChevronRight /></button>
    </footer>}
  </section>
}

export function DeskAbout({ language }: { language: Language }) {
  const sv = language === 'sv'
  const content = useHomeFiles()
  return <section className="desk-project desk-archive">
    {content?.articles.length ? <ul>{content.articles.map((file, index) => <li key={index}>
      <a href={file.src} target="_blank" rel="noreferrer"><FiFileText />{fileTitle(file, language)}<FiArrowUpRight /></a>
    </li>)}</ul> : <p>{content ? (sv ? 'Inga artiklar har lagts till ännu.' : 'No articles have been added yet.') : (sv ? 'Laddar…' : 'Loading…')}</p>}
  </section>
}
