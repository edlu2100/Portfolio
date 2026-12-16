import type { Language } from '../context/LanguageContext'

export type HomeFile = { title: string | Record<Language, string>; src: string }
export type HomeContent = { photos: HomeFile[]; videos: HomeFile[]; articles: HomeFile[]; goals: Record<Language, string[]> }

export const collagePhotos = [
  { title: 'Coral Bay', sv: 'Stranden vid Coral Bay i Western Australia.', en: 'The beach at Coral Bay, Western Australia.', src: '/hemmet/fotokollage/01.webp' },
  { title: 'Monkey Mia', sv: 'Delfin vid Monkey Mia.', en: 'A dolphin at Monkey Mia.', src: '/hemmet/fotokollage/foto-1.webp' },
  { title: 'Noosa Coastal Walk', sv: 'Längs Noosa Coastal Walk.', en: 'Along the Noosa Coastal Walk.', src: '/hemmet/fotokollage/foto-2.webp' },
  { title: 'Sydney Opera House', sv: 'Operahuset i Sydney.', en: 'The Sydney Opera House.', src: '/hemmet/fotokollage/foto-3.webp' },
  { title: 'Swedish Championships, Åre', sv: 'Jag tävlar i storslalom under SM i Åre.', en: 'Racing giant slalom at the Swedish Championships in Åre.', src: '/hemmet/fotokollage/foto-5.webp' },
]

const empty: HomeContent = { photos: [], videos: [], articles: [], goals: { en: [], sv: [] } }
let request: Promise<HomeContent> | undefined

function files(value: unknown): HomeFile[] {
  if (!Array.isArray(value)) return []
  return value.filter((file): file is HomeFile =>
    (typeof file?.title === 'string' || (typeof file?.title?.en === 'string' && typeof file?.title?.sv === 'string')) &&
    typeof file?.src === 'string' && (/^\/(?!\/)/.test(file.src) || /^https:\/\//.test(file.src)))
}

function goals(value: unknown) {
  return Array.isArray(value) ? value.filter((line): line is string => typeof line === 'string' && Boolean(line.trim())) : []
}

export function readHomeContent() {
  request ??= fetch('/hemmet/desktop.json').then(response => {
    if (!response.ok) throw new Error('Home content')
    return response.json()
  }).then(data => ({
    photos: files(data?.photos),
    videos: files(data?.videos),
    articles: files(data?.articles),
    goals: { en: goals(data?.goals?.en), sv: goals(data?.goals?.sv) },
  })).catch(() => empty)
  return request
}

export function fileTitle(file: HomeFile, language: Language) {
  return typeof file.title === 'string' ? file.title : file.title[language]
}
