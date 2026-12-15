import { useEffect, useState } from 'react'
import type { Language } from '../context/LanguageContext'
import { collagePhotos, readHomeContent, type HomeContent } from './homeContent'

export function HomeGoals({ language }: { language: Language }) {
  const [goals, setGoals] = useState<HomeContent['goals']>()
  useEffect(() => {
    let active = true
    void readHomeContent().then(content => { if (active) setGoals(content.goals) })
    return () => { active = false }
  }, [])
  const sv = language === 'sv'
  return <section className="world-goals">
    <h2 id="world-dialog-title">{sv ? 'Mål' : 'Goals'}</h2>
    {!goals ? <p role="status">{sv ? 'Hämtar mål…' : 'Loading goals…'}</p> : goals[language].length > 0
      ? <ul>{goals[language].map((goal, index) => <li key={index}>{goal}</li>)}</ul>
      : <p>{sv ? 'Inga mål har lagts till ännu.' : 'No goals have been added yet.'}</p>}
  </section>
}

export function HomeCollage({ language, targets }: { language: Language; targets: (HTMLDivElement | null)[] }) {
  const [selected, setSelected] = useState<number | null>(null)
  const sv = language === 'sv'
  return <section className="world-collage" aria-label={sv ? 'Fotokollage' : 'Photo collage'}>
    {collagePhotos.map(({ src, title, ...description }, index) => (
      <div key={src} className="world-collage-target" ref={element => { targets[index] = element }}>
        <button type="button" aria-label={title} aria-describedby={`world-photo-info-${index}`}
          aria-pressed={selected === index} onClick={() => setSelected(current => current === index ? null : index)} />
        <div className="world-collage-caption" id={`world-photo-info-${index}`}>
          <strong aria-hidden="true">{title}</strong>
          <span>{description[language]}</span>
        </div>
      </div>
    ))}
    <a className="world-photo-credit" href="/hemmet/fotokollage/fotokallor.txt" target="_blank" rel="noreferrer">
      {sv ? 'Fotokällor' : 'Photo credits'}
    </a>
  </section>
}
