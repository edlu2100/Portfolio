import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { collagePhotos, readHomeContent } from './homeContent'
import type { Language } from '../context/LanguageContext'
import { desktopScale, formatDeskClock } from './deskDisplay'
import { loadWorldLand, paintWorldMap, worldMapSize } from './worldMap'
import { getWorkshopText, type WorkshopPin, type WorkshopProjectKey } from './workshopContent'

export const garagePassage = { studioX: 2.43, garageX: 2.43, width: 1.04, height: 2.06, studioWall: 3.64, garageWall: -4.13 }
export const garageOffset = {
  x: garagePassage.studioX - garagePassage.garageX,
  z: garagePassage.studioWall - garagePassage.garageWall + 0.17,
}

function wallWithGarageDoor(wall: THREE.Group, x: number, z: number, span: number, height: number, depth: number, color: string, trim: string) {
  const { box } = parts()
  const { width, height: opening } = garagePassage
  const start = x - width / 2, end = x + width / 2
  for (const [low, high] of [[-span / 2, start], [end, span / 2]]) {
    box(wall, (low + high) / 2, height / 2, z, high - low, height, depth, color)
  }
  box(wall, x, (height + opening) / 2, z, width, height - opening, depth, color)
  for (const edge of [start, end]) box(wall, edge, opening / 2, z, 0.074, opening, depth + 0.07, trim)
  box(wall, x, opening, z, width + 0.074, 0.088, depth + 0.07, trim)
}

const deskX = 0.18
export const monitorPanel = { x: deskX, y: 1.438, z: -3.18, width: 1.279, height: 0.7194375, depth: 0.013 }
export const studioFloorPlant = { x: 2.56, z: -2.92, radius: 0.29 }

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

function addStudioFloorPlant(room: THREE.Group) {
  const { paint, bar } = parts()
  const plant = new THREE.Group()
  plant.position.set(studioFloorPlant.x, 0.023, studioFloorPlant.z)
  room.add(plant)
  const pot = new THREE.Mesh(new THREE.LatheGeometry([
    [0, 0], [0.202, 0], [0.222, 0.027], [0.266, 0.315], [0.29, 0.33],
    [0.29, 0.384], [0.265, 0.39], [0.246, 0.36], [0.216, 0.07], [0, 0.07],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 32), paint('#b87960'))
  plant.add(pot)
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.25, 28), paint('#5b4939'))
  soil.rotation.x = -Math.PI / 2
  soil.position.y = 0.343
  plant.add(soil)

  const colors = ['#486b4d', '#517858', '#62865b', '#709365']
    .map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.83, side: THREE.DoubleSide }))
  const leaves = [
    [0.26, 0.68, 0.94, 0.50], [1.32, 0.79, 1.12, 0.47], [2.41, 0.75, 1.03, 0.44],
    [3.55, 0.89, 1.26, 0.48], [4.57, 0.83, 1.17, 0.43], [5.50, 0.94, 1.30, 0.50],
    [0.72, 1.07, 1.55, 0.43], [1.92, 1.16, 1.55, 0.46], [3.00, 1.13, 1.46, 0.39],
    [4.03, 1.26, 1.66, 0.40], [5.19, 1.22, 1.65, 0.34], [0.05, 1.35, 1.84, 0.23],
  ]
  for (const [index, [angle, startY, tipY, reach]] of leaves.entries()) {
    const radial = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle))
    const sideways = new THREE.Vector3(radial.z, 0, -radial.x)
    const start = radial.clone().multiplyScalar(0.14).setY(startY)
    const tip = radial.clone().multiplyScalar(reach).setY(tipY)
    const normal = tip.clone().sub(start).cross(sideways).normalize()
    const root = radial.clone().multiplyScalar(0.045).setY(0.35)
    const bend = root.clone().lerp(start, 0.57)
    bend.x *= 0.82
    bend.z *= 0.82
    bar(plant, root.toArray(), bend.toArray(), 0.012, '#52674b')
    bar(plant, bend.toArray(), start.toArray(), 0.008, '#718059')

    const vertices: number[] = []
    const indices: number[] = []
    for (let step = 0; step <= 8; step++) {
      const t = step / 8
      const swell = Math.sin(t * Math.PI)
      const center = start.clone().lerp(tip, t).addScaledVector(normal, 0.084 * swell)
      const halfWidth = 0.006 + 0.10 * Math.pow(swell, 0.85)
      vertices.push(...center.clone().addScaledVector(sideways, -halfWidth).addScaledVector(normal, -0.024 * swell).toArray(),
        ...center.toArray(), ...center.clone().addScaledVector(sideways, halfWidth * 0.92).addScaledVector(normal, -0.027 * swell).toArray())
      if (step > 0) {
        const row = step * 3
        indices.push(row - 3, row, row - 2, row - 2, row, row + 1,
          row - 2, row + 1, row - 1, row - 1, row + 1, row + 2)
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    plant.add(new THREE.Mesh(geometry, colors[index % colors.length]))
  }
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

function paintWorkshopWhiteboard(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas
  ctx.fillStyle = '#fbfcfa'
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.globalAlpha = 0.12
  ctx.strokeStyle = '#aeb8b3'
  ctx.lineWidth = 5
  for (const y of [177, 298, 442]) {
    ctx.beginPath(); ctx.moveTo(25, y); ctx.bezierCurveTo(145, y - 10, 290, y + 7, 405, y); ctx.stroke()
  }
  ctx.restore()

  const ink = '#315f7d'
  const red = '#b75e56'
  ctx.fillStyle = ink
  ctx.font = 'italic 39px "Comic Sans MS", "Bradley Hand", cursive'
  ctx.fillText('F = m · a', 50, 105)
  ctx.fillText('v = Δs / Δt', 438, 110)
  ctx.fillStyle = red
  ctx.fillText('Eₚ = m · g · h', 52, 205)
  ctx.fillStyle = ink
  ctx.fillText('P = W / t', 462, 210)

  ctx.strokeStyle = '#677a83'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(45, 445)
  ctx.lineTo(785, 445)
  ctx.stroke()

  // A small free-body sketch beside the equations, like notes left during a working session.
  ctx.strokeStyle = '#455f68'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(112, 414)
  ctx.lineTo(347, 310)
  ctx.stroke()
  ctx.strokeStyle = '#9caa9f'
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(112, 414); ctx.lineTo(347, 414); ctx.lineTo(347, 310); ctx.stroke()
  ctx.save()
  ctx.translate(237, 357)
  ctx.rotate(-0.42)
  ctx.fillStyle = '#d7e1dc'
  ctx.strokeStyle = ink
  ctx.lineWidth = 2.5
  ctx.fillRect(-28, -19, 56, 38)
  ctx.strokeRect(-28, -19, 56, 38)
  ctx.restore()

  const arrow = (fromX: number, fromY: number, toX: number, toY: number, color: string) => {
    const angle = Math.atan2(toY - fromY, toX - fromX)
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(toX, toY); ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(toX, toY)
    ctx.lineTo(toX - 10 * Math.cos(angle - 0.46), toY - 10 * Math.sin(angle - 0.46))
    ctx.lineTo(toX - 10 * Math.cos(angle + 0.46), toY - 10 * Math.sin(angle + 0.46))
    ctx.closePath(); ctx.fill()
  }
  arrow(237, 357, 270, 286, red)
  arrow(237, 357, 203, 424, ink)
  arrow(237, 357, 185, 334, '#71896b')
  ctx.fillStyle = red
  ctx.font = 'italic 19px "Comic Sans MS", "Bradley Hand", cursive'
  ctx.fillText('Fᵍ', 275, 285)
  ctx.fillStyle = ink
  ctx.fillText('Fᶠ', 175, 431)
  ctx.fillStyle = '#71896b'
  ctx.fillText('Fᴺ', 159, 328)

  // A simple hand-drawn motion graph balances the board without looking like a poster.
  ctx.strokeStyle = '#83928a'
  ctx.lineWidth = 1.6
  ctx.beginPath(); ctx.moveTo(492, 412); ctx.lineTo(770, 412); ctx.moveTo(492, 412); ctx.lineTo(492, 274); ctx.stroke()
  ctx.strokeStyle = red
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(507, 397)
  ctx.bezierCurveTo(563, 390, 590, 366, 625, 359)
  ctx.bezierCurveTo(682, 348, 690, 307, 756, 286)
  ctx.stroke()
  ctx.fillStyle = ink
  ctx.font = 'italic 19px "Comic Sans MS", "Bradley Hand", cursive'
  ctx.fillText('s(t)', 752, 277)
  ctx.fillText('t', 772, 420)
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
  box(entryWall, 3.37, 1.55, 0, 0.16, 3.1, 7.3, pale)
  box(entryWall, 3.24, 0.109, 0, 0.145, 0.19, 7.2, beam)
  wallWithGarageDoor(rearWall, garagePassage.studioX, garagePassage.studioWall, 6.77, 3.10, 0.16, pale, cedar)
  box(rearWall, garagePassage.studioX, 0.004, 3.72, garagePassage.width - 0.04, 0.04, 0.50, '#987057')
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
  framed(-0.57, 1.81, 2.56, 2.56 * worldMapSize.height / worldMapSize.width, mapSurface,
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

  const shoeBench = new THREE.Group()
  shoeBench.position.set(-2.87, 0, 0)
  room.add(shoeBench)
  rounded(2.40, 0.424, 3.20, 1.12, 0.085, 0.49, 0.022, '#936b4e', shoeBench)
  rounded(2.40, 0.48, 3.20, 1.03, 0.056, 0.405, 0.025, '#887c64', shoeBench)
  rounded(2.40, 0.126, 3.20, 1.01, 0.037, 0.44, 0.01, '#846044', shoeBench)
  for (const x of [1.89, 2.91]) for (const z of [3.01, 3.38]) {
    rounded(x, 0.215, z, 0.058, 0.39, 0.059, 0.009, '#5e4d3e', shoeBench)
  }
  rounded(2.68, 0.252, 3.22, 0.37, 0.208, 0.32, 0.022, '#aa916d', shoeBench)
  for (const y of [0.20, 0.24, 0.28, 0.32]) box(shoeBench, 2.68, y, 3.055, 0.33, 0.012, 0.012, '#887454')
  rounded(2.02, 0.185, 3.17, 0.115, 0.085, 0.23, 0.025, '#414a49', shoeBench).rotation.y = -0.16
  rounded(2.16, 0.185, 3.18, 0.115, 0.085, 0.23, 0.025, '#414a49', shoeBench).rotation.y = -0.04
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

  addStudioFloorPlant(room)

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
  const roomPins = { cv: paperPin, monitor: monitorPin, door: doorPin, garage: new THREE.Vector3(garagePassage.studioX, 1.35, 3.49), goals: goalsPin, collage: collagePin }
  const collage = { center: collagePin, corners: collageCorners, light: collageLight }
  return { room, ambient, key, windowLight, screenGlow, outside, enclosure, entryWall, rearWall, skyPaint, roomPins, collage, speakerDrivers, lampLight, readingLight, monitorCorners, monitorDisplay, refreshDesktopScreen: refreshDesk, loadRoomPhotos }
}

export const garageTable = { y: 1.02, z: 0.46, width: 4.65, depth: 2.44, heading: Math.PI }
export const garageSkiRack = { x: -1.42, z: -3.92, width: 1.72 }

const projectPapers = [
  { key: 'app', x: -1.65, z: -0.02, angle: -0.05, color: '#427a6b' },
  { key: 'ai', x: -0.55, z: -0.02, angle: 0.03, color: '#4f6589' },
  { key: 'shopify', x: 0.55, z: -0.02, angle: -0.035, color: '#5e7550' },
  { key: 'biglenz', x: 1.65, z: -0.02, angle: 0.06, color: '#9a5d49' },
  { key: 'mountain', x: -1.65, z: 0.98, angle: 0.045, color: '#476f8c' },
  { key: 'monitoring', x: -0.55, z: 0.98, angle: -0.045, color: '#7b6648' },
  { key: 'portal', x: 0.55, z: 0.98, angle: 0.036, color: '#7c5978' },
] as const satisfies readonly { key: WorkshopProjectKey; x: number; z: number; angle: number; color: string }[]

function addGarageSkis(wall: THREE.Group) {
  const { box, paint, bar } = parts()
  const rack = new THREE.Group()
  rack.position.set(garageSkiRack.x, 0, garageSkiRack.z)
  wall.add(rack)

  const timber = '#a27a55'
  const rubber = '#313b3d'
  box(rack, 0, 1.33, -0.079, garageSkiRack.width, 0.145, 0.078, timber)
  box(rack, 0, 0.065, 0.057, garageSkiRack.width, 0.09, 0.33, timber)
  box(rack, 0, 0.113, 0.057, 1.62, 0.014, 0.24, rubber)
  box(rack, 0, 0.132, 0.205, garageSkiRack.width, 0.052, 0.026, timber)
  for (const x of [-0.75, 0.75]) box(rack, x, 1.33, -0.033, 0.029, 0.029, 0.013, '#4d4942')

  const length = 1.82
  const silhouette = new THREE.Shape()
  silhouette.moveTo(-0.047, 0)
  silhouette.lineTo(0.047, 0)
  silhouette.quadraticCurveTo(0.064, 0, 0.062, 0.10)
  silhouette.bezierCurveTo(0.055, 0.46, 0.039, 0.64, 0.047, 0.89)
  silhouette.bezierCurveTo(0.051, 1.17, 0.073, 1.45, 0.067, 1.62)
  silhouette.quadraticCurveTo(0.061, length, 0, length)
  silhouette.quadraticCurveTo(-0.061, length, -0.067, 1.62)
  silhouette.bezierCurveTo(-0.073, 1.45, -0.051, 1.17, -0.047, 0.89)
  silhouette.bezierCurveTo(-0.039, 0.64, -0.055, 0.46, -0.062, 0.10)
  silhouette.quadraticCurveTo(-0.064, 0, -0.047, 0)
  const skiBody = new THREE.ExtrudeGeometry(silhouette, { depth: 0.019, bevelEnabled: false, curveSegments: 7 })
  const vertices = skiBody.getAttribute('position')
  const uv = skiBody.getAttribute('uv')
  for (let vertex = 0; vertex < vertices.count; vertex++) {
    const x = vertices.getX(vertex), y = vertices.getY(vertex)
    const tip = Math.max(0, y - 1.51) / (length - 1.51)
    vertices.setZ(vertex, vertices.getZ(vertex) + 0.064 * tip * tip)
    uv.setXY(vertex, (x + 0.074) / 0.148, y / length)
  }
  skiBody.computeVertexNormals()

  const pairs = [
    { center: -0.46, base: '#b9253c', accent: '#ff9879', label: 'ATOMIC' },
    { center: 0.17, base: '#315b79', accent: '#b7d9de', label: 'RACE' },
  ]
  for (const { center, base, accent, label } of pairs) {
    const top = paintedPanel(128, 1040, ctx => {
      ctx.fillStyle = base
      ctx.fillRect(0, 0, 128, 1040)
      ctx.fillStyle = '#242f38'
      ctx.fillRect(28, 144, 72, 520)
      ctx.fillStyle = accent
      ctx.fillRect(14, 0, 7, 1040)
      for (const y of [65, 87, 109, 805, 827]) {
        ctx.beginPath()
        ctx.moveTo(20, y)
        ctx.lineTo(106, y - 29)
        ctx.lineTo(106, y - 20)
        ctx.lineTo(20, y + 9)
        ctx.fill()
      }
      ctx.translate(64, 391)
      ctx.rotate(-Math.PI / 2)
      ctx.font = '800 59px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label, 0, 0)
    })
    for (const side of [-1, 1]) {
      const ski = new THREE.Group()
      ski.position.set(center + side * 0.101, 0.121, 0.03)
      ski.add(new THREE.Mesh(skiBody, [top, paint('#909d9c')]))
      rack.add(ski)

      box(ski, 0, 0.82, 0.024, 0.075, 0.36, 0.018, rubber)
      box(ski, 0, 0.72, 0.051, 0.079, 0.11, 0.043, '#46535a')
      box(ski, 0, 0.97, 0.052, 0.079, 0.094, 0.048, '#424e54')
      box(ski, 0, 0.981, 0.081, 0.062, 0.033, 0.011, accent)
      for (const edge of [-1, 1]) box(ski, edge * 0.043, 0.76, 0.039, 0.014, 0.05, 0.026, '#a7b3b0')
      for (const edge of [-1, 1]) box(rack, ski.position.x + edge * 0.075, 1.33, 0.002, 0.022, 0.066, 0.116, rubber)
    }
  }

  for (const x of [0.61, 0.73]) {
    bar(rack, [x, 0.14, 0.06], [x, 1.31, 0.015], 0.011, '#82979b')
    bar(rack, [x, 1.23, 0.018], [x, 1.39, 0.01], 0.022, rubber)
    box(rack, x, 0.23, 0.057, 0.071, 0.014, 0.064, rubber)
  }
}

function addGarageBoots(room: THREE.Group, benchTop: number) {
  const { box, paint } = parts()
  const tread = paint('#262e31')
  const shell = paint('#ae4837')
  const cuff = paint('#56676b')
  const lining = paint('#343c40')
  const hardware = '#ced1c8'

  const soleProfile = new THREE.Shape()
  soleProfile.moveTo(-0.049, -0.164)
  soleProfile.quadraticCurveTo(-0.065, -0.139, -0.060, -0.070)
  soleProfile.bezierCurveTo(-0.048, 0.003, -0.074, 0.074, -0.064, 0.128)
  soleProfile.quadraticCurveTo(-0.059, 0.174, -0.034, 0.178)
  soleProfile.lineTo(0.034, 0.178)
  soleProfile.quadraticCurveTo(0.059, 0.174, 0.064, 0.128)
  soleProfile.bezierCurveTo(0.074, 0.074, 0.048, 0.003, 0.060, -0.070)
  soleProfile.quadraticCurveTo(0.065, -0.139, 0.049, -0.164)
  soleProfile.closePath()
  const soleGeometry = new THREE.ExtrudeGeometry(soleProfile, { depth: 0.026, bevelEnabled: false, curveSegments: 8 })
  soleGeometry.rotateX(Math.PI / 2)
  soleGeometry.translate(0, 0.029, 0)

  // Narrow the shell at the ankle and flatten it over the toe.
  const sections = [
    [-0.154, 0.043, 0.090], [-0.135, 0.055, 0.136], [-0.085, 0.061, 0.164],
    [-0.014, 0.053, 0.156], [0.048, 0.055, 0.109], [0.103, 0.062, 0.086],
    [0.147, 0.051, 0.072], [0.167, 0.030, 0.058],
  ]
  const points: number[] = [], indices: number[] = []
  const ringSize = 14
  for (const [ring, [z, halfWidth, height]] of sections.entries()) {
    for (let side = 0; side < ringSize; side++) {
      const angle = side / ringSize * Math.PI * 2
      const y = 0.023 + (height - 0.023) * ((Math.sin(angle) + 1) / 2)
      points.push(Math.cos(angle) * halfWidth, y, z)
      if (ring > 0) {
        const previous = (ring - 1) * ringSize
        const nextSide = (side + 1) % ringSize
        indices.push(previous + side, previous + nextSide, previous + ringSize + side,
          previous + nextSide, previous + ringSize + nextSide, previous + ringSize + side)
      }
    }
  }
  const lastRing = (sections.length - 1) * ringSize
  for (let index = 1; index < ringSize - 1; index++) {
    indices.push(0, index + 1, index, lastRing, lastRing + index, lastRing + index + 1)
  }
  const shellGeometry = new THREE.BufferGeometry()
  shellGeometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  shellGeometry.setIndex(indices)
  shellGeometry.computeVertexNormals()

  // The cuff is a ring with a lined opening. Its top leans toward the toe.
  const cuffGeometry = new THREE.LatheGeometry([
    [0.82, 0.11], [0.95, 0.16], [1.01, 0.235], [1.07, 0.32],
    [0.99, 0.334], [0.83, 0.331], [0.81, 0.306], [0.77, 0.154], [0.82, 0.11],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 26)
  const cuffVertices = cuffGeometry.getAttribute('position')
  for (let vertex = 0; vertex < cuffVertices.count; vertex++) {
    const y = cuffVertices.getY(vertex)
    cuffVertices.setX(vertex, cuffVertices.getX(vertex) * 0.061)
    cuffVertices.setZ(vertex, cuffVertices.getZ(vertex) * 0.074 - 0.080 + (y - 0.11) * 0.205)
  }
  cuffGeometry.computeVertexNormals()
  const rimGeometry = new THREE.TorusGeometry(1, 0.095, 8, 24)

  for (const [outer, z, angle] of [[-1, 0.46, 1.37], [1, 0.70, 1.54]]) {
    const boot = new THREE.Group()
    boot.position.set(-3.33, benchTop, z)
    boot.rotation.y = angle
    boot.add(new THREE.Mesh(soleGeometry, tread), new THREE.Mesh(shellGeometry, shell), new THREE.Mesh(cuffGeometry, cuff))
    room.add(boot)
    const rim = new THREE.Mesh(rimGeometry, lining)
    rim.position.set(0, 0.33, -0.035)
    rim.rotation.x = -Math.PI / 2
    rim.scale.set(0.055, 0.067, 0.060)
    boot.add(rim)
    box(boot, 0, 0.317, 0.034, 0.116, 0.031, 0.024, '#242c30').rotation.x = -0.2
    box(boot, 0, 0.344, -0.097, 0.029, 0.032, 0.012, '#e39973')
    for (const treadZ of [-0.125, -0.101, 0.094, 0.120, 0.146]) {
      box(boot, 0, 0.005, treadZ, 0.091, 0.010, 0.010, '#1f2629')
    }
    for (const [y, buckleZ, angle] of [[0.071, 0.108, 0.18], [0.107, 0.049, 0.36], [0.208, -0.003, 0.85], [0.268, 0.008, 1.02]]) {
      box(boot, outer * 0.039, y, buckleZ, 0.061, 0.020, 0.044, '#333d40').rotation.x = angle
      box(boot, outer * 0.055, y + 0.01, buckleZ, 0.030, 0.018, 0.052, hardware).rotation.x = angle
      box(boot, outer * 0.069, y + 0.012, buckleZ + 0.004, 0.012, 0.017, 0.029, '#a3aba6').rotation.x = angle
    }
    box(boot, 0, 0.069, 0.13, 0.132, 0.013, 0.019, '#c96c51')
  }
}

export function createWorkshop(signal: AbortSignal) {
  const room = new THREE.Group()
  const roof = new THREE.Group()
  const leftWall = new THREE.Group()
  const rightWall = new THREE.Group()
  const houseWall = new THREE.Group()
  const displayWall = new THREE.Group()
  const outside = new THREE.Group()
  const { box, paint, bar } = parts()
  const green = '#49655c'
  const wood = '#ad7e55'
  const dark = '#344248'
  const plaster = '#c9baa1'
  const glow = new THREE.MeshBasicMaterial({ color: '#ffedca' })
  room.add(roof, leftWall, rightWall, houseWall, displayWall, outside)

  box(room, 0, -0.2, 0, 8.53, 0.32, 8.53, '#42484a')
  box(room, 0, -0.036, 0, 8.37, 0.11, 8.36, '#a6a199')
  for (const z of [-2.67, 2.67]) box(room, 0, 0.021, z, 8.18, 0.004, 0.025, '#777874')
  for (const x of [-2.72, 2.72]) box(room, x, 0.021, 0, 0.025, 0.004, 8.18, '#777874')
  box(room, 0, 0.026, garageTable.z, 5.18, 0.014, 2.97, '#5e6f67')
  box(room, 0, 0.034, garageTable.z, 4.97, 0.007, 2.77, '#505b55')
  for (const edge of [-1, 1]) box(room, 0, 0.039, garageTable.z + edge * 1.26, 4.80, 0.003, 0.025, '#6d8275')

  // The door to the house is beside the facade; the garage door also faces the road.
  const ceiling = (z: number) => 2.81 - z * 0.036
  wallWithGarageDoor(houseWall, garagePassage.garageX, garagePassage.garageWall, 8.42, ceiling(-4.13), 0.18, plaster, wood)
  const wallProfile = new THREE.Shape()
  wallProfile.moveTo(-4.21, 0)
  wallProfile.lineTo(4.21, 0)
  wallProfile.lineTo(4.21, ceiling(4.21))
  wallProfile.lineTo(-4.21, ceiling(-4.21))
  wallProfile.closePath()
  const wallGeometry = new THREE.ExtrudeGeometry(wallProfile, { depth: 0.18, bevelEnabled: false })
  wallGeometry.rotateY(-Math.PI / 2)
  for (const [wall, x] of [[leftWall, -4.13], [rightWall, 4.13]] as const) {
    const side = new THREE.Mesh(wallGeometry, paint(plaster))
    side.position.x = x + 0.09
    wall.add(side)
  }
  box(leftWall, -4.015, 0.073, 0, 0.08, 0.135, 8.16, green)
  const hingeX = garagePassage.garageX + garagePassage.width / 2 - 0.01
  box(houseWall, hingeX, 1.03, -3.54, 0.073, 1.98, 0.96, green)
  for (const y of [0.54, 1.42]) box(houseWall, hingeX - 0.046, y, -3.54, 0.022, 0.64, 0.73, '#647b6c')
  box(houseWall, hingeX - 0.085, 0.99, -3.18, 0.074, 0.044, 0.143, '#d6b68b')
  box(room, garagePassage.garageX, 0.027, -3.48, 1.06, 0.016, 0.63, '#65625b')
  for (const z of [-3.72, -3.25]) box(room, garagePassage.garageX, 0.037, z, 0.97, 0.004, 0.022, '#857b68')

  const port = new THREE.Group()
  port.position.set(4.015, 0, 0)
  port.rotation.y = -Math.PI / 2
  rightWall.add(port)
  box(port, 0, 1.07, 0, 4.96, 2.14, 0.10, '#9a7859')
  for (let row = 1; row < 7; row++) box(port, 0, row * 0.304, 0.059, 4.90, 0.028, 0.022, '#685743')
  for (const x of [-2.52, 2.52]) box(port, x, 1.09, 0.076, 0.10, 2.19, 0.14, dark)
  box(port, 0, 2.19, 0.10, 5.12, 0.12, 0.16, dark)
  box(port, 0, 0.89, 0.091, 0.26, 0.07, 0.059, dark)

  // The side window looks away from the house, like the opening in the exterior model.
  const windowX = -2.55, windowWidth = 2.16
  const sill = 1.19, lintel = 2.21, displayHeight = ceiling(4.13)
  for (const [start, end] of [[-4.21, windowX - windowWidth / 2], [windowX + windowWidth / 2, 4.21]]) {
    box(displayWall, (start + end) / 2, displayHeight / 2, 4.13, end - start, displayHeight, 0.18, plaster)
  }
  box(displayWall, windowX, sill / 2, 4.13, windowWidth, sill, 0.18, plaster)
  box(displayWall, windowX, (lintel + displayHeight) / 2, 4.13, windowWidth, displayHeight - lintel, 0.18, plaster)
  for (const x of [windowX - windowWidth / 2, windowX, windowX + windowWidth / 2]) {
    box(displayWall, x, (sill + lintel) / 2, 4.07, 0.074, lintel - sill + 0.05, 0.20, green)
  }
  for (const y of [sill, lintel]) box(displayWall, windowX, y, 4.07, windowWidth + 0.06, 0.075, 0.20, green)
  box(displayWall, windowX, sill - 0.035, 3.995, windowWidth + 0.20, 0.058, 0.31, wood)
  const glazing = new THREE.MeshBasicMaterial({ color: '#b7dced', transparent: true, opacity: 0.06, depthWrite: false })
  box(displayWall, windowX, (sill + lintel) / 2, 4.09, windowWidth, lintel - sill, 0.012, glazing)
  const sky = new THREE.MeshBasicMaterial({ color: '#b8cbd7' })
  box(outside, -2.55, 3, 12, 24, 11, 0.08, sky)
  box(outside, -2.55, -0.22, 7.7, 19, 0.25, 8, '#ccd9d7')
  const fir = new THREE.ConeGeometry(1, 1, 6)
  for (const [x, z, height] of [[-4.15, 5.5, 2.9], [-2.05, 7.0, 4], [-6.15, 8.9, 4.4], [1.2, 7, 3.7], [-0.46, 8.3, 3.3]]) {
    box(outside, x, 0.44, z, 0.13, 0.94, 0.13, '#74614f')
    for (let layer = 0; layer < 3; layer++) {
      const branch = new THREE.Mesh(fir, paint(['#516e6a', '#597771', '#a8bdbe'][layer]))
      branch.position.set(x, height * (0.36 + layer * 0.22), z)
      branch.scale.set(0.9 - layer * 0.15, height * 0.47, 0.82 - layer * 0.13)
      outside.add(branch)
    }
  }

  box(roof, 0, ceiling(0) + 0.052, 0, 8.4, 0.13, 8.42, '#aaa08a').rotation.x = 0.036
  for (const z of [-2.73, 0.46, 2.75]) box(roof, 0, ceiling(z) - 0.064, z, 8.17, 0.17, 0.17, '#796a54')

  const { y, z, width, depth, heading } = garageTable
  const table = new THREE.Group()
  table.position.z = z
  table.rotation.y = heading
  room.add(table)
  const tabletop = new THREE.Mesh(new RoundedBoxGeometry(width, 0.158, depth, 3, 0.036), paint('#a87954'))
  tabletop.position.y = y - 0.079
  table.add(tabletop)
  const woodGrain = paintedPanel(640, 320, ctx => {
    ctx.fillStyle = '#b88b63'
    ctx.fillRect(0, 0, 640, 320)
    for (let plank = 0; plank < 5; plank++) {
      ctx.fillStyle = ['#b58961', '#b98b62', '#ba8f67', '#b1855e', '#bb8d63'][plank]
      ctx.fillRect(0, plank * 64, 640, 64)
      ctx.fillStyle = '#76543b60'
      ctx.fillRect(0, plank * 64, 640, 1)
    }
    for (let line = 0; line < 56; line++) {
      const y = 5 + line * 5.6
      ctx.strokeStyle = line % 3 === 0 ? '#e2ba8840' : '#714b3025'
      ctx.lineWidth = line % 7 === 0 ? 1.4 : 0.7
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(180, y + Math.sin(line) * 7, 450, y - Math.cos(line) * 9, 640, y + 1)
      ctx.stroke()
    }
  })
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.072, depth - 0.072),
    new THREE.MeshStandardMaterial({ map: woodGrain.map, roughness: 0.76, color: '#f0dbc2' }))
  woodGrain.dispose()
  surface.rotation.x = -Math.PI / 2
  surface.position.y = y + 0.002
  table.add(surface)
  for (const edge of [-1, 1]) box(table, 0, y - 0.202, edge * 0.98, 4.12, 0.12, 0.075, '#805d43')
  for (const x of [-1.88, 1.88]) {
    for (const legZ of [-0.85, 0.85]) {
      box(table, x, 0.45, legZ, 0.14, 0.87, 0.16, dark)
      box(table, x, 0.065, legZ, 0.17, 0.065, 0.185, '#2e3839')
    }
    box(table, x, 0.30, 0, 0.12, 0.13, 1.78, dark)
  }
  box(table, 0, 0.30, 0, 3.82, 0.11, 0.14, dark)
  for (const x of [-1.34, 1.34]) {
    box(roof, x, 2.69, 0.43, 0.03, 0.20, 0.03, dark)
    box(roof, x, 2.58, 0.43, 0.85, 0.13, 0.32, dark)
    box(roof, x, 2.504, 0.43, 0.71, 0.019, 0.24, glow)
  }

  const papers: Partial<Record<WorkshopProjectKey, THREE.Vector3[]>> = {}
  const paperWidth = 0.75, paperDepth = 0.77
  let paperLanguage: Language = 'en'
  const sheets = projectPapers.map(({ key, x, z, angle, color }) => {
    const stack = new THREE.Group()
    stack.position.set(x, y + 0.022, z - garageTable.z)
    stack.rotation.y = angle
    table.add(stack)
    box(stack, 0.015, -0.012, 0.018, paperWidth + 0.05, 0.017, paperDepth + 0.05, '#dfd5bb').rotation.y = -0.048
    const draw = (ctx: CanvasRenderingContext2D, language: Language) => {
      ctx.fillStyle = '#fff8e9'
      ctx.fillRect(0, 0, 400, 420)
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 400, 20)
      ctx.fillStyle = '#303d3b'
      ctx.font = '700 35px system-ui, sans-serif'
      const title = getWorkshopText(language).projectLabels[key]
      const words = title.split(' ')
      if (title.length < 20 || words.length === 1) ctx.fillText(title, 30, 94, 341)
      else {
        const secondLine = words.pop()!
        ctx.fillText(words.join(' '), 30, 78, 340)
        ctx.fillText(secondLine, 30, 117, 340)
      }
      ctx.fillStyle = color
      ctx.globalAlpha = 0.12
      ctx.fillRect(30, 138, 340, 128)
      ctx.globalAlpha = 1
      ctx.lineWidth = 4
      ctx.strokeStyle = color
      ctx.strokeRect(54, 158, 292, 88)
      for (let block = 0; block < 3; block++) {
        ctx.fillStyle = color
        ctx.globalAlpha = 0.32 + block * 0.20
        ctx.fillRect(74 + block * 89, 181, 73, 43)
      }
      ctx.globalAlpha = 1
      for (const [row, length] of [310, 278, 317, 150].entries()) {
        ctx.fillStyle = '#c2b9a7'
        ctx.fillRect(30, 289 + row * 23, length, 4)
      }
    }
    const material = paintedPanel(400, 420, ctx => draw(ctx, paperLanguage))
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(paperWidth, paperDepth), material)
    sheet.rotation.x = -Math.PI / 2
    stack.add(sheet)
    papers[key] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) =>
      stack.localToWorld(new THREE.Vector3(u * paperWidth / 2, 0.002, v * paperDepth / 2)))
    return { material, draw }
  })
  function refreshPapers(language: Language) {
    if (language === paperLanguage) return
    paperLanguage = language
    for (const { material, draw } of sheets) {
      const texture = material.map
      const canvas = texture?.image
      if (texture && canvas instanceof HTMLCanvasElement) {
        const ctx = canvas.getContext('2d')
        if (ctx) draw(ctx, language)
        texture.needsUpdate = true
      }
    }
  }
  box(table, 1.66, y + 0.012, 0.51, 0.68, 0.024, 0.45, '#897052').rotation.y = -0.11
  box(table, 1.66, y + 0.026, 0.51, 0.59, 0.006, 0.39, '#e9dfc6').rotation.y = -0.11
  for (const line of [0.42, 0.47, 0.52]) box(table, 1.65, y + 0.031, line, 0.34, 0.002, 0.012, '#6d7f77').rotation.y = -0.11
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.085, 0.18, 16, 1, true), paint('#617a72'))
  mug.position.set(1.95, y + 0.092, 0.94)
  mug.material.side = THREE.DoubleSide
  table.add(mug)
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.096, 16), paint('#493229'))
  coffee.rotation.x = -Math.PI / 2
  coffee.position.set(1.95, y + 0.132, 0.94)
  table.add(coffee)
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.014, 8, 14), mug.material)
  handle.position.set(2.07, y + 0.097, 0.94)
  table.add(handle)

  // Both boards face the passage from the house, above a shallow cabinet.
  box(displayWall, 0.89, 0.48, 3.64, 4.18, 0.9, 0.76, green)
  box(displayWall, 0.89, 0.945, 3.61, 4.25, 0.11, 0.83, wood)
  for (const x of [-0.49, 0.89, 2.27]) for (const row of [0.29, 0.67]) {
    box(displayWall, x, row, 3.248, 1.30, 0.32, 0.032, '#5d7569')
    box(displayWall, x, row + 0.045, 3.216, 0.26, 0.024, 0.036, '#adab9c')
  }
  const toolBoard = new THREE.Group()
  toolBoard.position.set(0.11, 1.67, 4.00)
  toolBoard.rotation.y = Math.PI
  toolBoard.scale.setScalar(0.90)
  displayWall.add(toolBoard)
  box(toolBoard, 0, 0, 0, 2.54, 1.43, 0.11, '#292f30')
  box(toolBoard, 0, 0, 0.059, 2.44, 1.33, 0.03, '#a27952')
  const perforations = paintedPanel(720, 390, ctx => {
    ctx.fillStyle = '#455651'
    ctx.fillRect(0, 0, 720, 390)
    for (let x = 20; x < 710; x += 21) for (let y = 18; y < 382; y += 21) {
      ctx.fillStyle = '#293936'
      ctx.beginPath()
      ctx.arc(x, y, 3.1, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  box(toolBoard, 0, 0, 0.079, 2.36, 1.25, 0.006, perforations)
  const steel = '#bac5be', redGrip = '#b66d50', goldGrip = '#c9a067'
  function ring(x: number, y: number, radius: number, thickness: number, color: string) {
    const head = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 6, 12), paint(color))
    head.position.set(x, y, 0.143)
    toolBoard.add(head)
  }
  // Hammer, combination spanners, pliers and screwdrivers, arranged by use.
  box(toolBoard, -0.83, -0.012, 0.146, 0.079, 0.69, 0.066, goldGrip).rotation.z = -0.13
  box(toolBoard, -0.79, 0.342, 0.144, 0.34, 0.115, 0.11, steel).rotation.z = 0.04
  box(toolBoard, -0.62, 0.343, 0.144, 0.096, 0.14, 0.12, '#a6b0a9')
  for (const [x, length] of [[-0.44, 0.57], [-0.23, 0.46], [-0.045, 0.36]]) {
    const bottom = 0.30 - length
    bar(toolBoard, [x, 0.27, 0.139], [x, bottom + 0.04, 0.139], 0.023, steel)
    ring(x, bottom, 0.044, 0.011, steel)
    for (const side of [-1, 1]) bar(toolBoard, [x, 0.27, 0.139], [x + side * 0.049, 0.35, 0.139], 0.017, steel)
  }
  for (const side of [-1, 1]) {
    bar(toolBoard, [0.27, 0.055, 0.145], [0.27 + side * 0.105, -0.23, 0.145], 0.038, redGrip)
    bar(toolBoard, [0.27, 0.055, 0.145], [0.27 + side * 0.053, 0.28, 0.145], 0.031, steel)
    bar(toolBoard, [0.27 + side * 0.053, 0.28, 0.145], [0.27 + side * 0.018, 0.34, 0.145], 0.023, steel)
  }
  ring(0.27, 0.055, 0.033, 0.009, dark)
  box(toolBoard, 0.81, -0.34, 0.15, 0.56, 0.073, 0.18, '#2e3b38')
  for (const [x, handle, length] of [[0.62, redGrip, 0.39], [0.81, '#657d74', 0.32], [1, goldGrip, 0.25]] as const) {
    bar(toolBoard, [x, -0.20, 0.172], [x, -0.20 + length, 0.172], 0.017, steel)
    bar(toolBoard, [x, -0.316, 0.172], [x, -0.135, 0.172], 0.045, handle)
  }
  box(toolBoard, 0.84, 0.34, 0.162, 0.23, 0.16, 0.15, '#cba861')
  box(toolBoard, 0.84, 0.34, 0.241, 0.13, 0.073, 0.012, dark)
  const ideasBoard = new THREE.Group()
  ideasBoard.position.set(2.57, 1.67, 4.00)
  ideasBoard.rotation.y = Math.PI
  displayWall.add(ideasBoard)
  box(ideasBoard, 0, 0, 0, 1.56, 1.04, 0.083, wood)
  box(ideasBoard, 0, 0, 0.051, 1.45, 0.93, 0.02, '#835d43')
  for (const [index, [x, y, angle]] of [[-0.42, 0.17, -0.09], [0, 0.11, 0.04], [0.41, 0.18, -0.06], [0.23, -0.18, 0.06]].entries()) {
    box(ideasBoard, x, y, 0.074, 0.32, 0.27, 0.014, ['#e7d4a0', '#dfc6ab', '#c2d5cb', '#e7d4a0'][index]).rotation.z = angle
    for (let line = 0; line < 3; line++) box(ideasBoard, x, y + 0.04 - line * 0.046, 0.086, 0.21, 0.01, 0.004, '#907d69').rotation.z = angle
  }
  const pins: Partial<Record<WorkshopPin, THREE.Vector3>> = {
    toolbox: toolBoard.localToWorld(new THREE.Vector3(0, 0, 0.19)),
    ideas: ideasBoard.localToWorld(new THREE.Vector3(0, 0, 0.14)),
    contact: table.localToWorld(new THREE.Vector3(1.63, 1.10, 0.48)),
  }
  box(displayWall, 0.87, 2.47, 3.85, 2.02, 0.069, 0.16, dark)
  box(displayWall, 0.87, 2.43, 3.85, 1.80, 0.018, 0.12, glow)

  addGarageSkis(houseWall)
  box(houseWall, 0.48, 1.23, -3.87, 1.32, 0.07, 0.34, wood)
  for (const x of [-0.06, 1.02]) box(houseWall, x, 1.125, -3.96, 0.048, 0.17, 0.15, dark)
  for (const [x, color] of [[0.10, '#a15643'], [0.27, '#627d75'], [0.44, '#b69561']] as const) {
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.062, 0.075, 14), paint(color))
    wax.position.set(x, 1.302, -3.84)
    houseWall.add(wax)
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.067, 0.067, 0.018, 14), paint('#d4c2a7'))
    lid.position.set(x, 1.348, -3.84)
    houseWall.add(lid)
  }
  box(houseWall, 0.79, 1.33, -3.85, 0.30, 0.13, 0.22, '#536864')
  box(houseWall, 0.79, 1.402, -3.85, 0.31, 0.025, 0.23, dark)
  box(room, -3.33, 0.28, 0.75, 1.02, 0.5, 1.94, '#596e65')
  box(room, -3.33, 0.56, 0.75, 1.09, 0.09, 2.03, wood)
  addGarageBoots(room, 0.605)

  const fieldStudy = new THREE.Group()
  fieldStudy.position.set(-3.997, 1.68, 0)
  fieldStudy.rotation.y = Math.PI / 2
  leftWall.add(fieldStudy)
  const whiteboardFrame = new THREE.Mesh(new RoundedBoxGeometry(2.52, 1.57, 0.075, 3, 0.035), paint('#71807d'))
  fieldStudy.add(whiteboardFrame)
  box(fieldStudy, 0, 0, 0.041, 2.43, 1.48, 0.015, '#d5d9d4')
  box(fieldStudy, 0, 0, 0.051, 2.34, 1.39, 0.008, '#fbfcfa')
  const whiteboardMaterial = paintedPanel(840, 500, paintWorkshopWhiteboard)
  const whiteboardSurface = new THREE.Mesh(new THREE.PlaneGeometry(2.33, 1.387), whiteboardMaterial)
  whiteboardSurface.position.set(0, 0, 0.057)
  fieldStudy.add(whiteboardSurface)
  const tray = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.075, 0.18, 3, 0.022), paint('#9ba6a1'))
  tray.position.set(0, -0.83, 0.095)
  fieldStudy.add(tray)
  for (const [x, color] of [[-0.18, '#315f7d'], [0.18, '#b75e56']] as const) {
    const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 12), paint(color))
    marker.rotation.z = Math.PI / 2
    marker.position.set(x, -0.775, 0.17)
    fieldStudy.add(marker)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.055, 12), paint('#eceeea'))
    cap.rotation.z = Math.PI / 2
    cap.position.set(x + (x < 0 ? -0.16 : 0.16), -0.775, 0.17)
    fieldStudy.add(cap)
  }
  const eraser = new THREE.Mesh(new RoundedBoxGeometry(0.20, 0.065, 0.10, 3, 0.018), paint('#d7d2c4'))
  eraser.position.set(0.59, -0.775, 0.16)
  fieldStudy.add(eraser)
  signal.addEventListener('abort', () => whiteboardMaterial.map?.dispose(), { once: true })

  const ambient = new THREE.HemisphereLight('#fff0d6', '#918470', 1.48)
  const key = new THREE.PointLight('#ffe3b4', 15, 9, 2)
  key.position.set(-1.34, 2.44, 0.43)
  const warmLamp = new THREE.PointLight('#ffe7c0', 15, 9, 2)
  warmLamp.position.set(0.87, 2.35, 3.19)
  const windowLight = new THREE.PointLight('#cae5ff', 14, 8, 2)
  windowLight.position.set(-2.55, 1.84, 3.87)
  room.add(ambient, key, warmLamp, windowLight)
  return { room, roof, leftWall, rightWall, houseWall, displayWall, outside, sky, ambient, key, warmLamp, windowLight, pins, papers, refreshPapers,
    doorPin: new THREE.Vector3(garagePassage.garageX, 1.35, -3.96) }
}
