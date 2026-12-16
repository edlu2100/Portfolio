import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { collagePhotos, readHomeContent } from './homeContent'
import type { Language } from '../context/LanguageContext'
import { desktopScale, formatDeskClock } from './deskDisplay'
import { loadWorldLand, paintWorldMap, worldMapSize } from './worldMap'

const deskX = 0.18
export const monitorPanel = { x: deskX, y: 1.438, z: -3.18, width: 1.279, height: 0.7194375, depth: 0.013 }

function parts() {
  const cube = new THREE.BoxGeometry(1, 1, 1)
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 8)
  const palette = new Map<string, THREE.MeshStandardMaterial>()
  function paint(color: string) {
    let material = palette.get(color)
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color, roughness: 0.77 })
      palette.set(color, material)
    }
    return material
  }
  function box(group: THREE.Object3D, x: number, y: number, z: number, width: number, height: number, depth: number, color: string | THREE.Material) {
    const mesh = new THREE.Mesh(cube, typeof color === 'string' ? paint(color) : color)
    mesh.position.set(x, y, z)
    mesh.scale.set(width, height, depth)
    group.add(mesh)
    return mesh
  }
  function bar(group: THREE.Object3D, from: number[], to: number[], radius: number, color: string) {
    const start = new THREE.Vector3().fromArray(from)
    const end = new THREE.Vector3().fromArray(to)
    const delta = end.clone().sub(start)
    const mesh = new THREE.Mesh(cylinder, paint(color))
    mesh.position.copy(start).lerp(end, 0.5)
    mesh.scale.set(radius, delta.length(), radius)
    mesh.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, delta.normalize())
    group.add(mesh)
  }
  return { box, paint, bar }
}

export function paintedPanel(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return new THREE.MeshBasicMaterial({ color: '#b7c8c0' })
  draw(context)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return new THREE.MeshBasicMaterial({ map: texture })
}

export function createCabinInterior() {
  const cabin = new THREE.Group()
  const { box } = parts()
  const shell = '#b93b4b'
  const frame = '#303d49'
  const upholstery = '#34515a'
  const trim = '#674451'
  const glass = new THREE.MeshBasicMaterial({ color: '#a3d8e6', transparent: true, opacity: 0.035, depthWrite: false })
  const glow = new THREE.MeshBasicMaterial({ color: '#ffe5ae' })

  box(cabin, 0, -0.035, 0, 1.99, 0.13, 1.82, frame)
  box(cabin, 0, 0.04, 0, 1.82, 0.037, 1.64, '#4d5355')
  for (let i = 0; i < 13; i++) box(cabin, 0, 0.061, (i - 6) * 0.115, 1.69, 0.012, 0.016, '#687479')
  box(cabin, 0, 1.95, 0, 2.03, 0.16, 1.86, shell)
  box(cabin, 0, 1.87, 0, 1.86, 0.071, 1.7, frame)
  box(cabin, 0, 1.828, -0.06, 0.67, 0.021, 0.11, glow)
  box(cabin, 0, 2.26, 0, 0.095, 0.55, 0.095, frame)
  box(cabin, 0, 2.50, 0, 0.35, 0.10, 0.14, frame)

  for (const z of [-0.86, 0.86]) {
    box(cabin, 0, 0.29, z, 1.99, 0.51, 0.093, shell)
    box(cabin, 0, 0.52, z, 1.98, 0.095, 0.13, frame)
    box(cabin, 0, 1.79, z, 1.98, 0.14, 0.13, frame)
    box(cabin, 0, 1.132, z, 1.79, 1.17, 0.013, glass)
    for (const x of [-0.925, 0.925]) box(cabin, x, 1.07, z, 0.106, 1.56, 0.121, frame)
  }
  function sidePanel(parent: THREE.Group, x: number, z: number, width: number) {
    box(parent, x, 0.275, z, 0.095, 0.49, width, shell)
    box(parent, x, 0.52, z, 0.12, 0.075, width, frame)
    box(parent, x, 1.15, z, 0.014, 1.17, width, glass)
  }
  const doors = [-1, 1].map(side => {
    const door = new THREE.Group()
    cabin.add(door)
    sidePanel(door, 0.961, side * 0.255 + 0.08, 0.51)
    box(door, 0.959, 1.13, 0.08 + side * 0.026, 0.067, 1.23, 0.045, frame)
    box(door, 0.958, 1.72, side * 0.255 + 0.08, 0.087, 0.085, 0.51, frame)
    return { door, side }
  })
  for (const side of [-1, 1]) {
    const x = side * 0.947
    if (side < 0) sidePanel(cabin, x, 0, 1.72)
    else {
      sidePanel(cabin, x, -0.657, 0.445)
      sidePanel(cabin, x, 0.732, 0.285)
      for (const z of [-0.446, 0.596]) box(cabin, x, 0.93, z, 0.106, 1.72, 0.047, frame)
    }
    box(cabin, x, 1.79, 0, 0.14, 0.14, 1.71, frame)
    box(cabin, side * 0.734, 0.31, -0.58, 0.33, 0.15, 0.48, trim)
    box(cabin, side * 0.732, 0.4, -0.58, 0.34, 0.09, 0.5, upholstery)
    box(cabin, side * 0.866, 0.56, -0.58, 0.078, 0.32, 0.5, upholstery)
  }
  const glowLight = new THREE.PointLight('#ffdeb0', 7.5, 3.6, 2)
  glowLight.position.set(0, 1.66, -0.13)
  cabin.add(glowLight)
  function setDoors(open: number) {
    for (const { door, side } of doors) door.position.z = open * side * 0.49
  }
  return { cabin, glowLight, setDoors }
}

function createDesktopScreen() {
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 506
  const ctx = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  if (ctx) {
    ctx.fillStyle = '#585594'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    texture.needsUpdate = true
  }

  const desktop = new Image()
  let displayedLanguage: Language | undefined
  let desktopReady = false
  let paintedMinute = -1
  function refresh(now: number, language: Language) {
    if (displayedLanguage !== language) {
      displayedLanguage = language
      desktopReady = false
      desktop.src = `/berget-skrivbord-${language}.webp`
      paintedMinute = -1
      void desktop.decode().then(() => { if (displayedLanguage === language) desktopReady = true }).catch(() => {})
    }
    const minute = Math.floor(now / 60_000)
    if (!ctx || !desktopReady || paintedMinute === minute) return
    const { date, time, day, weekday, month } = formatDeskClock(new Date(now), language)
    ctx.drawImage(desktop, 0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.scale(desktopScale, desktopScale)
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'right'
    ctx.font = '500 12.5px system-ui'
    ctx.fillStyle = '#fffcff'
    ctx.fillText(`${date}   ${time}`, canvas.width / desktopScale - 18, 13)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#b83b52'
    ctx.font = '750 11.4px system-ui'
    ctx.fillText(weekday[0].toLocaleUpperCase(language) + weekday.slice(1), 30, 60)
    ctx.fillStyle = '#22242b'
    ctx.font = '500 37.6px system-ui'
    ctx.fillText(day, 30, 88)
    ctx.fillStyle = '#60636d'
    ctx.font = '500 10.7px system-ui'
    ctx.fillText(month[0].toLocaleUpperCase(language) + month.slice(1), 30, 117)
    ctx.fillStyle = '#f6f7fa'
    ctx.font = '500 26px system-ui'
    ctx.fillText(time, 138, 85)
    ctx.restore()
    paintedMinute = minute
    texture.needsUpdate = true
  }
  return { material, refresh }
}

export function createStudio(signal: AbortSignal) {
  const room = new THREE.Group()
  const { box, bar, paint } = parts()
  const fir = '#775749'
  const beam = '#604a40'
  const cedar = '#b48667'
  const pale = '#d9c6a9'
  const charcoal = '#283940'
  const rug = '#4d635e'

  box(room, 0, -0.35, 0.04, 7.18, 0.37, 7.75, '#54756e')
  box(room, 0, -0.17, 0.04, 7.08, 0.20, 7.65, '#7b9481')
  box(room, 0, -0.071, 0.04, 6.79, 0.18, 7.32, fir)
  const floorShades = ['#bc8b65', '#c09674', '#ba8b6a', '#b38967', '#c0966d']
  for (let i = 0; i < 16; i++) {
    const x = (i - 7.5) * 0.407
    box(room, x, 0.005, 0, 0.398, 0.03, 7.16, floorShades[i % floorShades.length])
    for (const z of [-2.25 + (i % 3) * 0.29, 1.04 + (i % 3) * 0.28]) box(room, x, 0.021, z, 0.396, 0.006, 0.018, '#876350')
  }
  box(room, 0, 1.55, -3.58, 6.7, 3.1, 0.18, pale)
  box(room, 0, 3.08, -3.58, 6.76, 0.14, 0.24, cedar)
  box(room, -3.27, 3.08, 0, 0.24, 0.14, 7.30, cedar)
  box(room, -3.18, 0.11, 0, 0.13, 0.22, 7.19, beam)
  box(room, -3.25, 1.54, 3.49, 0.22, 3.08, 0.19, cedar)
  box(room, 3.24, 1.54, -3.48, 0.22, 3.08, 0.19, cedar)
  box(room, 0, 0.11, -3.44, 6.7, 0.21, 0.17, beam)
  for (let row = 0; row < 7; row++) {
    const y = 0.25 + row * 0.405
    box(room, 0, y, -3.476, 6.68, 0.016, 0.015, '#ad896d')
  }

  const windowZ = -1.44
  const leftX = -3.27
  const sill = 0.984, lintel = 2.47
  const windowHeight = lintel - sill, windowY = (sill + lintel) / 2
  box(room, leftX, sill / 2, 0, 0.19, sill, 7.2, pale)
  box(room, leftX, (lintel + 3.10) / 2, 0, 0.19, 3.10 - lintel, 7.2, pale)
  box(room, leftX, windowY, (3.60 + 0.005) / 2, 0.19, windowHeight, 3.60 - 0.005, pale)
  box(room, leftX, windowY, (-3.60 - 2.89) / 2, 0.19, windowHeight, 3.60 - 2.89, pale)
  const outside = new THREE.Group()
  const enclosure = new THREE.Group()
  const entryWall = new THREE.Group()
  const rearWall = new THREE.Group()
  room.add(outside, enclosure, entryWall, rearWall)
  const skyPaint = new THREE.MeshBasicMaterial({ color: '#b5cfe0' })
  box(outside, -28, 8, 0, 0.1, 21, 39, skyPaint)
  box(outside, -13.1, -0.29, -1.5, 20.0, 0.34, 24.0, '#d4e4eb')
  const cone = new THREE.ConeGeometry(1, 1, 6)
  const ranges = ['#7d9bb4', '#91abbb', '#a8bdce']
  for (let i = 0; i < 10; i++) {
    const ridge = new THREE.Mesh(cone, paint(ranges[i % ranges.length]))
    const height = 3.2 + ((i * 43) % 8) * 0.89
    ridge.position.set(-23.3 + i % 3 * 1.94, height * 0.26, -14 + i * 2.98)
    ridge.scale.set(4.5, height, 4.1)
    outside.add(ridge)
  }
  for (const [index, [x, z, size]] of [[-5.3,-2.8,1.14],[-7.5,-4.7,1.28],[-7.7,1.65,1.2],[-9.5,-2.0,0.79],[-10.8,2.1,1.06],[-11.8,-7,1.6],[-11.9,6.1,1.4],[-14,-3.3,1.05],[-6.3,3.8,0.82],[-12.6,-5.7,1.39],[-8.3,-5.6,0.81],[-16.1,-7.2,1.49],[-11.2,-4.3,0.92]].entries()) {
    box(outside, x, size * 0.32 - 0.12, z, 0.12 * size, size * 0.66, 0.12 * size, '#736961')
    for (let layer = 0; layer < 3; layer++) {
      const tree = new THREE.Mesh(cone, paint(layer === 2 ? '#c1d5dd' : '#557987'))
      tree.position.set(x, (0.78 + 0.49 * layer) * size - 0.13, z)
      tree.scale.set((0.63 - 0.125 * layer) * size, 1.12 * size, (0.62 - 0.125 * layer) * size)
      tree.rotation.y = index * 0.45
      outside.add(tree)
    }
  }
  const glass = new THREE.MeshBasicMaterial({ color: '#a4ceef', transparent: true, opacity: 0.045, depthWrite: false })
  box(room, -3.338, 1.73, windowZ, 0.012, 1.51, 2.89, glass)
  box(entryWall, 3.37, 1.55, 0, 0.16, 3.10, 7.3, pale)
  box(entryWall, 3.24, 0.109, 0, 0.145, 0.19, 7.2, beam)
  box(rearWall, 0, 1.55, 3.64, 6.77, 3.10, 0.16, pale)
  box(enclosure, 0, 3.15, 0, 6.81, 0.15, 7.38, '#b78c70')
  box(enclosure, 0, 2.98, 0, 6.68, 0.18, 0.22, beam)
  box(enclosure, 0, 2.98, -2.40, 6.68, 0.18, 0.22, beam)

  for (const y of [0.984, 1.71, 2.47]) box(room, -3.15, y, windowZ, 0.19, 0.072, 2.91, beam)
  for (const z of [-2.89, windowZ, 0.005]) box(room, -3.15, 1.73, z, 0.19, 1.52, 0.073, beam)
  box(room, -3.15, 0.946, windowZ, 0.36, 0.075, 3.09, cedar)

  box(room, 0.18, 0.044, -0.07, 3.72, 0.032, 2.6, rug)
  for (const offset of [-1, 1]) {
    box(room, 0.18, 0.063, -0.07 + 1.16 * offset, 3.54, 0.005, 0.071, '#bfa17e')
    box(room, 0.18 + 1.72 * offset, 0.063, -0.07, 0.069, 0.005, 2.32, '#bfa17e')
  }
  const roundedGeometry = new Map<string, THREE.BufferGeometry>()
  function rounded(x: number, y: number, z: number, w: number, h: number, d: number, radius: number, color: string, parent: THREE.Group = room) {
    const id = `${w}:${h}:${d}:${radius}`
    let geometry = roundedGeometry.get(id)
    if (!geometry) {
      geometry = new RoundedBoxGeometry(w, h, d, 2, radius)
      roundedGeometry.set(id, geometry)
    }
    const mesh = new THREE.Mesh(geometry, paint(color))
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  rounded(deskX, 0.81, -2.72, 3.35, 0.105, 1.14, 0.025, '#9e7052')
  box(room, deskX, 0.763, -2.145, 3.30, 0.028, 0.04, '#b98765')
  for (const x of [-1.22, 1.56]) {
    for (const z of [-3.10, -2.32]) rounded(x, 0.39, z, 0.074, 0.78, 0.082, 0.013, charcoal)
    box(room, x, 0.155, -2.71, 0.062, 0.07, 0.75, charcoal)
  }
  box(room, deskX, 0.23, -3.09, 2.76, 0.061, 0.05, charcoal)
  const grain = paintedPanel(1024, 170, ctx => {
    ctx.fillStyle = '#9b6b4d'; ctx.fillRect(0, 0, 1024, 170)
    for (let i = 0; i < 53; i++) {
      const y = i * 3.22
      ctx.strokeStyle = i % 4 === 0 ? '#dda67d6a' : '#643e2a38'
      ctx.lineWidth = i % 5 === 0 ? 1.6 : 0.7
      ctx.beginPath(); ctx.moveTo(0, y)
      ctx.bezierCurveTo(295, y + Math.sin(i * 0.56) * 11, 687, y + Math.cos(i * 0.84) * 9, 1024, y)
      ctx.stroke()
    }
  })
  const deskSurface = new THREE.Mesh(new THREE.PlaneGeometry(3.292, 1.083), new THREE.MeshStandardMaterial({ map: grain.map, roughness: 0.73 }))
  grain.dispose()
  deskSurface.rotation.x = -Math.PI * 0.5
  deskSurface.position.set(deskX, 0.864, -2.72)
  room.add(deskSurface)

  const { material: screen, refresh: refreshDesktopScreen } = createDesktopScreen()
  const stand = '#8c9393'
  rounded(deskX, 0.878, -3.16, 0.49, 0.032, 0.29, 0.015, stand)
  const stem = rounded(deskX, 1.063, -3.274, 0.105, 0.35, 0.06, 0.018, '#767d82')
  stem.rotation.x = -0.13
  rounded(deskX, 1.26, -3.235, 0.21, 0.143, 0.038, 0.012, '#4b5357')
  box(room, deskX, 0.981, -3.241, 0.043, 0.023, 0.008, '#43494b')
  const cableGuide = new THREE.CatmullRomCurve3([
    new THREE.Vector3(deskX - 0.02, 1.12, -3.259), new THREE.Vector3(deskX - 0.02, 0.96, -3.258),
    new THREE.Vector3(deskX + 0.06, 0.888, -3.29), new THREE.Vector3(deskX + 0.23, 0.871, -3.271),
  ])
  room.add(new THREE.Mesh(new THREE.TubeGeometry(cableGuide, 15, 0.005, 6), paint('#393e3d')))
  rounded(monitorPanel.x, monitorPanel.y, monitorPanel.z - 0.033, monitorPanel.width + 0.030, monitorPanel.height + 0.044, 0.062, 0.014, '#232a2f')
  const monitorDisplay = box(room, monitorPanel.x, monitorPanel.y, monitorPanel.z, monitorPanel.width, monitorPanel.height, monitorPanel.depth, screen)
  box(room, monitorPanel.x + 0.61, monitorPanel.y - monitorPanel.height * 0.5 - 0.012, monitorPanel.z, 0.012, 0.004, 0.008, '#83c0a3')

  rounded(deskX, 0.873, -2.45, 1.33, 0.015, 0.49, 0.007, '#3a4848')
  rounded(deskX, 0.879, -2.45, 1.312, 0.005, 0.472, 0.002, '#485756')
  rounded(deskX, 0.897, -2.40, 0.59, 0.025, 0.233, 0.012, '#afb5ae')
  rounded(deskX, 0.91, -2.40, 0.57, 0.011, 0.213, 0.005, '#222a2c')
  for (let row = 0; row < 5; row++) for (let key = 0; key < 14; key++) {
    if (row === 4 && key >= 4 && key <= 9) continue
    const cap = key === 13 || (row === 0 && key === 0) ? '#777875' : '#485251'
    rounded(deskX + (key - 6.5) * 0.0395, 0.92, -2.491 + row * 0.042, 0.034, 0.012, 0.035, 0.004, cap)
  }
  rounded(deskX, 0.92, -2.323, 0.229, 0.012, 0.035, 0.004, '#555f5d')

  const mouse = new THREE.Group()
  mouse.position.set(deskX + 0.46, 0.881, -2.409)
  mouse.rotation.y = -0.16
  room.add(mouse)
  const mouseBase = rounded(0, 0.010, 0, 0.121, 0.017, 0.201, 0.008, '#363f40', mouse)
  mouseBase.scale.z = 0.97
  const mouseSurface = new THREE.LatheGeometry([
    [0, 0.011], [1, 0.011], [0.998, 0.029], [0.87, 0.046], [0.59, 0.051], [0, 0.053],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 26)
  const shell = new THREE.Mesh(mouseSurface, paint('#d3d5cf'))
  shell.scale.set(0.065, 1, 0.106)
  mouse.add(shell)
  const mouseSeam = new THREE.Mesh(new THREE.LatheGeometry([
    new THREE.Vector2(0.994, 0.016), new THREE.Vector2(0.998, 0.019),
  ], 26), paint('#737977'))
  mouseSeam.scale.copy(shell.scale).multiply(new THREE.Vector3(1.005, 1, 1.005))
  mouse.add(mouseSeam)
  rounded(0, 0.047, -0.065, 0.022, 0.006, 0.038, 0.003, '#505958', mouse)
  bar(mouse, [0, 0.049, -0.070], [0, 0.029, -0.104], 0.0016, '#747976')
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.009, 18), paint('#303737'))
  scroll.rotation.z = Math.PI / 2
  scroll.position.set(0, 0.045, -0.061)
  mouse.add(scroll)
  for (const z of [-0.066, -0.061, -0.056]) box(mouse, 0, 0.057, z, 0.008, 0.001, 0.0012, '#616a68')
  rounded(0, 0.053, 0.051, 0.022, 0.001, 0.004, 0.0004, '#a2a9a5', mouse)

  const speakerDrivers = []
  for (const x of [deskX - 0.87, deskX + 0.87]) {
    const z = -3.14
    box(room, x, 1.075, z, 0.265, 0.43, 0.264, '#43352f')
    box(room, x, 1.075, z + 0.137, 0.223, 0.39, 0.013, '#20262a')
    for (const [y, radius] of [[1.008, 0.079], [1.207, 0.033]]) {
      const gasket = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 8, 24), paint('#555859'))
      gasket.position.set(x, y, z + 0.155)
      room.add(gasket)
      const cone = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), paint('#323a41'))
      cone.scale.set(radius - 0.012, radius - 0.012, radius * 0.23)
      cone.position.set(x, y, z + 0.155)
      cone.userData.rest = cone.position.z
      room.add(cone)
      speakerDrivers.push(cone)
    }
    box(room, x + 0.081, 0.908, z + 0.15, 0.015, 0.012, 0.006, '#c78858')
  }
  const lampX = deskX + 1.18
  box(room, lampX, 0.889, -2.57, 0.32, 0.056, 0.245, charcoal)
  bar(room, [lampX, 0.92, -2.58], [lampX - 0.02, 1.48, -2.74], 0.023, charcoal)
  bar(room, [lampX - 0.02, 1.48, -2.74], [lampX - 0.31, 1.52, -2.70], 0.018, charcoal)
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.172, 0.158, 12), paint('#976544'))
  shade.position.set(lampX - 0.34, 1.474, -2.67)
  shade.rotation.z = -0.19
  room.add(shade)
  const lampLight = new THREE.PointLight('#ffd18c', 13, 3.0, 2)
  lampLight.position.set(lampX - 0.37, 1.393, -2.65)
  room.add(lampLight)

  function framed(x: number, y: number, width: number, height: number, picture: THREE.Material,
    { parent = room, z = -3.409, yaw = 0 }: { parent?: THREE.Group; z?: number; yaw?: number } = {}) {
    const frame = new THREE.Group()
    frame.position.set(x, y, z)
    frame.rotation.y = yaw
    parent.add(frame)
    rounded(0, 0, 0, width + 0.12, height + 0.12, 0.05, 0.014, '#4b4037', frame)
    box(frame, 0, 0, 0.03, width + 0.066, height + 0.066, 0.012, '#d6c6ab')
    box(frame, 0, 0, 0.039, width, height, 0.008, picture)
  }

  const mapSurface = paintedPanel(worldMapSize.width, worldMapSize.height, paintWorldMap)
  framed(0, 1.94, 3.18, 3.18 * worldMapSize.height / worldMapSize.width, mapSurface,
    { parent: rearWall, z: 3.535, yaw: Math.PI })

  const photos: { url: string; material: THREE.MeshStandardMaterial }[] = []
  function photo(url: string) {
    const material = new THREE.MeshStandardMaterial({ color: '#f0e2d0', roughness: 0.98 })
    photos.push({ url, material })
    return material
  }
  const imageLoader = new THREE.TextureLoader()
  function applyPhoto(material: THREE.MeshStandardMaterial, url: string) {
    material.map?.dispose()
    material.map = imageLoader.load(url)
    material.map.colorSpace = THREE.SRGBColorSpace
    material.map.anisotropy = 4
    material.needsUpdate = true
  }
  let loaded = false
  let goals: Record<Language, string[]> = { en: [], sv: [] }
  let goalsLanguage: Language | undefined
  const goalsSurface = paintedPanel(520, 666, paintGoals)
  function paintGoals(ctx: CanvasRenderingContext2D) {
    const language = goalsLanguage ?? 'en'
    ctx.fillStyle = '#e8ddc8'
    ctx.fillRect(0, 0, 520, 666)
    ctx.fillStyle = '#2c4543'
    ctx.textAlign = 'center'
    ctx.font = '58px Georgia'
    ctx.fillText(language === 'en' ? 'Goals' : 'Mål', 260, 100)
    ctx.strokeStyle = '#86745d'
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(55, 133); ctx.lineTo(465, 133); ctx.stroke()
    ctx.textAlign = 'left'
    ctx.font = '28px Georgia'
    for (let row = 0; row < 5; row++) {
      const y = 206 + row * 84
      ctx.strokeRect(55, y - 25, 26, 26)
      ctx.fillText(goals[language][row] ?? '', 98, y, 365)
      ctx.beginPath(); ctx.moveTo(98, y + 18); ctx.lineTo(465, y + 18); ctx.stroke()
    }
  }
  function refreshGoals() {
    const texture = goalsSurface.map
    const canvas = texture?.image as HTMLCanvasElement | undefined
    const ctx = canvas?.getContext('2d')
    if (texture && ctx) {
      paintGoals(ctx)
      texture.needsUpdate = true
    }
  }
  const goalsPin = new THREE.Vector3(-2.0, 1.98, -3.35)
  framed(goalsPin.x, goalsPin.y, 0.80, 1.02, goalsSurface)
  function loadRoomPhotos() {
    if (loaded) return
    loaded = true
    const mapTexture = mapSurface.map
    const mapCanvas = mapTexture?.image as HTMLCanvasElement | undefined
    const mapContext = mapCanvas?.getContext('2d')
    if (mapTexture && mapContext) {
      void loadWorldLand(signal).then(land => {
        if (signal.aborted) return
        paintWorldMap(mapContext, land)
        mapTexture.needsUpdate = true
      }).catch(() => { /* Keep the place markers visible if the map asset is unavailable. */ })
    }
    void readHomeContent().then(content => {
      if (signal.aborted) return
      goals = content.goals
      refreshGoals()
    })
    for (const { url, material } of photos) applyPhoto(material, url)
  }
  const gallery = new THREE.Group()
  gallery.position.set(3.272, 1.98, 2.49)
  gallery.rotation.y = -Math.PI * 0.5
  gallery.scale.x = 0.89
  entryWall.add(gallery)
  const collagePin = gallery.position.clone().add(new THREE.Vector3(-0.05, 0, 0))
  const collageLight = new THREE.PointLight('#ffe9ca', 0, 4.5, 2)
  collageLight.position.set(1.71, 2.57, 2.29)
  room.add(collageLight)
  const placements = [
    [-0.56, 0.268, 0.47, 0.316, 0.070], [0, 0.289, 0.326, 0.390, -0.032], [0.55, 0.235, 0.483, 0.319, -0.075],
    [-0.27, -0.261, 0.45, 0.326, -0.061], [0.27, -0.254, 0.45, 0.326, 0.061],
  ]
  const collageCorners = placements.map(([x, y, width, height, angle], index) => {
    const print = new THREE.Group()
    print.position.set(x, y, 0.018)
    print.rotation.z = angle
    gallery.add(print)
    box(print, 0, 0, 0, width + 0.046, height + 0.065, 0.012, '#ebe0cc')
    box(print, 0, 0.010, 0.008, width, height, 0.010, photo(collagePhotos[index].src))
    box(print, 0.022, height * 0.5 + 0.023, 0.021, 0.027, 0.021, 0.023, index % 2 ? '#82948b' : '#ad7764')
    return [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].map(([u, v]) =>
      print.localToWorld(new THREE.Vector3(u * (width + 0.046), v * (height + 0.065), 0.014)))
  })

  const doorZ = 0.65
  box(entryWall, 3.268, 1.16, doorZ, 0.145, 2.31, 1.26, '#624d3e')
  box(entryWall, 3.169, 1.12, doorZ, 0.087, 2.19, 1.07, '#a48065')
  for (const y of [0.57, 1.51]) box(entryWall, 3.116, y, doorZ, 0.039, 0.65, 0.82, '#8e6d54')
  box(entryWall, 3.062, 1.016, doorZ - 0.35, 0.09, 0.049, 0.17, '#dfc392')
  const doorPin = new THREE.Vector3(3.08, 1.40, doorZ)

  for (const z of [-2.96, 0.06]) {
    const curtainShade = '#bfa886'
    for (let pleat = 0; pleat < 6; pleat++) {
      const curtain = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.74, 9), paint(curtainShade))
      curtain.position.set(-3.018 + (pleat % 2) * 0.027, 1.70, z + (pleat - 2.5) * 0.051)
      curtain.scale.x = 0.75
      room.add(curtain)
    }
  }
  bar(room, [-3.02, 2.57, -3.27], [-3.02, 2.57, 0.39], 0.023, '#483c33')

  const shelfX = 2.94, shelfZ = -1.30
  rounded(shelfX + 0.22, 0.96, shelfZ, 0.046, 1.82, 0.88, 0.009, '#775846')
  for (const z of [shelfZ - 0.46, shelfZ + 0.46]) rounded(shelfX, 0.94, z, 0.46, 1.88, 0.055, 0.009, '#966f52')
  for (const y of [0.105, 0.47, 0.86, 1.25, 1.66, 1.88]) rounded(shelfX, y, shelfZ, 0.46, 0.045, 0.89, 0.008, '#a47959')
  const bookColors = ['#435f63', '#866050', '#a99065', '#526e61', '#c4ae87', '#6a6862']
  for (const [row, y] of [0.49, 0.89, 1.28].entries()) for (let n = 0; n < 6; n++) {
    const tall = 0.17 + (n * 7 % 13) * 0.009
    const spine = rounded(shelfX - 0.09, y + tall * 0.5, shelfZ - 0.31 + n * 0.103, 0.232, tall, 0.081, 0.008, bookColors[(n + row * 2) % bookColors.length])
    spine.rotation.x = n === 5 ? -0.15 : 0
    box(room, shelfX - 0.21, y + tall * 0.66, spine.position.z, 0.013, 0.006, 0.061, '#c2b295')
  }
  rounded(shelfX, 0.245, shelfZ - 0.18, 0.33, 0.23, 0.38, 0.019, '#61726c')
  rounded(shelfX, 0.23, shelfZ + 0.24, 0.31, 0.20, 0.31, 0.015, '#81735b')

  rounded(2.40, 0.424, 3.20, 1.12, 0.085, 0.49, 0.022, '#936b4e')
  rounded(2.40, 0.48, 3.20, 1.03, 0.056, 0.405, 0.025, '#887c64')
  rounded(2.40, 0.126, 3.20, 1.01, 0.037, 0.44, 0.01, '#846044')
  for (const x of [1.89, 2.91]) for (const z of [3.01, 3.38]) {
    rounded(x, 0.215, z, 0.058, 0.39, 0.059, 0.009, '#5e4d3e')
  }
  rounded(2.68, 0.252, 3.22, 0.37, 0.208, 0.32, 0.022, '#aa916d')
  for (const y of [0.20, 0.24, 0.28, 0.32]) box(room, 2.68, y, 3.055, 0.33, 0.012, 0.012, '#887454')
  rounded(2.02, 0.185, 3.17, 0.115, 0.085, 0.23, 0.025, '#414a49').rotation.y = -0.16
  rounded(2.16, 0.185, 3.18, 0.115, 0.085, 0.23, 0.025, '#414a49').rotation.y = -0.04
  const hooksY = 1.69
  rounded(3.267, hooksY, -0.43, 0.055, 0.099, 0.58, 0.024, '#87684d', entryWall)
  for (const z of [-0.61, -0.43, -0.25]) {
    bar(entryWall, [3.242, hooksY, z], [3.164, hooksY, z], 0.015, '#454b49')
    bar(entryWall, [3.164, hooksY, z], [3.15, hooksY + 0.055, z], 0.015, '#454b49')
    rounded(3.149, hooksY + 0.057, z, 0.034, 0.034, 0.034, 0.015, '#9d8267', entryWall)
  }
  rounded(3.151, 1.411, -0.597, 0.075, 0.50, 0.095, 0.028, '#5b7467', entryWall).rotation.x = -0.093
  rounded(3.119, 1.477, -0.662, 0.069, 0.37, 0.093, 0.025, '#6d8270', entryWall).rotation.x = 0.065
  for (const [y, z] of [[1.184, -0.574], [1.31, -0.67]]) {
    rounded(3.14, y, z, 0.075, 0.030, 0.088, 0.012, '#8e9c85', entryWall)
  }

  const couch = new THREE.Group()
  couch.position.set(-2.27, 0, 1.48)
  couch.rotation.y = Math.PI / 2
  room.add(couch)
  const couchFabric = '#60756a'
  const seatTop = 0.53
  const seatThickness = 0.16
  rounded(0, 0.135, 0, 2.26, 0.061, 0.87, 0.026, '#7b5742', couch)
  rounded(0, 0.269, 0, 2.36, 0.215, 0.96, 0.065, couchFabric, couch)
  rounded(0, 0.674, -0.39, 2.28, 0.64, 0.24, 0.095, couchFabric, couch).rotation.x = -0.10
  for (const side of [-1, 1]) {
    const x = side * 0.467
    rounded(x, seatTop - seatThickness / 2, 0.071, 0.918, seatThickness, 0.762, 0.055, '#84958a', couch)
    rounded(x, 0.731, -0.246, 0.918, 0.54, 0.215, 0.10, '#798d81', couch).rotation.x = -0.13
    rounded(side * 1.055, 0.466, 0.007, 0.252, 0.348, 0.935, 0.092, couchFabric, couch)
    for (const z of [-0.32, 0.33]) rounded(side * 0.88, 0.063, z, 0.086, 0.126, 0.09, 0.012, '#53463a', couch)
  }
  const pillowGeometry = new THREE.SphereGeometry(1, 32, 20)
  const pillowVertices = pillowGeometry.attributes.position
  const soften = (value: number) => Math.sign(value) * Math.pow(Math.abs(value), 0.55)
  for (let i = 0; i < pillowVertices.count; i++) {
    pillowVertices.setXYZ(i, soften(pillowVertices.getX(i)), soften(pillowVertices.getY(i)), pillowVertices.getZ(i))
  }
  pillowGeometry.computeVertexNormals()
  function throwPillow(x: number, width: number, height: number, color: string, tilt: number) {
    const pillow = new THREE.Mesh(pillowGeometry, paint(color))
    pillow.scale.set(width / 2, height / 2, 0.087)
    pillow.rotation.set(-0.14, 0, tilt)
    // Measure the rotated cushion in sofa coordinates before attaching it.
    const bounds = new THREE.Box3().setFromObject(pillow, true)
    pillow.position.set(x, seatTop - bounds.min.y, -0.125 - bounds.min.z)
    couch.add(pillow)
  }
  throwPillow(-0.63, 0.39, 0.41, '#c39475', 0.19)
  throwPillow(0.61, 0.40, 0.36, '#d6bb90', -0.12)

  rounded(-2.68, 0.08, 2.92, 0.36, 0.061, 0.35, 0.019, '#5e5147')
  bar(room, [-2.68, 0.102, 2.92], [-2.68, 1.63, 2.92], 0.017, '#574b42')
  const readingShade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.23, 0.26, 15), paint('#b6a182'))
  readingShade.position.set(-2.68, 1.65, 2.92)
  room.add(readingShade)
  const readingLight = new THREE.PointLight('#ffd39a', 24, 4.8, 2)
  readingLight.position.set(-2.65, 1.53, 2.72)
  room.add(readingLight)
  const tableX = -0.81, tableZ = 1.54
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.94, 0.062, 46), paint('#9d7555'))
  top.scale.set(0.47, 1, 0.62)
  top.position.set(tableX, 0.395, tableZ)
  room.add(top)
  for (const angle of [0.32, 2.41, 4.51]) {
    const x = Math.sin(angle), z = Math.cos(angle)
    bar(room, [tableX + x * 0.37, 0.038, tableZ + z * 0.46], [tableX + x * 0.26, 0.385, tableZ + z * 0.37], 0.036, '#624d3d')
  }
  for (const y of [0.431, 0.469]) rounded(-0.94, y, 1.70, 0.28, 0.009, 0.21, 0.004, '#48656b').rotation.y = -0.24
  rounded(-0.94, 0.45, 1.702, 0.269, 0.03, 0.202, 0.007, '#d4c2a0').rotation.y = -0.24
  const mug = new THREE.Mesh(new THREE.LatheGeometry([
    [0, 0], [0.041, 0], [0.049, 0.02], [0.057, 0.107], [0.050, 0.107], [0.044, 0.020], [0, 0.018],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 22), paint('#bd8265'))
  mug.position.set(-0.63, 0.428, 1.33)
  room.add(mug)
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 16), paint('#bd8265'))
  mugHandle.position.set(-0.565, 0.479, 1.33)
  room.add(mugHandle)

  const skiRack = new THREE.Group()
  skiRack.position.set(2.6, 0.0, -3.22)
  room.add(skiRack)
  for (const side of [-1, 1]) {
    box(skiRack, side * 0.102, 0.92, 0.16, 0.134, 1.82, 0.061, side < 0 ? '#758fa5' : '#cc8877').rotation.x = -0.12
    box(skiRack, side * 0.102, 1.809, 0.056, 0.123, 0.13, 0.059, '#e9ccb0').rotation.x = -0.42
    bar(skiRack, [0.31 + side * 0.072, 0.04, 0.25], [0.28 + side * 0.072, 1.34, 0.085], 0.019, '#54727d')
  }

  const chair = new THREE.Group()
  chair.position.set(deskX, 0.071, -1.55)
  chair.rotation.y = 0.28
  room.add(chair)
  box(chair, 0, 0.49, 0, 0.62, 0.14, 0.57, '#566e66')
  box(chair, 0, 0.802, 0.252, 0.61, 0.56, 0.115, '#566e66').rotation.x = 0.16
  bar(chair, [0, 0.1, 0], [0, 0.45, 0], 0.046, charcoal)
  for (let i = 0; i < 5; i++) {
    const angle = i * 2 * Math.PI / 5
    const x = Math.sin(angle) * 0.28, z = Math.cos(angle) * 0.28
    bar(chair, [0, 0.12, 0], [x, 0.071, z], 0.024, charcoal)
    const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.046, 10), paint(charcoal))
    caster.rotation.z = Math.PI / 2
    caster.position.set(x, 0.042, z)
    chair.add(caster)
  }

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.145, 0.29, 10), paint('#a8795c'))
  pot.position.set(-2.39, 0.16, -2.76)
  room.add(pot)
  for (let i = 0; i < 8; i++) {
    const angle = i * 2.4
    const x = -2.39 + Math.sin(angle) * 0.22
    const z = -2.76 + Math.cos(angle) * 0.22
    const y = 0.58 + (i % 3) * 0.12
    bar(room, [-2.39, 0.265, -2.76], [x, y, z], 0.018, '#526b57')
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), paint(i % 2 ? '#6d8973' : '#557765'))
    leaf.position.set(x, y, z)
    leaf.scale.set(0.145, 0.239, 0.053)
    leaf.rotation.set(0.28, angle, -0.53)
    room.add(leaf)
  }

  const documents = new THREE.Group()
  documents.position.set(deskX - 0.85, 0.874, -2.36)
  documents.rotation.y = -0.066
  room.add(documents)
  box(documents, -0.006, -0.008, -0.005, 0.303, 0.005, 0.388, '#d8cdb8').rotation.y = -0.029
  box(documents, 0.009, -0.004, 0.006, 0.287, 0.004, 0.369, '#eee8db').rotation.y = 0.021
  const paper = new THREE.MeshStandardMaterial({ color: '#fff9ed', roughness: 0.98 })
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.285, 0.37), paper)
  sheet.rotation.x = -Math.PI * 0.5
  documents.add(sheet)
  const paperPin = documents.position.clone().add(new THREE.Vector3(0, 0.045, 0))
  const face = monitorPanel.z + monitorPanel.depth * 0.5
  const monitorPin = new THREE.Vector3(monitorPanel.x, monitorPanel.y + monitorPanel.height * 0.5, face)
  const corner = (x: number, y: number) => new THREE.Vector3(monitorPanel.x + monitorPanel.width * x, monitorPanel.y + monitorPanel.height * y, face)
  const monitorCorners = [corner(-0.5, 0.5), corner(0.5, 0.5), corner(-0.5, -0.5), corner(0.5, -0.5)]
  const ambient = new THREE.HemisphereLight('#fff0d6', '#b68b73', 1.82)
  const key = new THREE.PointLight('#ffe3b4', 27, 10, 2)
  key.position.set(0.67, 2.53, -0.54)
  const windowLight = new THREE.PointLight('#b0d5f5', 32, 9.0, 2)
  windowLight.position.set(-2.98, 1.67, -1.18)
  const screenGlow = new THREE.PointLight('#c3b9ff', 0.48, 1.6, 2)
  screenGlow.position.set(deskX, 1.18, -2.65)
  room.add(ambient, key, windowLight, screenGlow)
  let paperLanguage: Language | undefined
  function refreshDesk(now: number, language: Language) {
    refreshDesktopScreen(now, language)
    if (goalsLanguage !== language) {
      goalsLanguage = language
      refreshGoals()
    }
    if (paperLanguage === language) return
    paperLanguage = language
    applyPhoto(paper, `/berget-cv-desk-${language}.webp`)
  }
  const roomPins = { cv: paperPin, monitor: monitorPin, door: doorPin, goals: goalsPin, collage: collagePin }
  const collage = { center: collagePin, corners: collageCorners, light: collageLight }
  return { room, ambient, key, windowLight, screenGlow, outside, enclosure, entryWall, rearWall, skyPaint, roomPins, collage, speakerDrivers, lampLight, readingLight, monitorCorners, monitorDisplay, refreshDesktopScreen: refreshDesk, loadRoomPhotos }
}
