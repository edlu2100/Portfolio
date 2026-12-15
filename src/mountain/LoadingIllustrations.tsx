import type { Language } from '../context/LanguageContext'

const digitReels = [100, 10, 1].map(place => ({
  place,
  digits: Array.from({ length: 100 / place + 1 }, (_, step) => (
    <span key={step}>{step === 0 && place > 1 ? '' : step % 10}</span>
  )),
}))

export function LoadingPercent({ progress }: { progress: number }) {
  const value = Math.floor(progress)
  const fraction = progress - value
  const travel = fraction * fraction * (3 - 2 * fraction)
  const tensOpacity = Math.min(1, Math.max(0, value - 9 + travel))
  const hundredsOpacity = Math.min(1, Math.max(0, value - 99 + travel))
  const emptyPlaces = 2 - tensOpacity - hundredsOpacity

  return (
    <div className="world-loading-percent" aria-hidden="true">
      <div className="world-loading-counter" style={{ transform: `translateX(${-emptyPlaces / 2}ch)` }}>
        {digitReels.map(({ place, digits }) => {
          const current = Math.floor(value / place)
          const next = Math.floor(Math.min(100, value + 1) / place)
          const offset = current + (next - current) * travel
          const opacity = place === 100 ? hundredsOpacity : place === 10 ? tensOpacity : 1
          return (
            <span className="world-loading-digit" style={{ opacity }} key={place}>
              <span className="world-loading-reel" style={{ transform: `translateY(calc(-${offset} * var(--loading-digit-height)))` }}>
                {digits}
              </span>
            </span>
          )
        })}
        <span className="world-loading-percent-sign">%</span>
      </div>
      <span className="world-loading-percent-static">{value}<span className="world-loading-percent-sign">%</span></span>
    </div>
  )
}

export function LoadingSkier({ progress }: { progress: number }) {
  return (
    <svg className="world-loading-skier" style={{ left: `${progress}%` }} data-ready={progress >= 100}
      viewBox="0 0 104 76" aria-hidden="true">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 64h51q8 0 11-4" stroke="#90aab9" strokeWidth="2" />
        <path d="m43 47 12 6-7 8h7" stroke="#66869e" strokeWidth="6" />
        <path d="m42 47 17 7-5 12" stroke="#94b7cc" strokeWidth="7" />
        <path d="M53 66h9" stroke="#eadfc5" strokeWidth="4" />
        <path d="M27 69h57q8 0 11-5" stroke="#f8e6bf" strokeWidth="2.5" />
        <g className="world-skier-torso">
          <g className="world-skier-arm world-skier-arm--far">
            <path d="m54 31 8 10 8-1" stroke="#b48f58" strokeWidth="5" />
            <g className="world-skier-grip world-skier-grip--far">
              <path d="m72 36-16 29m-2-5 6 3" stroke="#a8bdc9" strokeWidth="1.5" />
            </g>
            <circle cx="70" cy="40" r="2.5" fill="#466a82" />
          </g>
          <path d="M40 43 50 30q4-6 10-3l4 4-12 17q-3 4-9 2c-4-1-5-4-3-7Z" fill="#d9aa67" />
          <path d="M40 44 51 30q3-4 7-3l-5 6-9 16Z" fill="#f3d9a5" />
          <path d="m60 29 4-5" stroke="#dbc8a4" strokeWidth="5" />
          <path d="M60 19a8 8 0 0 1 16-1l-1 6-5 3-6-2Z" fill="#e1c49c" />
          <path d="M59 21v-3a9 9 0 0 1 18 0v2l-8-1-3 4Z" fill="#f5ead5" />
          <path d="m68 20 9 1-1 3-7-1Z" fill="#476881" />
          <g className="world-skier-arm">
            <path d="m57 31 9 10 10-4" stroke="#f2cb8e" strokeWidth="6" />
            <g className="world-skier-grip">
              <path d="m78 33-14 33m-2-5 6 3" stroke="#f5ead5" strokeWidth="1.7" />
            </g>
            <circle cx="76" cy="37" r="2.9" fill="#638ba3" />
          </g>
        </g>
      </g>
    </svg>
  )
}

function MouseSymbol({ x, y = 0 }: { x: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="0" y="0" width="24" height="35" rx="11" />
      <path d="M1 15h22M12 1v3m0 7v4" />
      <rect x="10" y="4" width="4" height="7" rx="2" className="world-loading-input-accent" />
    </g>
  )
}

export function LoadingTips({ language }: { language: Language }) {
  const sv = language === 'sv'
  return (
    <div className="world-loading-tips">
      <div>
        <svg className="world-loading-tip-icon" viewBox="0 0 104 52" aria-hidden="true">
          <MouseSymbol x={40} y={7} />
          <path d="M29 24H13m5-5-5 5 5 5m57-5h16m-5-5 5 5-5 5" />
        </svg>
        <p><span className="world-loading-desktop-tip">{sv ? 'Dra kartan för att rotera. Scrolla för att zooma.' : 'Drag the map to rotate. Scroll to zoom.'}</span>
          <span className="world-loading-touch-tip">{sv ? 'Dra kartan för att rotera. Nyp med två fingrar eller använd zoomknapparna.' : 'Drag the map to rotate. Pinch or use the zoom buttons.'}</span></p>
      </div>
      <div>
        <svg className="world-loading-tip-icon" viewBox="0 0 104 52" aria-hidden="true">
          <MouseSymbol x={12} y={7} />
          <path className="world-loading-input-accent" d="M46 10v17m-4-4 4 4 4-4" />
          <rect x="55" y="24" width="18" height="18" rx="4" />
          <rect x="77" y="24" width="18" height="18" rx="4" />
          <path d="M68 33h-8m3-3-3 3 3 3m19-3h8m-3-3 3 3-3 3" />
        </svg>
        <p><span className="world-loading-desktop-tip">{sv ? 'Scrolla nedåt för att åka. Styr med vänster och höger pil.' : 'Scroll down to ski. Steer with the left and right arrow keys.'}</span>
          <span className="world-loading-touch-tip">{sv ? 'Svep uppåt för att åka vidare. Svep åt sidan för att styra.' : 'Swipe up to ski on. Swipe sideways to steer.'}</span></p>
      </div>
      <div>
        <svg className="world-loading-tip-icon" viewBox="0 0 104 52" aria-hidden="true">
          <rect x="27" y="8" width="17" height="17" rx="3" />
          <rect x="7" y="28" width="17" height="17" rx="3" />
          <rect x="27" y="28" width="17" height="17" rx="3" />
          <rect x="47" y="28" width="17" height="17" rx="3" />
          <g className="world-loading-key-labels">
            <text x="35.5" y="17">W</text>
            <text x="15.5" y="37">A</text>
            <text x="35.5" y="37">S</text>
            <text x="55.5" y="37">D</text>
          </g>
          <MouseSymbol x={73} y={10} />
        </svg>
        <p><span className="world-loading-desktop-tip">{sv ? 'Dra för att titta runt. Välj Börja gå och använd WASD eller piltangenterna.' : 'Drag to look around. Select Start walking and use WASD or the arrow keys.'}</span>
          <span className="world-loading-touch-tip">{sv ? 'Dra för att titta runt. Välj Börja gå och håll in pilarna på skärmen.' : 'Drag to look around. Select Start walking and hold the on-screen arrows.'}</span></p>
      </div>
    </div>
  )
}
