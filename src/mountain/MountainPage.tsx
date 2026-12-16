import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import {
  FiArrowLeft, FiBookOpen, FiChevronDown, FiChevronUp, FiCompass, FiCrosshair, FiFileText, FiHome, FiImage, FiGrid, FiList, FiLock, FiLogOut, FiTarget,
  FiMaximize2, FiMinimize2, FiMonitor, FiMoon, FiPause, FiPlay, FiRotateCcw, FiSun, FiX, FiZoomIn, FiZoomOut, FiInfo,
  FiTool, FiEdit3, FiMail, FiExternalLink,
} from 'react-icons/fi'
import { useLanguage } from '../context/LanguageContext'
import { useTheme } from '../context/ThemeContext'
import { useMobile } from '../hooks/useMobile'
import { translations } from '../i18n/translations'
import type { ExpItem } from '../components/experience/ExperienceCard'
import type { EduItem } from '../components/education/EducationCard'
import { copy, futureChapter } from './copy'
import { useMountainMusic } from './Music'
import { MacDesk, PdfIcon, ResumeViewer, resumePath } from './Desk'
import { HomeCollage } from './HomeWall'
import { LoadingPercent, LoadingSkier, LoadingTips } from './LoadingIllustrations'
import { landmarks, seededRandom, slalomGates, type Landmark } from './routes'
import type { Controls, Mode, RoomPin, WorkshopView } from './scene'
import { getWorkshopProjects, getWorkshopText, type WorkshopPin, type WorkshopProjectKey } from './workshopContent'

const stars = (() => {
  const random = seededRandom(2026)
  return Array.from({ length: 86 }, () => ({
    left: `${random() * 100}%`, top: `${random() * 69}%`, opacity: 0.21 + random() * 0.56,
    width: random() > 0.95 ? 2 : 1,
  }))
})()

const destinations = ['lift', 'slalom', 'studio', 'workshop'] as const
const workshopObjectPins = [
  { name: 'toolbox', Icon: FiTool },
  { name: 'ideas', Icon: FiEdit3 },
  { name: 'contact', Icon: FiMail },
] as const
const configuratorColors = [
  { key: 'glacier', label: { en: 'Glacier', sv: 'Glaciär' }, color: '#78969a' },
  { key: 'forest', label: { en: 'Forest', sv: 'Skog' }, color: '#62775e' },
  { key: 'clay', label: { en: 'Clay', sv: 'Lera' }, color: '#ad7762' },
] as const
const configuratorSizes = {
  en: [{ value: 'compact', label: 'Compact' }, { value: 'standard', label: 'Standard' }, { value: 'extended', label: 'Extended' }],
  sv: [{ value: 'compact', label: 'Kompakt' }, { value: 'standard', label: 'Standard' }, { value: 'extended', label: 'Förlängd' }],
} as const
const newestFirst = (a: { startDate: string }, b: { startDate: string }) => b.startDate.localeCompare(a.startDate)
const courseExperience = {
  sv: [...translations.sv.experience.items].sort(newestFirst),
  en: [...translations.en.experience.items].sort(newestFirst),
}

type DialogContent = { kind: 'gate'; item: ExpItem } | { kind: 'education'; item: EduItem } | { kind: 'workshop-project'; key: WorkshopProjectKey } | { kind: 'future' | 'mine' | 'fallback' | 'cv' | 'credits' | 'workshop-toolbox' | 'workshop-ideas' | 'workshop-contact' }

function LandmarkIcon({ name }: { name: Landmark }) {
  if (name === 'future') return <FiLock aria-hidden="true" />
  if (name === 'studio') return <FiHome aria-hidden="true" />
  if (name === 'workshop') return <FiTool aria-hidden="true" />
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'lift' && <path d="m3 6 18-3M12 5v4m-5.8 2.4 1.7-2.1h8.2l1.7 2.1 1 4.7v2.2l-1.6 1.5H6.8l-1.6-1.5v-2.2l1-4.7ZM6 15.5h12m-6-5.9v5.9" />}
      {name === 'slalom' && <path d="M5.5 4v16m13-16v16m-13-14h13v6h-13" />}
    </svg>
  )
}

function IconButton({ label, onClick, className = '', children }: { label: string; onClick: (event: MouseEvent<HTMLButtonElement>) => void; className?: string; children: ReactNode }) {
  return <button type="button" className={`world-button ${className}`} aria-label={label} title={label} onClick={onClick}>{children}</button>
}

function lookWithMouse(state: Controls, x: number, y: number, limit: number, sensitivity = 1) {
  state.lookX -= x * 0.008 * sensitivity
  state.lookY = Math.min(limit, Math.max(-limit, state.lookY - y * 0.006 * sensitivity))
}

export default function MountainPage() {
  const { language, setLanguage } = useLanguage()
  const compactLayout = useMobile(701)
  const text = copy[language]
  const experience = translations[language].experience
  const education = translations[language].education
  const items = courseExperience[language]
  const workshopText = getWorkshopText(language)
  const workshopProjects = getWorkshopProjects(language)
  const mineItem = items.find(item => item.company === 'LKAB')
  const gates = slalomGates(items.length)
  const stops = [0, ...gates.map(gate => gate.stop), 1]
  const future = futureChapter?.[language]
  const closed = !future
  const contact = `mailto:edwinlundback@gmail.com?subject=${encodeURIComponent(language === 'sv' ? 'Jobberbjudande' : 'Job offer')}`
  const { playing, setVisible: setMusicVisible } = useMountainMusic()
  const { theme, toggleTheme } = useTheme()
  const [mode, setMode] = useState<Mode>('map')
  const entryFrom = useRef<'map' | 'explore'>('map')
  const [step, setStep] = useState(0)
  const [settled, setSettled] = useState(0)
  const [paused, setPaused] = useState(true)
  const [auto, setAuto] = useState(false)
  const [boardingLift, setBoardingLift] = useState(false)
  const [educationStep, setEducationStep] = useState(0)
  const [available, setAvailable] = useState<'loading' | 'yes' | 'no'>('loading')
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [loadingVisible, setLoadingVisible] = useState(true)
  const loadingStartedAt = useRef(performance.now())
  const [panHintVisible, setPanHintVisible] = useState(() => {
    try { return window.localStorage.getItem('berget-pan-hint-dismissed') !== 'true' } catch { return true }
  })
  const [dialog, setDialog] = useState<DialogContent | null>(null)
  const [dragging, setDragging] = useState(false)
  const [futureTip, setFutureTip] = useState(false)
  const [studioPlan, setStudioPlan] = useState(false)
  const [studioWalkMode, setStudioWalkMode] = useState(false)
  const [studioDesk, setStudioDesk] = useState(false)
  const [studioWide, setStudioWide] = useState(false)
  const deskExpanded = compactLayout || studioWide
  const [studioCollage, setStudioCollage] = useState(false)
  const [studioGoals, setStudioGoals] = useState(false)
  const [workshopView, setWorkshopView] = useState<WorkshopView>('room')
  const previousWorkshopView = useRef<Exclude<WorkshopView, 'projects'>>('room')
  const [workshopWalkMode, setWorkshopWalkMode] = useState(false)
  const [configuratorColor, setConfiguratorColor] = useState<(typeof configuratorColors)[number]['key']>('glacier')
  const [configuratorSize, setConfiguratorSize] = useState<(typeof configuratorSizes.en)[number]['value']>('standard')
  const [mouseLocked, setMouseLocked] = useState(false)
  const [mouseLockFailed, setMouseLockFailed] = useState(false)
  const [aimLabel, setAimLabel] = useState('')
  const tipTimer = useRef<number | undefined>(undefined)
  const host = useRef<HTMLDivElement>(null)
  const interaction = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLElement>(null)
  const gateMarker = useRef<HTMLDivElement>(null)
  const dialogElement = useRef<HTMLDialogElement>(null)
  const dialogBody = useRef<HTMLDivElement>(null)
  const pins = useRef<Record<Landmark, HTMLButtonElement | null>>({ slalom: null, future: null, lift: null, studio: null, workshop: null, mine: null })
  const deskPins = useRef<Record<RoomPin, HTMLButtonElement | null>>({ cv: null, monitor: null, door: null, garage: null, goals: null, collage: null })
  const workshopPinRefs = useRef<Record<WorkshopPin, HTMLButtonElement | null>>({ app: null, ai: null, shopify: null, biglenz: null, mountain: null, monitoring: null, portal: null, toolbox: null, ideas: null, contact: null })
  const garageDoor = useRef<HTMLButtonElement>(null)
  const projectTableButton = useRef<HTMLButtonElement>(null)
  const collageTargets = useRef<(HTMLDivElement | null)[]>([])
  const collageTrigger = useRef<HTMLButtonElement | null>(null)
  const collageBack = useRef<HTMLButtonElement>(null)
  const finishPin = useRef<HTMLButtonElement>(null)
  const deskScreen = useRef<HTMLDivElement>(null)
  const engine = useRef<ReturnType<typeof import('./scene')['mountMountain']> | null>(null)
  const controls = useRef<Controls>({ mode, theme, language, target: 0, steer: 0, lookX: 0, lookY: 0, roomForward: 0, roomStrafe: 0, musicPlaying: false, studioPlan: false, studioWalkMode: false, studioDesk: false, studioWide: false, studioCollage: false, studioGoals: false, workshopView: 'room', workshopWalkMode: false, mouseLocked: false, paused: true, gate: null })
  const aimTarget = useRef<HTMLButtonElement | null>(null)
  const mouseReleasedAt = useRef(-Infinity)
  const gesture = useRef<{ id: number; x: number; y: number; lastX: number; lastY: number; axis?: 'horizontal' | 'vertical' } | null>(null)
  const mouseLook = useRef<{ x: number; y: number } | null>(null)
  const touchPoints = useRef(new Map<number, [number, number]>())
  const pinchDistance = useRef(0)
  const wheel = useRef({ lastEvent: 0, amount: 0, direction: 0, stepped: false })
  const keys = useRef(new Set<string>())
  const crossingGarageDoor = useRef(false)
  const trigger = useRef<HTMLElement | null>(null)
  const changeStep = useRef<(direction: number) => void>(() => {})
  const isSkiing = mode === 'slalom'
  const exploring = mode === 'explore'
  const studioFirstPersonView = mode === 'studio' && !studioPlan && !studioDesk && !studioCollage && !studioGoals
  const workshopProjectsView = mode === 'workshop' && workshopView === 'projects'
  const projectViewLabel = workshopProjectsView ? workshopText.back : workshopText.allProjects
  const workshopFirstPersonView = mode === 'workshop' && workshopView === 'room'
  const walking = exploring || (studioFirstPersonView && studioWalkMode) || (workshopFirstPersonView && workshopWalkMode)
  const looksAround = mode === 'lift' || walking || studioFirstPersonView || workshopFirstPersonView
  const canOrbit = mode === 'map' || (mode === 'studio' && studioPlan && !studioDesk && !studioCollage && !studioGoals) || (mode === 'workshop' && workshopView === 'overview')
  const zoomStep = mode === 'map' && compactLayout ? 1.5 : 1
  const mouseLockSupported = 'pointerLockElement' in document && typeof Element.prototype.requestPointerLock === 'function'
  const goalsLabel = language === 'sv' ? 'Mål' : 'Goals'
  const collageLabel = language === 'sv' ? 'Fotokollage' : 'Photo collage'
  const backToRoomLabel = language === 'sv' ? 'Tillbaka till rummet' : 'Back to the room'
  const toGarageLabel = language === 'sv' ? 'Till garaget' : 'To the garage'
  const toHomeLabel = language === 'sv' ? 'Till hemmet' : 'To the house'
  const backToProjectsLabel = language === 'sv' ? 'Tillbaka till projekten' : 'Back to projects'
  const mouseHint = mouseLocked
    ? (language === 'sv' ? 'Esc släpper musen' : 'Esc releases the mouse')
    : mouseLockSupported && !mouseLockFailed
      ? (language === 'sv' ? 'Klicka i vyn för att styra blicken' : 'Click the view to look around')
      : (language === 'sv' ? 'Rör musen för att se dig omkring' : 'Move the mouse to look around')
  const walkingHint = <>
    <span>{language === 'sv' ? 'WASD eller piltangenter' : 'WASD or arrow keys'} · {mouseHint}</span>
    <span>{language === 'sv' ? 'Dra för att titta runt. Håll in pilarna för att gå.' : 'Drag to look around. Hold the arrows to walk.'}</span>
  </>
  const sequence = stops
  const target = sequence[step] ?? 0
  const educationItem = education.items[educationStep]
  const educationCount = education.items.length
  const changeEducationStep = useRef<(direction: number) => void>(() => {})
  const exitLabel = !exploring && entryFrom.current === 'explore'
    ? (language === 'sv' ? 'Tillbaka ut' : 'Back outside')
    : (language === 'sv' ? 'Bergskartan' : 'Mountain map')
  const classicLabel = language === 'sv' ? 'Klassiska portfolion' : 'Classic portfolio'
  const classicHref = language === 'sv' ? '/?view=classic&lang=sv' : '/?view=classic'
  const landmarkHints: Record<Landmark, string> = language === 'sv' ? {
    lift: 'Gondolliften upp till toppen. Läs om min utbildning under turen.',
    slalom: 'Min arbetslivserfarenhet och erfarenheterna från elitsatsningen.',
    future: closed ? 'Avstängt lavinområde. Nästa kapitel läggs till här.' : 'Ett framtida kapitel.',
    studio: 'Om mig: mitt hem, datorn, CV:t, foton och mål.',
    workshop: 'Utforska mjukvaran, AI-lösningarna och de digitala produkter jag har byggt.',
    mine: 'Gruvingången som representerar min tid på LKAB.',
  } : {
    lift: 'The gondola to the summit. Read about my education during the ride.',
    slalom: 'My work experience and alpine racing background.',
    future: closed ? 'Closed avalanche area. The next chapter will appear here.' : 'A future chapter.',
    studio: 'About me: my home, computer, resumé, photos and goals.',
    workshop: 'Explore the software, AI solutions and digital products I have built.',
    mine: 'The mine entrance representing my time at LKAB.',
  }
  const activeGate = mode === 'slalom' && step > 0 && step <= items.length && settled === target ? step - 1 : null
  const selectedItem = activeGate === null ? null : items[activeGate]
  const finish = isSkiing && step === sequence.length - 1 && settled === 1
  const loadingSteps = language === 'sv'
    ? ['Pisterna pistas', 'Liften öppnas', 'Stugorna tänds', 'Portarna sätts ut', 'Världen laddas färdigt', 'Berget är redo']
    : ['Grooming the pistes', 'Opening the lift', 'Lighting the cabins', 'Setting the gates', 'Finishing the mountain', 'The mountain is ready']
  const loadingStep = loadingProgress >= 100 ? 5 : loadingProgress >= 80 ? 4 : loadingProgress >= 60 ? 3 : loadingProgress >= 40 ? 2 : loadingProgress >= 20 ? 1 : 0
  const readyToStart = available === 'yes' && loadingProgress >= 100

  useEffect(() => setMusicVisible(!loadingVisible), [loadingVisible, setMusicVisible])

  useEffect(() => {
    document.title = `${language === 'sv' ? 'Berget' : 'The Mountain'} | Edwin Lundbäck`
  }, [language])

  useEffect(() => {
    if (available === 'no') {
      setLoadingVisible(false)
      return
    }
    setLoadingVisible(true)
    const minimumDuration = 8200
    const finishDuration = 540
    const started = loadingStartedAt.current
    let frame = 0
    let lastUpdate = 0
    let finishStarted: number | undefined
    const advance = (now: number) => {
      const elapsed = now - started
      if (available === 'yes' && elapsed >= minimumDuration) finishStarted ??= now
      const progress = finishStarted === undefined
        ? Math.min(94, (elapsed / minimumDuration) * 94)
        : Math.min(100, 94 + ((now - finishStarted) / finishDuration) * 6)
      if (now - lastUpdate >= 30 || progress === 100) {
        lastUpdate = now
        setLoadingProgress(current => Math.max(current, progress))
      }
      if (progress < 100) frame = window.requestAnimationFrame(advance)
    }
    frame = window.requestAnimationFrame(advance)
    return () => window.cancelAnimationFrame(frame)
  }, [available])

  function lockMouse(event: MouseEvent) {
    const surface = interaction.current
    const input = event.nativeEvent
    if (!surface || !input.isTrusted || !mouseLockSupported || !window.matchMedia('(any-pointer: fine)').matches
      || ('pointerType' in input && input.pointerType === 'touch') || document.pointerLockElement) return
    try {
      void Promise.resolve(surface.requestPointerLock()).catch(() => setMouseLockFailed(true))
    } catch { setMouseLockFailed(true) }
  }

  useEffect(() => {
    const surface = interaction.current
    if (!surface) return
    function onLockChange() {
      const active = document.pointerLockElement === surface
      if (controls.current.mouseLocked && !active) mouseReleasedAt.current = performance.now()
      controls.current.mouseLocked = active
      mouseLook.current = null
      if (active) setMouseLockFailed(false)
      else {
        aimTarget.current = null
        setAimLabel('')
      }
      setMouseLocked(active)
    }
    function onMouseMove(event: globalThis.MouseEvent) {
      if (document.pointerLockElement === surface) lookWithMouse(controls.current, event.movementX, event.movementY, 1.42, 0.5)
    }
    function onLockError() { setMouseLockFailed(true) }
    document.addEventListener('pointerlockchange', onLockChange)
    document.addEventListener('pointerlockerror', onLockError)
    document.addEventListener('mousemove', onMouseMove)
    return () => {
      document.removeEventListener('pointerlockchange', onLockChange)
      document.removeEventListener('pointerlockerror', onLockError)
      document.removeEventListener('mousemove', onMouseMove)
      if (document.pointerLockElement === surface) document.exitPointerLock()
    }
  }, [])

  useEffect(() => {
    if (mouseLocked && (!walking || dialog || available !== 'yes') && document.pointerLockElement === interaction.current) {
      document.exitPointerLock()
    }
  }, [mouseLocked, walking, dialog, available])

  function moveTo(nextMode: Mode, { walkThrough = false } = {}) {
    const current = controls.current.mode
    crossingGarageDoor.current = walkThrough
    if ((current === 'map' || current === 'explore') && nextMode !== 'map' && nextMode !== 'explore') entryFrom.current = current
    if (!walkThrough && (nextMode === 'studio' || nextMode === 'workshop') && document.pointerLockElement === interaction.current) document.exitPointerLock()
    setMode(nextMode)
    setBoardingLift(nextMode === 'lift')
    setStep(0)
    if (nextMode === 'lift') setEducationStep(0)
    setSettled(-1)
    setAuto(false)
    setStudioWalkMode(walkThrough && nextMode === 'studio')
    setStudioGoals(false)
    if (nextMode === 'studio') setStudioPlan(false)
    setWorkshopView('room')
    previousWorkshopView.current = 'room'
    setWorkshopWalkMode(walkThrough && nextMode === 'workshop')
    setStudioDesk(false)
    setStudioWide(false)
    setStudioCollage(false)
    collageTrigger.current = null
    controls.current.steer = 0
    controls.current.lookX = controls.current.lookY = 0
    if (!walkThrough) {
      keys.current.clear()
      controls.current.roomForward = controls.current.roomStrafe = 0
      gesture.current = null
      touchPoints.current.clear()
      pinchDistance.current = 0
    }
    wheel.current = { lastEvent: 0, amount: 0, direction: 0, stepped: false }
    window.clearTimeout(tipTimer.current)
    tipTimer.current = undefined
    setFutureTip(false)
  }

  changeStep.current = direction => {
    if (available !== 'yes' || dialogElement.current?.open) return
    if (!isSkiing || (step !== 0 && target !== settled)) return
    setAuto(false)
    setStep(current => Math.min(sequence.length - 1, Math.max(0, current + direction)))
  }
  changeEducationStep.current = direction => {
    if (available !== 'yes' || dialogElement.current?.open) return
    setEducationStep(current => Math.min(education.items.length - 1, Math.max(0, current + direction)))
  }

  useEffect(() => {
    Object.assign(controls.current, { mode, theme, language, target, gate: activeGate, musicPlaying: playing, studioPlan, studioWalkMode, studioDesk, studioWide: deskExpanded, studioCollage, studioGoals, workshopView, workshopWalkMode, paused: paused || Boolean(dialog) || studioCollage })
  }, [mode, theme, language, target, activeGate, playing, studioPlan, studioWalkMode, studioDesk, deskExpanded, studioCollage, studioGoals, workshopView, workshopWalkMode, paused, dialog])

  useEffect(() => {
    const renderHost = host.current
    const marker = gateMarker.current
    if (!renderHost || !marker) return
    const request = new AbortController()
    void import('./scene').then(async ({ mountMountain, loadTerrainAsset }) => {
      const terrain = await loadTerrainAsset(request.signal)
      if (request.signal.aborted) return
      engine.current = mountMountain({
        host: renderHost,
        gateMarker: marker,
        pins: pins.current,
        deskPins: deskPins.current,
        workshopPins: workshopPinRefs.current,
        projectTableButton: () => projectTableButton.current,
        garageDoor: () => garageDoor.current,
        collageTargets: collageTargets.current,
        finishPin: () => finishPin.current,
        monitor: () => deskScreen.current,
        gateCount: items.length,
        educationCount,
        closure: closed,
        controls: () => controls.current,
        onAim: target => {
          aimTarget.current = target
          setAimLabel(target?.getAttribute('aria-label') ?? '')
        },
        onSettled: setSettled,
        onBoardingDone: () => setBoardingLift(false),
        onEducationStage: stage => setEducationStep(stage),
        onLiftDone: () => moveTo('approach'),
        onApproachDone: () => moveTo('slalom'),
        onReturnDone: () => moveTo('lift'),
        onGaragePassage: destination => moveTo(destination, { walkThrough: true }),
        onUnavailable: () => { moveTo('map'); setAvailable('no') },
      }, terrain)
      setAvailable('yes')
    }).catch(() => {
      if (!request.signal.aborted) setAvailable('no')
    })
    return () => {
      request.abort()
      engine.current?.dispose()
      engine.current = null
    }
  }, [closed, items.length, educationCount])

  useEffect(() => {
    if (!isSkiing || !auto || dialog || target !== settled) return
    if (step === sequence.length - 1) {
      setAuto(false)
      return
    }
    const timer = window.setTimeout(() => setStep(current => current + 1), step === 0 ? 160 : 3500)
    return () => window.clearTimeout(timer)
  }, [auto, dialog, isSkiing, mode, sequence.length, settled, step, target])

  useEffect(() => {
    const element = stage.current
    if (!element) return
    function onWheel(event: WheelEvent) {
      const current = controls.current.mode
      const panel = (event.target as Element).closest<HTMLElement>('[data-panel]')
      if (dialogElement.current?.open || (panel && (current !== 'slalom' || panel.scrollHeight > panel.clientHeight + 1))) return
      const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? innerHeight : 1
      const delta = event.deltaY * unit
      if (current === 'map' || current === 'studio' || current === 'workshop') {
        if (controls.current.studioDesk || controls.current.studioCollage || (current === 'workshop' && controls.current.workshopView === 'projects')) return
        event.preventDefault()
        engine.current?.zoom(Math.max(-1.6, Math.min(1.6, (delta || event.deltaX * unit) / 120)))
        return
      }
      if (current !== 'slalom' || event.ctrlKey || !delta || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      event.preventDefault()
      const now = performance.now()
      const direction = Math.sign(delta)
      if (now - wheel.current.lastEvent > 200 || wheel.current.direction !== direction) {
        wheel.current.amount = 0
        wheel.current.stepped = false
      }
      wheel.current.lastEvent = now
      wheel.current.direction = direction
      wheel.current.amount = Math.max(-115, Math.min(115, wheel.current.amount + delta))
      if (!wheel.current.stepped && Math.abs(wheel.current.amount) >= 36) {
        changeStep.current(delta > 0 ? 1 : -1)
        wheel.current.stepped = true
        wheel.current.amount = 0
      }
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [])

  useEffect(() => {
    const updateSteering = () => {
      controls.current.steer = Number(keys.current.has('arrowright') || keys.current.has('d'))
        - Number(keys.current.has('arrowleft') || keys.current.has('a'))
    }
    const updateWalking = () => {
      controls.current.roomForward = Number(keys.current.has('w') || keys.current.has('arrowup'))
        - Number(keys.current.has('s') || keys.current.has('arrowdown'))
      controls.current.roomStrafe = Number(keys.current.has('d') || keys.current.has('arrowright'))
        - Number(keys.current.has('a') || keys.current.has('arrowleft'))
    }
    function onKey(event: KeyboardEvent) {
      if (dialogElement.current?.open || event.ctrlKey || event.altKey || event.metaKey) return
      const key = event.key.toLowerCase()
      if (key === 'escape' && mode !== 'map') {
        if (document.pointerLockElement === interaction.current && controls.current.mouseLocked) {
          event.preventDefault()
          document.exitPointerLock()
          return
        }
        if (event.repeat || (walking && performance.now() - mouseReleasedAt.current < 350)) return
        if (studioCollage) setStudioCollage(false)
        else if (studioWide) setStudioWide(false)
        else if (studioDesk) setStudioDesk(false)
        else if (studioFirstPersonView && studioWalkMode) setStudioWalkMode(false)
        else if (workshopProjectsView) setWorkshopView(previousWorkshopView.current)
        else if (mode === 'workshop' && workshopView === 'overview') setWorkshopView('room')
        else if (mode === 'workshop' && workshopWalkMode) setWorkshopWalkMode(false)
        else moveTo(exploring ? 'map' : entryFrom.current)
        return
      }
      if (available !== 'yes') return
      if (walking && controls.current.mouseLocked && (key === 'e' || key === 'enter')) {
        event.preventDefault()
        if (!event.repeat) aimTarget.current?.click()
        return
      }
      const arrowKey = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)
      if (walking && (arrowKey || ['w', 'a', 's', 'd'].includes(key))) {
        event.preventDefault()
        keys.current.add(key)
        updateWalking()
        return
      }
      if (mode === 'lift' && arrowKey) {
        event.preventDefault()
        const x = controls.current.lookX + (key === 'arrowright' ? -0.19 : key === 'arrowleft' ? 0.19 : 0)
        const y = controls.current.lookY + (key === 'arrowdown' ? -0.16 : key === 'arrowup' ? 0.16 : 0)
        controls.current.lookX = x
        controls.current.lookY = Math.min(0.95, Math.max(-0.95, y))
        return
      }
      if (canOrbit && ['+', '=', '-'].includes(key)) {
        event.preventDefault()
        engine.current?.zoom(key === '-' ? 1 : -1)
        return
      }
      if (['arrowdown', 'arrowup', 'pagedown', 'pageup'].includes(key) && isSkiing) {
        event.preventDefault()
        if (!event.repeat) changeStep.current(key.endsWith('down') ? 1 : -1)
      }
      if (['arrowright', 'arrowleft', 'a', 'd'].includes(key) && isSkiing) {
        event.preventDefault()
        keys.current.add(key)
        updateSteering()
      } else if (arrowKey && canOrbit) {
        event.preventDefault()
        engine.current?.rotate(key === 'arrowleft' ? -32 : key === 'arrowright' ? 32 : 0,
          key === 'arrowup' ? -28 : key === 'arrowdown' ? 28 : 0)
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      keys.current.delete(event.key.toLowerCase())
      if (isSkiing && !gesture.current) updateSteering()
      if (walking) updateWalking()
    }
    function clearSteering() {
      keys.current.clear()
      mouseLook.current = null
      controls.current.steer = 0
      controls.current.roomForward = controls.current.roomStrafe = 0
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearSteering)
    return () => {
      if (!crossingGarageDoor.current) clearSteering()
      crossingGarageDoor.current = false
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearSteering)
    }
  }, [available, canOrbit, isSkiing, mode, studioDesk, studioWide, studioCollage, studioFirstPersonView, studioWalkMode, walking, exploring, workshopView, workshopProjectsView, workshopWalkMode])

  function sitAtDesk() {
    setStudioGoals(false)
    setStudioPlan(false)
    setStudioWalkMode(false)
    setStudioWide(false)
    setStudioDesk(true)
  }

  function returnToRoom() {
    setStudioGoals(false)
    setStudioWide(false)
    setStudioDesk(false)
    setStudioWalkMode(false)
  }

  function openCollage(event: MouseEvent<HTMLButtonElement>) {
    setStudioGoals(false)
    collageTrigger.current = event.currentTarget
    setStudioCollage(true)
  }

  function focusGoals() {
    setStudioWalkMode(false)
    setStudioPlan(false)
    setStudioDesk(false)
    setStudioCollage(false)
    setStudioGoals(true)
  }

  useEffect(() => {
    if (studioCollage) collageBack.current?.focus({ preventScroll: true })
    else {
      collageTrigger.current?.focus({ preventScroll: true })
      collageTrigger.current = null
    }
  }, [studioCollage])

  useEffect(() => {
    const element = dialogElement.current
    if (dialog && element && !element.open) element.showModal()
  }, [dialog])

  function openDialog(content: DialogContent, from: HTMLElement) {
    trigger.current = from
    setFutureTip(false)
    setDialog(content)
  }

  function openWorkshopPin(key: WorkshopPin, from: HTMLButtonElement) {
    if (key === 'toolbox') openDialog({ kind: 'workshop-toolbox' }, from)
    else if (key === 'ideas') openDialog({ kind: 'workshop-ideas' }, from)
    else if (key === 'contact') openDialog({ kind: 'workshop-contact' }, from)
    else openDialog({ kind: 'workshop-project', key }, from)
  }

  function closeDialog() {
    dialogElement.current?.close()
    setDialog(null)
    trigger.current?.focus({ preventScroll: true })
  }

  function showWorkshopProjects() {
    if (workshopView === 'projects') {
      setWorkshopView(previousWorkshopView.current)
      return
    }
    if (document.pointerLockElement === interaction.current) document.exitPointerLock()
    previousWorkshopView.current = workshopView
    setWorkshopWalkMode(false)
    setWorkshopView('projects')
  }

  function showFutureTip() {
    if (!closed || dialogElement.current?.open) return
    window.clearTimeout(tipTimer.current)
    tipTimer.current = undefined
    setFutureTip(true)
  }

  function hideFutureTip() {
    if (!futureTip || tipTimer.current !== undefined) return
    tipTimer.current = window.setTimeout(() => {
      tipTimer.current = undefined
      setFutureTip(false)
    }, 420)
  }

  useEffect(() => () => window.clearTimeout(tipTimer.current), [])

  function beginDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (available !== 'yes' || (!isSkiing && !looksAround && !canOrbit) || event.button !== 0) return
    if (walking && event.pointerType === 'mouse') return
    event.currentTarget.setPointerCapture(event.pointerId)
    if (canOrbit && event.pointerType === 'touch') {
      touchPoints.current.set(event.pointerId, [event.clientX, event.clientY])
      const [left, right] = touchPoints.current.values()
      if (left && right) {
        pinchDistance.current = Math.hypot(right[0] - left[0], right[1] - left[1])
        gesture.current = null
        return
      }
    }
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY }
    if (canOrbit || looksAround) setDragging(true)
  }

  function movePointer(event: ReactPointerEvent<HTMLDivElement>) {
    if (walking && event.pointerType === 'mouse' && available === 'yes') {
      if (controls.current.mouseLocked || (mouseLockSupported && !mouseLockFailed)) return
      const previous = mouseLook.current
      mouseLook.current = { x: event.clientX, y: event.clientY }
      if (previous) lookWithMouse(controls.current, event.clientX - previous.x, event.clientY - previous.y, 1.12)
      return
    }
    if (touchPoints.current.has(event.pointerId)) {
      touchPoints.current.set(event.pointerId, [event.clientX, event.clientY])
      const [left, right] = touchPoints.current.values()
      if (left && right) {
        const distance = Math.hypot(right[0] - left[0], right[1] - left[1])
        if (pinchDistance.current > 8 && distance > 8) {
          engine.current?.zoom(Math.log(pinchDistance.current / distance) / 0.17)
        }
        pinchDistance.current = distance
        return
      }
    }
    const start = gesture.current
    if (looksAround && start?.id === event.pointerId) {
      controls.current.lookX += (event.clientX - start.lastX) * 0.008
      controls.current.lookY = Math.min(1.12, Math.max(-1.12, controls.current.lookY + (event.clientY - start.lastY) * 0.006))
      start.lastX = event.clientX
      start.lastY = event.clientY
      return
    }
    if (!start || start.id !== event.pointerId) return
    const x = event.clientX - start.x
    const y = event.clientY - start.y
    if (!start.axis && Math.hypot(x, y) > 10) start.axis = Math.abs(x) > Math.abs(y) * 0.88 ? 'horizontal' : 'vertical'
    if (mode === 'map' && Math.hypot(x, y) > 10) dismissPanHint()
    if (canOrbit) {
      engine.current?.rotate(event.clientX - start.lastX, event.clientY - start.lastY)
    }
    if (isSkiing && start.axis === 'horizontal') controls.current.steer = Math.min(1, Math.max(-1, x / 62))
    start.lastX = event.clientX
    start.lastY = event.clientY
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (touchPoints.current.delete(event.pointerId)) pinchDistance.current = 0
    const start = gesture.current
    if (!start || start.id !== event.pointerId) {
      if (!touchPoints.current.size) setDragging(false)
      return
    }
    if (isSkiing && event.type === 'pointerup' && start.axis === 'vertical') {
      const distance = start.y - event.clientY
      if (Math.abs(distance) > 31) changeStep.current(Math.sign(distance))
    }
    controls.current.steer = 0
    gesture.current = null
    setDragging(false)
  }

  function dismissPanHint() {
    if (!panHintVisible) return
    setPanHintVisible(false)
    try { window.localStorage.setItem('berget-pan-hint-dismissed', 'true') } catch { /* Keep the hint dismissed for this visit. */ }
  }

  return (
    <main ref={stage} className={`mountain-world mountain-world--${mode}${paused ? ' is-animations-paused' : ''}${studioDesk ? ' mountain-world--desk' : ''}${studioCollage ? ' mountain-world--collage' : ''}`} aria-label={mode === 'map' ? text.map : exploring ? (language === 'sv' ? 'Utforska berget' : 'Explore the mountain') : mode === 'approach' ? text.approach : mode === 'return' ? text.liftReturn : text.areas[mode]} aria-describedby={mode === 'map' || isSkiing ? 'world-help' : undefined}>
      <div className="world-sky" aria-hidden="true">
        <div className="world-stars">{stars.map((star, index) => <i key={index} style={star} />)}</div>
        <div className="world-celestial" />
      </div>
      <div ref={interaction} className={`world-interaction${walking ? ' is-walking' : ''}${dragging ? ' is-dragging' : ''}`} onPointerDown={beginDrag} onPointerMove={movePointer}
        onPointerUp={endDrag} onLostPointerCapture={endDrag} onPointerCancel={endDrag}
        onClick={event => {
          if (!walking || available !== 'yes') return
          if (controls.current.mouseLocked) aimTarget.current?.click()
          else lockMouse(event)
        }}
        onPointerEnter={event => {
          if (walking && event.pointerType === 'mouse') mouseLook.current = { x: event.clientX, y: event.clientY }
        }}
        onPointerLeave={() => {
          mouseLook.current = null
          hideFutureTip()
        }}>
        <div className="world-canvas" ref={host} />
        {available === 'no' && closed && <img className="world-fallback" src="/berget-karta.webp" alt="" />}
      </div>
      {mode === 'map' && available === 'yes' && closed && (
        <div className="world-future-zone" aria-hidden="true" onPointerEnter={showFutureTip} onPointerMove={showFutureTip}
          onPointerLeave={hideFutureTip} onClick={event => openDialog({ kind: 'future' }, pins.current.future ?? event.currentTarget)} />
      )}
      <span className="world-visually-hidden" id="world-help">{mode === 'map' ? text.mapControl : text.pisteHelp}</span>
      <div className="world-toolbar">
        <div className="world-toolbar-start">
          {mode === 'map' ? <a className="world-button world-back world-classic-link" aria-label={classicLabel} title={classicLabel} href={classicHref}><FiArrowLeft /><span>{classicLabel}</span></a>
            : studioCollage ? <button ref={collageBack} type="button" className="world-button world-back" aria-label={backToRoomLabel} onClick={() => setStudioCollage(false)}><FiArrowLeft /><span>{backToRoomLabel}</span></button>
              : studioGoals ? <button type="button" className="world-button world-back" aria-label={backToRoomLabel} onClick={() => setStudioGoals(false)}><FiArrowLeft /><span>{backToRoomLabel}</span></button>
              : studioDesk ? <button type="button" className="world-button world-back" aria-label={backToRoomLabel} onClick={returnToRoom}><FiArrowLeft /><span>{backToRoomLabel}</span></button>
                : <button type="button" className="world-button world-back" aria-label={exitLabel} onClick={() => moveTo(exploring ? 'map' : entryFrom.current)}><FiArrowLeft /><span>{exitLabel}</span></button>}
          {mode !== 'map' && <a className="world-button world-back world-classic-link" aria-label={classicLabel} title={classicLabel} href={classicHref}><FiBookOpen /><span>{classicLabel}</span></a>}
        </div>
        <div className="world-toolbar-end">
          <button type="button" className="world-button world-language" onClick={() => setLanguage(language === 'sv' ? 'en' : 'sv')}
            aria-label={language === 'sv' ? 'Switch to English' : 'Byt till svenska'}
            lang={language === 'sv' ? 'en' : 'sv'}>{language === 'sv' ? 'EN' : 'SV'}</button>
          {canOrbit && available === 'yes' && (
            <div className="world-zoom" role="group" aria-label={`${text.zoomIn} / ${text.zoomOut}`}>
              <IconButton label={text.zoomOut} onClick={() => engine.current?.zoom(zoomStep)}><FiZoomOut /></IconButton>
              <IconButton label={text.zoomIn} onClick={() => engine.current?.zoom(-zoomStep)}><FiZoomIn /></IconButton>
            </div>
          )}
          {walking && mouseLockSupported && !mouseLocked && <IconButton className="world-lock-mouse"
            label={language === 'sv' ? 'Lås musen i vyn' : 'Lock the mouse to the view'} onClick={lockMouse}><FiCrosshair /></IconButton>}
          {available === 'yes' && <IconButton label={paused ? (language === 'sv' ? 'Starta alla animationer' : 'Resume all animations') : (language === 'sv' ? 'Pausa alla animationer' : 'Pause all animations')} onClick={() => setPaused(current => !current)}>{paused ? <FiPlay /> : <FiPause />}</IconButton>}
          {available === 'yes' && <IconButton label={language === 'sv' ? 'Krediter för 3D-modeller' : '3D model credits'} onClick={event => openDialog({ kind: 'credits' }, event.currentTarget)}><FiInfo /></IconButton>}
          {isSkiing && !finish && <IconButton label={auto ? text.pause : text.play} onClick={() => setAuto(current => !current)}>{auto ? <FiPause /> : <FiPlay />}</IconButton>}
          <IconButton label={theme === 'dark' ? text.light : text.dark} onClick={toggleTheme}>{theme === 'dark' ? <FiSun /> : <FiMoon />}</IconButton>
        </div>
      </div>

      {(mode === 'map' || exploring) && available === 'yes' && landmarks.map(name => (
        <button key={name} ref={element => { pins.current[name] = element }} type="button" className={`world-pin world-pin--${name}`}
          aria-label={`${text.areas[name]}. ${landmarkHints[name]}`} data-tooltip={name === 'future' && closed ? undefined : landmarkHints[name]}
          aria-describedby={name === 'future' && futureTip ? 'world-future-tip' : undefined}
          onPointerEnter={name === 'future' ? showFutureTip : undefined} onPointerLeave={name === 'future' ? hideFutureTip : undefined}
          onFocus={name === 'future' ? showFutureTip : undefined} onBlur={name === 'future' ? hideFutureTip : undefined}
          onClick={event => {
            if (name === 'future' || name === 'mine') openDialog({ kind: name }, event.currentTarget)
            else {
              moveTo(name)
            }
          }}>
          {name !== 'mine' && <LandmarkIcon name={name} />}
        </button>
      ))}

      {mode === 'map' && available === 'yes' && (
        <nav className="world-destinations" aria-label={text.map}>
          <div className="world-destination-buttons">
            {destinations.map(name => <button key={name} type="button" title={text.areas[name]} onClick={() => moveTo(name)}>
              <LandmarkIcon name={name} /><span>{text.destinations[name]}</span>
            </button>)}
            <button type="button" onClick={event => { moveTo('explore'); lockMouse(event) }}><FiCrosshair /><span>{language === 'sv' ? 'Förstaperson' : 'First person'}</span></button>
          </div>
          <p className="world-input-label"><span>{text.mapControl}</span><span>{text.mapTouch}</span></p>
        </nav>
      )}

      {mode === 'workshop' && available === 'yes' && <>
        <button ref={projectTableButton} type="button" className="world-desk-pin world-button world-workshop-pin world-project-view"
          aria-label={projectViewLabel} data-tooltip={projectViewLabel}
          aria-pressed={workshopProjectsView} onClick={showWorkshopProjects}>
          {workshopProjectsView ? <FiArrowLeft aria-hidden="true" /> : <FiGrid aria-hidden="true" />}
        </button>
        {workshopProjectsView && workshopProjects.map(project => (
          <button key={project.key} ref={element => { workshopPinRefs.current[project.key] = element }} type="button"
            className="world-project-paper" aria-label={project.title}
            onClick={event => openWorkshopPin(project.key, event.currentTarget)}>
            <span className="world-project-paper-hit" aria-hidden="true" />
            <span className="world-button world-workshop-pin world-project-paper-icon" data-tooltip={project.title} aria-hidden="true">
              <FiFileText />
            </span>
          </button>
        ))}
        {!workshopProjectsView && workshopObjectPins.map(({ name, Icon }) => (
          <button key={name} ref={element => { workshopPinRefs.current[name] = element }} type="button"
            className="world-desk-pin world-button world-workshop-pin" data-tooltip={workshopText.projectLabels[name]}
            aria-label={workshopText.projectLabels[name]} onClick={event => openWorkshopPin(name, event.currentTarget)}>
            <Icon aria-hidden="true" />
          </button>
        ))}
        {!workshopProjectsView && <button ref={garageDoor} type="button" className="world-desk-pin world-button world-workshop-pin"
          data-tooltip={toHomeLabel} aria-label={toHomeLabel} onClick={() => moveTo('studio')}><FiHome /></button>}
      </>}

      {mode === 'workshop' && available === 'yes' && (
        <nav className="world-destinations world-workshop-nav" aria-label={language === 'sv' ? 'Verkstadsprojekt' : 'Workshop projects'}>
          <div className="world-destination-buttons world-workshop-buttons">
            <button type="button" onClick={() => moveTo('studio')}><FiHome /><span>{toHomeLabel}</span></button>
            {!workshopProjectsView && <button type="button" aria-pressed={workshopView === 'overview'} onClick={() => {
              if (document.pointerLockElement === interaction.current) document.exitPointerLock()
              setWorkshopWalkMode(false)
              setWorkshopView(workshopView === 'overview' ? 'room' : 'overview')
            }}><FiCompass /><span>{workshopView === 'overview' ? workshopText.firstPerson : workshopText.overview}</span></button>}
            {workshopFirstPersonView && <button type="button" aria-pressed={workshopWalkMode} onClick={event => {
              if (workshopWalkMode) {
                if (document.pointerLockElement === interaction.current) document.exitPointerLock()
                setWorkshopWalkMode(false)
              } else {
                setWorkshopWalkMode(true)
                lockMouse(event)
              }
            }}><FiCrosshair /><span>{workshopWalkMode ? workshopText.stopWalking : workshopText.startWalking}</span></button>}
          </div>
          <p className="world-input-label"><span>{workshopText.chooseObject}</span></p>
        </nav>
      )}

      {mode === 'map' && available === 'yes' && panHintVisible && <div className="world-pan-hint" aria-label={language === 'sv' ? 'Dra i sidled för att panorera bergskartan' : 'Drag sideways to pan the mountain map'}>
        <svg viewBox="0 0 80 46" aria-hidden="true" focusable="false">
          <path className="world-pan-arrows" d="M17 23h46m-7-7 7 7-7 7M24 16l-7 7 7 7" />
          <g className="world-pan-hand-drawing">
            <path d="M34 38V21.5a2.2 2.2 0 0 1 4.4 0V30 14.8a2.2 2.2 0 0 1 4.4 0V29 17.2a2.2 2.2 0 0 1 4.4 0V30 20a2.2 2.2 0 0 1 4.4 0v12.4c0 6.1-4.1 10.1-10.4 10.1h-2.1c-4.4 0-6.7-2-9-5.7l-4.2-6.7a2.2 2.2 0 0 1 3.6-2.5l4.5 5.2" />
          </g>
        </svg>
        <span>{language === 'sv' ? 'Dra för att panorera' : 'Drag to pan'}</span>
      </div>}

      {exploring && <p className="world-input-label world-lift-instruction">{walkingHint}</p>}
      {workshopFirstPersonView && <p className="world-input-label world-lift-instruction">{workshopWalkMode
        ? <span>{language === 'sv' ? 'WASD eller piltangenter · Esc släpper musen' : 'WASD or arrow keys · Esc releases the mouse'}<br />{language === 'sv' ? 'Dra för att titta runt. Håll in pilarna för att gå.' : 'Drag to look around. Hold the arrows to walk.'}</span>
        : <span>{language === 'sv' ? 'Dra för att se dig omkring. Börja gå för att utforska.' : 'Drag to look around. Start walking to explore.'}</span>}</p>}
      {walking && mouseLocked && <div className={`world-reticle${aimLabel ? ' world-reticle--target' : ''}`} aria-hidden="true">
        <i />
        {aimLabel && <span><kbd>E</kbd>{aimLabel}</span>}
      </div>}
      {walking && <nav className="world-walk-controls" aria-label={language === 'sv' ? 'Gå runt' : 'Walk around'}>
        {([{ key: 'roomForward', direction: 1, mark: <FiChevronUp />, name: language === 'sv' ? 'Framåt' : 'Forward' },
          { key: 'roomStrafe', direction: -1, mark: <FiChevronUp />, name: language === 'sv' ? 'Vänster' : 'Left' },
          { key: 'roomForward', direction: -1, mark: <FiChevronDown />, name: language === 'sv' ? 'Bakåt' : 'Back' },
          { key: 'roomStrafe', direction: 1, mark: <FiChevronUp />, name: language === 'sv' ? 'Höger' : 'Right' }] as const).map(item =>
          <button type="button" className="world-button" key={item.name} aria-label={item.name} onPointerDown={event => {
            event.currentTarget.setPointerCapture(event.pointerId)
            controls.current[item.key] = item.direction
          }} onPointerUp={() => { controls.current[item.key] = 0 }}
            onPointerCancel={() => { controls.current[item.key] = 0 }}
            onLostPointerCapture={() => { controls.current[item.key] = 0 }}>{item.mark}</button>)}
      </nav>}
      {mode === 'studio' && studioPlan && !studioDesk && !studioCollage && !studioGoals && <div className="world-photo-credit">
        <a target="_blank" rel="noreferrer" href="https://commons.wikimedia.org/wiki/File:Cottesloe_Beach,_Perth,_Western_Australia_(4431664542).jpg">Cottesloe Beach · Michael Spencer · CC BY 2.0</a>
        <a target="_blank" rel="noreferrer" href="/hemmet/fotokollage/fotokallor.txt">{language === 'sv' ? 'Fotokällor och modellkrediter' : 'Photo and model credits'}</a>
      </div>}

      {mode === 'studio' && !studioDesk && (
        <div hidden={studioCollage || studioGoals}>
          <button type="button" className="world-desk-pin world-button" aria-label={language === 'sv' ? 'Läs och ladda ner CV' : 'Read and download resumé'}
            ref={element => { deskPins.current.cv = element }} onClick={event => openDialog({ kind: 'cv' }, event.currentTarget)}><PdfIcon /></button>
          <button type="button" className="world-desk-pin world-desk-pin--monitor world-button" title={language === 'sv' ? 'Sätt dig vid datorn' : 'Sit at the computer'} aria-label={language === 'sv' ? 'Sätt dig vid datorn' : 'Sit at the computer'}
            ref={element => { deskPins.current.monitor = element }} onClick={sitAtDesk}><FiMonitor /></button>
          {studioFirstPersonView && <button type="button" className="world-desk-pin world-button" aria-label={exitLabel}
            ref={element => { deskPins.current.door = element }} onClick={() => moveTo(entryFrom.current)}><FiLogOut /></button>}
          {studioFirstPersonView && <button type="button" className="world-desk-pin world-button world-workshop-pin"
            ref={element => { deskPins.current.garage = element }} aria-label={toGarageLabel} data-tooltip={toGarageLabel}
            onClick={() => moveTo('workshop')}><FiTool /></button>}
          <button type="button" className="world-desk-pin world-desk-pin--goals world-button"
            ref={element => { deskPins.current.goals = element }} aria-label={goalsLabel} title={goalsLabel}
            onClick={focusGoals}><FiTarget /></button>
          <button type="button" className="world-desk-pin world-desk-pin--collage world-button"
            ref={element => { deskPins.current.collage = element }} aria-label={collageLabel} title={collageLabel} onClick={openCollage}><FiImage /></button>
          <nav className="world-destinations" aria-label={language === 'sv' ? 'I hemmet' : 'At home'}>
            <div className="world-destination-buttons">
              <button type="button" onClick={sitAtDesk}><FiMonitor />Mac</button>
              <button type="button" onClick={event => openDialog({ kind: 'cv' }, event.currentTarget)}><PdfIcon />CV</button>
              <button type="button" onClick={studioGoals ? () => setStudioGoals(false) : focusGoals}><FiTarget />{studioGoals ? backToRoomLabel : goalsLabel}</button>
              <button type="button" onClick={openCollage}><FiImage />{collageLabel}</button>
              <button type="button" onClick={() => moveTo('workshop')}><FiTool />{toGarageLabel}</button>
              <button type="button" aria-pressed={studioPlan} onClick={() => {
                if (walking && document.pointerLockElement === interaction.current) document.exitPointerLock()
                setStudioWalkMode(false)
                setStudioPlan(!studioPlan)
              }}><FiCompass />{studioPlan ? (language === 'sv' ? 'Förstapersonsvy' : 'First-person view') : (language === 'sv' ? 'Rumsöversikt' : 'Room overview')}</button>
              {studioFirstPersonView && <button type="button" aria-pressed={studioWalkMode} onClick={event => {
                if (studioWalkMode) {
                  if (document.pointerLockElement === interaction.current) document.exitPointerLock()
                  setStudioWalkMode(false)
                } else {
                  setStudioWalkMode(true)
                  lockMouse(event)
                }
              }}><FiCrosshair />{studioWalkMode ? (language === 'sv' ? 'Sluta gå' : 'Stop walking') : (language === 'sv' ? 'Börja gå' : 'Start walking')}</button>}
            </div>
            {studioFirstPersonView && <p className="world-input-label world-room-help"><span>{studioWalkMode
              ? (language === 'sv' ? 'WASD eller piltangenter · Esc släpper musen' : 'WASD or arrow keys · Esc releases the mouse')
              : (language === 'sv' ? 'Välj ett objekt eller börja gå runt' : 'Choose an item or start walking')}</span>
              <span>{studioWalkMode
                ? (language === 'sv' ? 'Dra för att titta runt. Håll in pilarna för att gå.' : 'Drag to look around. Hold the arrows to walk.')
                : (language === 'sv' ? 'Dra för att titta runt eller tryck på Börja gå.' : 'Drag to look around or tap Start walking.')}</span>
            </p>}
          </nav>
        </div>
      )}
      {mode === 'studio' && studioCollage && <HomeCollage language={language} targets={collageTargets.current} />}

      {mode === 'studio' && studioDesk && (
        <>
          <div className={`world-monitor-screen${deskExpanded ? ' world-monitor-screen--expanded' : ''}${compactLayout ? ' world-monitor-screen--compact' : ''}`} ref={deskScreen}>
            <MacDesk language={language} compact={compactLayout} />
          </div>
          {!compactLayout && <nav className="world-destinations" aria-label={language === 'sv' ? 'Vid datorn' : 'At the computer'}>
            <div className="world-destination-buttons">
              <button type="button" aria-pressed={studioWide} onClick={() => setStudioWide(value => !value)}>
                {studioWide ? <FiMinimize2 /> : <FiMaximize2 />}{studioWide ? (language === 'sv' ? 'Till skärmen' : 'Back to the screen') : (language === 'sv' ? 'Förstora skärmen' : 'Enlarge screen')}
              </button>
            </div>
          </nav>}
        </>
      )}

      {mode === 'lift' && <p className="world-input-label world-lift-instruction" role="status">{boardingLift
        ? (language === 'sv' ? 'Påstigning…' : 'Boarding…')
        : <><span>{text.liftEducation} · {text.liftControl}</span><span>{text.liftEducation}</span></>}</p>}

      {mode === 'map' && futureTip && closed && (
        <aside className="world-future-tip" id="world-future-tip" aria-label={text.closed} data-panel
          onPointerEnter={showFutureTip} onPointerLeave={hideFutureTip} onFocus={showFutureTip} onBlur={hideFutureTip}>
          <strong><FiLock aria-hidden="true" />{text.closed}</strong>
          <p>{text.offerHint}</p>
          <a className="world-read" href={contact}>{text.offer}<span aria-hidden="true">↗</span></a>
        </aside>
      )}

      {loadingVisible && <section className="world-loading-screen" aria-labelledby="world-loading-title" aria-busy={available === 'loading'}>
        <a className="world-button world-back world-loading-classic-link" href={classicHref} aria-label={classicLabel} title={classicLabel}>
          <FiBookOpen aria-hidden="true" /><span>{classicLabel}</span>
        </a>
        <div className="world-loading-panel">
          <header className="world-loading-heading">
            <p className="world-loading-eyebrow">EDWIN LUNDBÄCK · PORTFOLIO</p>
            <h1 id="world-loading-title">{language === 'sv' ? 'Berget förbereds' : 'Preparing the mountain'}</h1>
          </header>
          <div className="world-loading-current" aria-live="polite">{loadingSteps[loadingStep]}</div>
          <div className="world-loading-meter">
            <div className="world-loading-progress" role="progressbar" aria-label={language === 'sv' ? 'Laddar bergsvärlden' : 'Loading the mountain'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(loadingProgress)}>
              <span style={{ width: `${loadingProgress}%` }} />
            </div>
            <LoadingSkier progress={loadingProgress} />
          </div>
          <LoadingPercent progress={loadingProgress} />
          <div className="world-loading-actions">
            <button type="button" className="world-start-button" disabled={!readyToStart} onClick={() => { setPaused(false); setLoadingVisible(false) }}>
              {language === 'sv' ? 'Starta upplevelsen' : 'Start experience'} <span aria-hidden="true">↗</span>
            </button>
          </div>
          <LoadingTips language={language} />
        </div>
      </section>}
      {available === 'no' && <div className="world-fallback-action"><IconButton label={experience.heading} onClick={event => openDialog({ kind: 'fallback' }, event.currentTarget)}><FiList /></IconButton></div>}

      <div ref={gateMarker} className={`world-gate-marker ${activeGate !== null && activeGate % 2 ? 'world-gate-marker--blue' : ''}`} aria-hidden="true" />
      {selectedItem && activeGate !== null && (
        <article className={`world-experience world-gate-card${activeGate % 2 ? ' world-experience--blue' : ''}`} data-panel key={activeGate} aria-labelledby="gate-role">
          <div className="world-gate-card-body" data-panel>
            <div className="world-experience-date"><LandmarkIcon name="slalom" /><span>{selectedItem.year}</span></div>
            <h1 id="gate-role">{selectedItem.role}</h1>
            <p className="world-company">{selectedItem.company}</p>
            <p className="world-summary">{selectedItem.description}</p>
          </div>
          <button type="button" className="world-read world-gate-read" aria-haspopup="dialog"
            onClick={event => openDialog({ kind: 'gate', item: selectedItem }, event.currentTarget)}>
            {experience.readMore}<span aria-hidden="true">↗</span>
          </button>
        </article>
      )}

      {mode === 'lift' && !boardingLift && educationItem && (
        <article className="world-experience world-education-card" data-panel key={`education-${educationStep}`} aria-labelledby="education-role">
          <div className="world-experience-date"><FiBookOpen aria-hidden="true" /><span>{educationItem.year}</span></div>
          <h1 id="education-role">{educationItem.degree}</h1>
          <p className="world-company">{educationItem.school}</p>
          <p className="world-summary">{educationItem.description}</p>
          <button type="button" className="world-read" onClick={event => openDialog({ kind: 'education', item: educationItem }, event.currentTarget)}>{experience.readMore}<span aria-hidden="true">↗</span></button>
        </article>
      )}
      <p className="world-visually-hidden" role="status">{mode === 'lift' && !boardingLift ? educationItem?.degree : ''}</p>

      {isSkiing && (
        <nav className="world-steps" aria-label={text.areas[mode]}>
          {step === 0 && <p className="world-input-label world-ski-instruction"><span>{text.skiControl}</span><span>{text.skiTouch}</span></p>}
          {step > 0 && <IconButton label={text.previous} onClick={() => changeStep.current(-1)}><FiChevronDown /></IconButton>}
          {mode === 'slalom' && step > 0 && (
            <div className="world-dots">
              {items.map((item, index) => (
                <button key={item.role} type="button" title={item.role} aria-label={item.role} aria-current={step === index + 1 ? 'step' : undefined} onClick={() => { setAuto(false); setStep(index + 1) }} />
              ))}
            </div>
          )}
          {finish ? <IconButton label={text.replay} className="world-replay" onClick={() => { setAuto(false); setStep(0) }}><FiRotateCcw /></IconButton> : <IconButton label={text.next} onClick={() => changeStep.current(1)} className={step === 0 ? 'world-next' : undefined}><FiChevronUp /></IconButton>}
        </nav>
      )}

      {mode === 'lift' && !boardingLift && (
        <nav className="world-steps world-education-steps" aria-label={education.heading}>
          {educationStep > 0 && <IconButton label={language === 'sv' ? 'Föregående utbildning' : 'Previous education'} onClick={() => changeEducationStep.current(-1)}><FiChevronUp /></IconButton>}
          <div className="world-dots">
            {education.items.map((item, index) => (
              <button key={`${item.school}-${item.year}`} type="button" title={item.degree} aria-label={item.degree} aria-current={educationStep === index ? 'step' : undefined} onClick={() => setEducationStep(index)} />
            ))}
          </div>
          {educationStep < education.items.length - 1 && <IconButton label={language === 'sv' ? 'Nästa utbildning' : 'Next education'} onClick={() => changeEducationStep.current(1)}><FiChevronDown /></IconButton>}
        </nav>
      )}

      {finish && <button type="button" ref={finishPin} className="world-desk-pin world-button world-boarding-pin" title={text.liftReturn}
        aria-label={text.areas.lift} onClick={() => moveTo('return')}><LandmarkIcon name="lift" /></button>}
      {finish && (
        <div className="world-finish" data-panel>
          <strong>{language === 'sv' ? 'I mål' : 'Finished'}</strong>
          <button type="button" onClick={() => moveTo('map')}><FiArrowLeft />{language === 'sv' ? 'Bergskartan' : 'Mountain map'}</button>
          <button type="button" onClick={() => moveTo('return')}><LandmarkIcon name="lift" />{text.liftReturn}</button>
        </div>
      )}

      <dialog ref={dialogElement} className={`world-dialog${dialog?.kind === 'cv' ? ' world-dialog--desk' : ' world-dialog--text'}${dialog?.kind.startsWith('workshop') ? ' world-dialog--workshop' : ''}`}
        onCancel={event => { event.preventDefault(); closeDialog() }} onClick={event => { if (event.target === event.currentTarget) closeDialog() }} aria-labelledby="world-dialog-title" data-panel>
        {dialog && (
          <div className="world-dialog-content">
            <IconButton label={experience.close} className="world-dialog-close" onClick={closeDialog}><FiX /></IconButton>
            <div className="world-dialog-body" ref={dialogBody}>
              {dialog.kind === 'gate' && (
                <article className="world-role-details">
                  <span className="world-role-date">{dialog.item.year}</span>
                  <h2 id="world-dialog-title">{dialog.item.role}</h2>
                  <p className="world-company">{dialog.item.company}</p>
                  <p>{dialog.item.fullDescription ?? dialog.item.description}</p>
                  {dialog.item.tags.length > 0 && <ul className="world-tags">{dialog.item.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>}
                </article>
              )}
              {dialog.kind === 'education' && (
                <article className="world-role-details">
                  <span className="world-role-date">{dialog.item.year}</span>
                  <h2 id="world-dialog-title">{dialog.item.degree}</h2>
                  <p className="world-company">{dialog.item.school}</p>
                  <p>{dialog.item.description}</p>
                </article>
              )}
              {dialog.kind === 'cv' && <ResumeViewer language={language} />}
              {dialog.kind === 'workshop-project' && (() => {
                const project = workshopProjects.find(item => item.key === dialog.key)
                if (!project) return null
                const contributionSection = project.sections?.find(section => /my contribution|mitt bidrag|my role|my involvement|min roll|vad jag byggde/i.test(section.title))
                const outcomeSection = project.sections?.find(section => /outcome|result|resultat|utfall/i.test(section.title))
                const caseStudySections = project.sections?.filter(section => section !== contributionSection && section !== outcomeSection) ?? []
                const projectMeta = [project.role, project.company, project.year].filter(Boolean).join(' · ')
                return <article className="world-workshop-details world-project-details">
                  <header className="world-project-header">
                    <p className="world-project-category">{project.category}</p>
                    <h2 id="world-dialog-title">{project.title}</h2>
                    {projectMeta && <p className="world-project-meta">{projectMeta}</p>}
                  </header>
                  <div className="world-project-reading">
                    <p className="world-workshop-summary">{project.summary}</p>
                    {project.images[0] && <img className="world-workshop-image" src={project.images[0]} alt={project.title} loading="lazy" />}
                    <section className="world-project-contribution">
                      <h3>{language === 'sv' ? 'Mitt arbete' : 'My work'}</h3>
                      <p>{project.contribution ?? contributionSection?.paragraphs?.[0] ?? project.description}</p>
                    </section>
                  </div>
                  {outcomeSection && <section className="world-project-outcome">
                    <h3>{outcomeSection.title}</h3>
                    {(outcomeSection.paragraphs ?? []).map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                  </section>}
                  {project.highlight && !outcomeSection && <p className="world-project-highlight">{project.highlight}</p>}
                  {project.key === 'ai' && <p className="world-workshop-note">{language === 'sv' ? 'Tidsuppskattningen bygger på tester under utvecklingen, inte ett uppmätt produktionsresultat.' : 'The time estimate reflects development testing, not a measured production outcome.'}</p>}
                  {project.key === 'monitoring' && <p className="world-workshop-note">{language === 'sv' ? 'Övervakningspanelen visar endast exempeldata. Portfolion skannar inte externa webbplatser.' : 'The monitoring panel shows sample data only. The portfolio does not scan external websites.'}</p>}
                  {project.tags.length > 0 && <p className="world-project-stack"><strong>{language === 'sv' ? 'Teknik' : 'Technology'}</strong><span>{project.tags.join(' · ')}</span></p>}
                  {(caseStudySections.length > 0 || project.features || project.key === 'shopify' || project.key === 'ai' || project.key === 'mountain') && <details className="world-project-more">
                    <summary>{language === 'sv' ? 'Mer om projektet' : 'More about the project'}</summary>
                    {caseStudySections.length > 0 && <div className="world-project-story-grid">
                      {caseStudySections.map(section => <section key={section.title} className="world-workshop-story">
                        <h3>{section.title}</h3>
                        {section.paragraphs?.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                        {section.bullets && <ul>{section.bullets.map(bullet => <li key={bullet}>{bullet}</li>)}</ul>}
                      </section>)}
                    </div>}
                    <div className="world-project-technical">
                    {project.key === 'shopify' && <section className="world-workshop-configurator" aria-label={language === 'sv' ? 'Illustrativ produktkonfigurator' : 'Illustrative product configurator'}>
                      <div className="world-workshop-configurator-copy">
                        <h3>{language === 'sv' ? 'Produktkonfigurator · exempel' : 'Product configurator · example'}</h3>
                        <p>{language === 'sv' ? 'En fiktiv produkt för att visa idén. Förhandsvisningen är inte kopplad till en livebutik.' : 'A fictional product to demonstrate the idea. This preview is not connected to a live store.'}</p>
                        <label>{language === 'sv' ? 'Storlek' : 'Size'}
                          <select value={configuratorSize} onChange={event => setConfiguratorSize(event.target.value as (typeof configuratorSizes.en)[number]['value'])}>
                            {configuratorSizes[language].map(size => <option key={size.value} value={size.value}>{size.label}</option>)}
                          </select>
                        </label>
                      </div>
                      <div className="world-workshop-configurator-preview">
                        <div className="world-workshop-configurator-product" style={{ '--product-color': configuratorColors.find(color => color.key === configuratorColor)?.color ?? '#78969a' } as CSSProperties & { '--product-color': string }} aria-hidden="true">
                          <span /><i /><b />
                        </div>
                        <strong>{language === 'sv' ? 'Konfigurerbar produkt' : 'Configurable product'}</strong>
                        <small>{configuratorSizes[language].find(size => size.value === configuratorSize)?.label}</small>
                      </div>
                      <fieldset>
                        <legend>{language === 'sv' ? 'Färg' : 'Colour'}</legend>
                        <div className="world-workshop-swatches">{configuratorColors.map(color => <button key={color.key} type="button" aria-label={color.label[language]} aria-pressed={configuratorColor === color.key} title={color.label[language]} style={{ backgroundColor: color.color }} onClick={() => setConfiguratorColor(color.key)} />)}</div>
                      </fieldset>
                    </section>}
                    {project.features && <section className="world-workshop-features"><h3>{language === 'sv' ? 'Funktioner' : 'Features'}</h3><ul>{project.features.map(feature => <li key={feature.title}><strong>{feature.title}</strong><span>{feature.detail}</span></li>)}</ul></section>}
                    {project.key === 'ai' && <section className="world-workshop-features"><h3>{language === 'sv' ? 'Arbetsflöde · konceptuell översikt' : 'Workflow · conceptual overview'}</h3><ol>{(language === 'sv'
                      ? ['Källdokument', 'Informationsutdrag', 'Strukturerade data', 'Mänsklig granskning', 'Analys', 'Presentation']
                      : ['Source documents', 'Information extraction', 'Structured data', 'Human review', 'Analysis', 'Presentation generation']).map(stage => <li key={stage}>{stage}</li>)}</ol></section>}
                    {project.key === 'mountain' && <details className="world-workshop-tech"><summary>{language === 'sv' ? 'Bakom berget' : 'Behind the Mountain'}</summary><ul>
                      {(language === 'sv'
                        ? ['React och TypeScript hanterar gränssnitt och interaktion; Three.js ritar 3D-scenen.', 'Scenen och GLTF-läsaren hämtas dynamiskt. Terrängen kommer från en gzip-komprimerad GLB-fil; andra GLB-modeller läses in via en gemensam laddare.', 'Garagets interiör skapas när hemmet eller garaget öppnas första gången. Återanvända geometrier och material minskar duplicerat arbete.', 'Renderingsupplösningen begränsas på pekskärmar och enheter med lägre prestanda.', 'Kameralägen omfattar bergskarta, förstaperson, lift, slalom, hem och verkstad.', 'Slalombanan följer samplade banpunkter och styrs med scroll, piltangenter och sidledsrörelser.', 'Kameradrift och vissa miljörörelser följer inställningen för minskad rörelse. Animationer kan också pausas manuellt.', 'Externa 3D-modeller redovisas under modellkrediter.']
                        : ['React and TypeScript handle the interface and interactions; Three.js renders the 3D scene.', 'The scene and GLTF loader are imported dynamically. Terrain comes from a gzip-compressed GLB file; other GLB models use a shared loader.', 'The garage interior is created when the house or garage is first opened. Reused geometries and materials reduce duplicate work.', 'Render resolution is capped on touch screens and lower-powered devices.', 'Camera modes include the mountain map, first person, gondola, slalom, home and workshop.', 'The slalom follows sampled path points and responds to scrolling, arrow keys and side-to-side movement.', 'Camera drift and some ambient motion respect reduced-motion settings. Animations can also be paused manually.', 'Third-party 3D models are listed in the model credits.']).map(item => <li key={item}>{item}</li>)}
                    </ul></details>}
                    </div>
                  </details>}
                  <div className="world-workshop-actions">
                    {project.href && <a className="world-workshop-action" href={project.href} target="_blank" rel="noreferrer">{project.hrefLabel ?? workshopText.projectDetails}<FiExternalLink /></a>}
                    <button type="button" className="world-workshop-action world-workshop-action--primary" onClick={closeDialog}>{workshopProjectsView ? backToProjectsLabel : workshopText.back}</button>
                  </div>
                </article>
              })()}
              {dialog.kind === 'workshop-toolbox' && <article className="world-workshop-details world-workshop-toolbox">
                <span className="world-role-date">{language === 'sv' ? 'VERKSTADEN' : 'THE WORKSHOP'}</span><h2 id="world-dialog-title">{workshopText.toolboxTitle}</h2><p>{workshopText.toolboxIntro}</p>
                <div className="world-workshop-skill-grid">{workshopText.skills.map(category => <section key={category.title}><h3>{category.title}</h3><ul>{category.items.map(item => <li key={item}>{item}</li>)}</ul></section>)}</div>
                <details className="world-workshop-tech">
                  <summary>{language === 'sv' ? 'Om verkstaden' : 'About the workshop'}</summary>
                  {workshopText.introBody.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                </details>
                <button type="button" className="world-workshop-action world-workshop-action--primary" onClick={closeDialog}>{workshopText.back}</button>
              </article>}
              {dialog.kind === 'workshop-ideas' && <article className="world-workshop-details">
                <span className="world-role-date">{language === 'sv' ? 'VÄGGTAVLAN' : 'THE WHITEBOARD'}</span><h2 id="world-dialog-title">{workshopText.ideasTitle}</h2><p>{workshopText.ideasIntro}</p>
                <div className="world-workshop-ideas">{workshopText.ideas.map(idea => <section key={idea.title}><h3>{idea.title}</h3>{idea.body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</section>)}</div>
                <p className="world-workshop-note">{language === 'sv' ? 'Vissa idéer blir produkter. Andra får stanna på tavlan.' : 'Some ideas will become products. Others will stay on this board.'}</p>
                <button type="button" className="world-workshop-action world-workshop-action--primary" onClick={closeDialog}>{workshopText.back}</button>
              </article>}
              {dialog.kind === 'workshop-contact' && <article className="world-workshop-details">
                <span className="world-role-date">{workshopText.location}</span><h2 id="world-dialog-title">{workshopText.contactTitle}</h2>
                {workshopText.contactBody.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                <p className="world-workshop-meta">{workshopText.availability}</p>
                <div className="world-workshop-actions">
                  <a className="world-workshop-action world-workshop-action--primary" href={resumePath(language)} download>{workshopText.downloadCv}</a>
                  <a className="world-workshop-action" href="mailto:edwinlundback@gmail.com">{workshopText.email}</a>
                  <a className="world-workshop-action" href="https://www.linkedin.com/in/edwinlundback" target="_blank" rel="noreferrer">{workshopText.linkedin}<FiExternalLink /></a>
                  <a className="world-workshop-action" href="https://github.com/edlu2100" target="_blank" rel="noreferrer">{workshopText.github}<FiExternalLink /></a>
                </div>
              </article>}
              {dialog.kind === 'credits' && (
                <article className="world-role-details world-model-credits">
                  <span className="world-role-date">EDWIN LUNDBÄCK · 3D ASSETS</span>
                  <h2 id="world-dialog-title">{language === 'sv' ? 'Modellkrediter' : '3D model credits'}</h2>
                  <h3>{language === 'sv' ? 'Corsair F4U-4' : 'Corsair F4U-4'}</h3>
                  <p><a href="https://sketchfab.com/3d-models/plane-corsair-f4u-4-low-poly-edition-b2c835f8356346ae8504ceec352cd692" target="_blank" rel="noreferrer">Plane Corsair F4U-4 low poly edition</a> · The lighthouse keeper · <a href="https://sketchfab.com/licenses" target="_blank" rel="noreferrer">Sketchfab Standard License</a>.</p>
                  <h3>{language === 'sv' ? 'Älgmodell' : 'Moose model'}</h3>
                  <p><a href="https://animundo.app/animals/moose/" target="_blank" rel="noreferrer">Moose by Animundo (animundo.app)</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</p>
                </article>
              )}
              {dialog.kind === 'future' && (
                <>
                  <span className="world-company">{closed ? text.closed : null}</span>
                  <h2 id="world-dialog-title">{future?.title ?? text.areas.future}</h2>
                  <p>{future?.description ?? text.futureText}</p>
                  {closed && <a className="world-read" href={contact}>{text.offer}<span aria-hidden="true">↗</span></a>}
                </>
              )}
              {dialog.kind === 'mine' && (
                <>
                  <span className="world-company">{mineItem?.year ?? 'LKAB'}</span>
                  <h2 id="world-dialog-title">{mineItem?.role ?? text.areas.mine}</h2>
                  {mineItem && <p className="world-company">{mineItem.company}</p>}
                  <p>{mineItem?.fullDescription ?? mineItem?.description ?? text.mineText}</p>
                </>
              )}
              {dialog.kind === 'fallback' && (
                <>
                  <h2 id="world-dialog-title">{experience.heading}</h2>
                  <p>{text.fallback}</p>
                  {items.map(item => <details key={item.role}><summary>{item.role}</summary><p>{item.fullDescription ?? item.description}</p></details>)}
                </>
              )}
            </div>
          </div>
        )}
      </dialog>
    </main>
  )
}
