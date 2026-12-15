import type { Language } from '../context/LanguageContext'

export type HomeFile = { title: string | Record<Language, string>; src: string }
export type HomeContent = { photos: HomeFile[]; videos: HomeFile[]; articles: HomeFile[]; goals: Record<Language, string[]> }

export const collagePhotos = [
  { title: 'Åreskutan', sv: 'Arkivfoto av skidåkare på Åreskutan.', en: 'Archive photo of skiers on Åreskutan.' },
  { title: 'Edwin Lundbäck', sv: 'Porträtt från portfolion.', en: 'Portrait from the portfolio.' },
  { title: 'Dundret', sv: 'Vy över Dundret vid Gällivare.', en: 'View of Dundret near Gällivare.' },
  { title: 'Kalix', sv: 'Arkivfoto av Kalix kyrka.', en: 'Archive photo of Kalix Church.' },
  { title: 'Linköping', sv: 'Trähus i friluftsmuseet Gamla Linköping.', en: 'Wooden houses in the Gamla Linköping open-air museum.' },
  { title: 'Perth', sv: 'Cottesloe Beach i västra Australien.', en: 'Cottesloe Beach in Western Australia.' },
].map((photo, index) => ({ ...photo, src: `/hemmet/fotokollage/0${index + 1}.webp` }))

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
