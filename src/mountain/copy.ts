import type { Landmark } from './routes'

// Add both translations here when the next chapter is ready to open.
export const futureChapter: Record<'sv' | 'en', { title: string; description: string }> | null = null

type Copy = {
  portfolio: string
  map: string
  areas: Record<Landmark, string>
  destinations: Record<'lift' | 'slalom' | 'studio' | 'workshop', string>
  zoomIn: string
  zoomOut: string
  mapControl: string
  mapTouch: string
  skiControl: string
  skiTouch: string
  light: string
  dark: string
  closed: string
  futureText: string
  offer: string
  offerHint: string
  approach: string
  liftReturn: string
  liftControl: string
  liftEducation: string
  mineText: string
  loading: string
  fallback: string
  next: string
  previous: string
  play: string
  pause: string
  resume: string
  replay: string
  pisteHelp: string
}

export const copy: Record<'sv' | 'en', Copy> = {
  sv: {
    portfolio: 'Tillbaka till portfolion',
    map: 'Tillbaka till berget',
    areas: { lift: 'Ta liften och läs om min utbildning', slalom: 'Min arbetslivserfarenhet', future: 'Framtiden', studio: 'Om mig · hemmet', workshop: 'Verkstaden', mine: 'Gruvingången vid LKAB' },
    destinations: { lift: 'Lift', slalom: 'Erfarenhet', studio: 'Om mig', workshop: 'Verkstaden' },
    zoomIn: 'Zooma in', zoomOut: 'Zooma ut',
    mapControl: 'Scrolla för att zooma · Dra för att rotera', mapTouch: 'Nyp för att zooma · Dra för att rotera',
    skiControl: 'Scrolla nedåt för att åka', skiTouch: 'Svep uppåt för att åka',
    light: 'Byt till dag', dark: 'Byt till natt',
    closed: 'Avstängt på grund av lavinfara',
    offer: 'Skicka ett jobberbjudande',
    offerHint: 'Kanske blir ditt jobberbjudande början på nästa kapitel.',
    approach: 'Nerfarten till storslalombanan',
    liftReturn: 'Åk till liften',
    liftControl: 'Tryck och dra för att se dig omkring',
    liftEducation: 'Utbildningarna visas automatiskt under turen',
    mineText: 'Gruvingången representerar min tid som processoperatör på LKAB.',
    futureText: 'Nästa kapitel väntar bakom lavinspärren. Området öppnar när jag har något nytt att berätta.',
    loading: 'Laddar berget',
    fallback: '3D-vyn gick inte att starta. Erfarenheterna går att läsa här.',
    next: 'Åk nedåt', previous: 'Till föregående port',
    play: 'Starta automatiskt åk', pause: 'Pausa', resume: 'Fortsätt', replay: 'Åk igen',
    pisteHelp: 'Rulla nedåt eller svep uppåt för att åka. Styr med vänster och höger pil eller genom att dra i sidled.',
  },
  en: {
    portfolio: 'Back to portfolio',
    map: 'Back to the mountain',
    areas: { lift: 'Ride the lift and explore my education', slalom: 'My work experience', future: 'The future', studio: 'About me · home', workshop: 'The Workshop', mine: 'The LKAB mine entrance' },
    destinations: { lift: 'Lift', slalom: 'Work experience', studio: 'About me', workshop: 'Workshop' },
    zoomIn: 'Zoom in', zoomOut: 'Zoom out',
    mapControl: 'Scroll to zoom · Drag to rotate', mapTouch: 'Pinch to zoom · Drag to rotate',
    skiControl: 'Scroll down to ski', skiTouch: 'Swipe up to ski',
    light: 'Switch to daytime', dark: 'Switch to nighttime',
    closed: 'Closed due to avalanche risk',
    offer: 'Send a job offer',
    offerHint: 'Your job offer could be the start of the next chapter.',
    approach: 'The trail to the giant slalom course',
    liftReturn: 'Ski to the lift',
    liftControl: 'Press and drag to look around',
    liftEducation: 'Education cards change automatically during the ride',
    mineText: 'The mine entrance represents my time as a process operator at LKAB.',
    futureText: 'The next chapter awaits beyond the avalanche barrier. This part of the mountain will open when I have something new to share.',
    loading: 'Loading the mountain',
    fallback: 'The 3D view could not start. You can still read about my experience here.',
    next: 'Ski onward', previous: 'Back to the previous gate',
    play: 'Start the guided run', pause: 'Pause', resume: 'Resume', replay: 'Ski again',
    pisteHelp: 'Scroll down or swipe up to ski. Use the left and right arrow keys or drag sideways to steer.',
  },
}
