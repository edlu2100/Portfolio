import * as THREE from 'three'
import type { Language } from '../context/LanguageContext'
import type { Theme } from '../context/ThemeContext'
import { cabinHang, cabinScale, cableSpeed } from './lift'
import { createCabinInterior, createStudio, createWorkshop, garageOffset, garagePassage, garageSkiRack, garageTable, monitorPanel, studioFloorPlant } from './interiors'
import type { WorkshopPin } from './workshopContent'
import { createSkis, traceRun } from './ski'
import { createMountain } from './model'
import { islandDistance } from './terrain'
import { bikeLane, createTraffic } from './traffic'
import { avalanchePosts, bikeStart, boarding, finishCabin, fullTurn, futurePoint, roadHeight, roadPoint, seededRandom, slopePoint, roadWidth, distanceToRoad, type Landmark } from './routes'

export type Mode = 'map' | 'explore' | 'lift' | 'approach' | 'studio' | 'workshop' | 'slalom' | 'return'
export type WorkshopView = 'room' | 'overview' | 'projects'
export type Controls = {
  mode: Mode
  theme: Theme
  language: Language
  paused: boolean
  target: number
  steer: number
  lookX: number
  lookY: number
  roomForward: number
  roomStrafe: number
  musicPlaying: boolean
  studioPlan: boolean
  studioWalkMode: boolean
  studioDesk: boolean
  studioWide: boolean
  studioCollage: boolean
  studioGoals: boolean
  workshopView: WorkshopView
  workshopWalkMode: boolean
  mouseLocked: boolean
  gate: number | null
}

export type RoomPin = keyof ReturnType<typeof createStudio>['roomPins']

type SceneOptions = {
  host: HTMLDivElement
  pins: Record<Landmark, HTMLButtonElement | null>
  deskPins: Record<RoomPin, HTMLButtonElement | null>
  workshopPins: Record<WorkshopPin, HTMLButtonElement | null>
  projectTableButton: () => HTMLButtonElement | null
  garageDoor: () => HTMLButtonElement | null
  collageTargets: (HTMLDivElement | null)[]
  finishPin: () => HTMLButtonElement | null
  monitor: () => HTMLDivElement | null
  gateMarker: HTMLDivElement
  closure: boolean
  gateCount: number
  educationCount: number
  controls: () => Controls
  onAim: (target: HTMLButtonElement | null) => void
  onSettled: (target: number) => void
  onBoardingDone: () => void
  onEducationStage: (stage: number) => void
  onLiftDone: () => void
  onApproachDone: () => void
  onReturnDone: () => void
  onGaragePassage: (destination: 'studio' | 'workshop') => void
  onUnavailable: () => void
}

const initialAngle = 0.44
const initialTilt = 0.56

function createFlurries() {
  const random = seededRandom(478)
  const coordinates = Array.from({ length: 170 }, () => [(random() - 0.5) * 112, random() * 54 - 11, (random() - 0.5) * 104]).flat()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(coordinates, 3))
  const material = new THREE.PointsMaterial({ color: '#edf7ff', size: 0.16, transparent: true, opacity: 0.58, depthWrite: false })
  return new THREE.Points(geometry, material)
}

function createHorizon() {
  const group = new THREE.Group()
  const random = seededRandom(178)
  const materials: THREE.MeshBasicMaterial[] = []
  const sections = 119
  for (const [layer, radius] of [181, 149, 115].entries()) {
    const vertices: number[] = []
    const indices: number[] = []
    const colors: number[] = []
    const ridgeTint = new THREE.Color()
    for (let index = 0; index <= sections; index++) {
      const angle = index * fullTurn / sections
      const r = radius + Math.cos(angle * 7) * 7
      const notch = index % sections % 3 === 1 ? 10 : 0
      const height = -12 + notch + Math.sin(angle * 9 + layer * 1.8) * 8 + random() * 6 - layer * 9
      const x = Math.sin(angle) * r
      const z = Math.cos(angle) * r
      vertices.push(x, height, z, x, -84, z)
      ridgeTint.setScalar(0.82 + random() * 0.17)
      colors.push(ridgeTint.r, ridgeTint.g, ridgeTint.b, 0.53, 0.61, 0.7)
      if (index) {
        const corner = index * 2
        indices.push(corner - 2, corner, corner - 1, corner - 1, corner, corner + 1)
      }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.82, depthWrite: false, side: THREE.DoubleSide })
    const range = new THREE.Mesh(geo, material)
    range.renderOrder = layer - 4
    group.add(range)
    materials.push(material)
  }
  return { group, materials }
}

function createClouds() {
  const clouds = new THREE.Group()
  const random = seededRandom(289)
  const geo = new THREE.IcosahedronGeometry(1, 1)
  const material = new THREE.MeshBasicMaterial({ color: '#f5f4e7', transparent: true, opacity: 0.45, depthWrite: false })
  for (let index = 0; index < 19; index++) {
    const angle = (index / 19) * fullTurn
    const r = 113 + random() * 69
    const cluster = new THREE.Group()
    cluster.position.set(Math.sin(angle) * r, 13 + random() * 35, Math.cos(angle) * r)
    cluster.rotation.y = -angle
    clouds.add(cluster)
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(geo, material)
      puff.position.set(i * 5.7 - 8, random() * 1.8, (random() - 0.5) * 5)
      puff.scale.set(8.5 + random() * 7, 0.67 + random() * 1.65, 3.8 + random() * 4.4)
      cluster.add(puff)
    }
  }
  return { clouds, material }
}

export function mountMountain({ host, pins, deskPins, workshopPins, projectTableButton, garageDoor, collageTargets, finishPin, monitor, gateMarker, closure, gateCount, educationCount, controls, onAim, onSettled, onBoardingDone, onEducationStage, onLiftDone, onApproachDone, onReturnDone, onGaragePassage, onUnavailable }: SceneOptions, terrainAsset?: THREE.Mesh) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'default' })
  renderer.setClearColor(0x000000, 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.domElement.setAttribute('aria-hidden', 'true')

  const scene = new THREE.Scene()
  const fog = new THREE.FogExp2('#c2d5df', 0)
  scene.fog = fog
  const camera = new THREE.PerspectiveCamera(37, 1, 0.075, 320)
  scene.add(camera)
  const hemi = new THREE.HemisphereLight('#cfdeff', '#7b769a', 1.13)
  const sun = new THREE.DirectionalLight('#fff0df', 2.35)
  const rim = new THREE.DirectionalLight('#a4c7ff', 1.46)
  sun.position.set(-32, 45, 37)
  rim.position.set(20, 17, -34)
  scene.add(hemi, sun, rim)

  const assets = new AbortController()
  const { world, cabins, surface, cable, wheels, fixtures, lamps, gates, cyclist, wildlife, pedalBicycle, updateWildlife, terrain, studioEntrance, workshopEntrance, entrancePin, riderPaths, walkObstacles } = createMountain(closure, gateCount, assets.signal, terrainAsset)
  const flurries = createFlurries()
  const horizon = createHorizon()
  const { clouds, material: cloudMaterial } = createClouds()
  const { group: skis, update: updateSkis } = createSkis()
  const runs = {
    approach: traceRun(riderPaths.approach),
    slalom: traceRun(riderPaths.slalom),
    return: traceRun(riderPaths.return),
  }
  const { cabin, glowLight, setDoors } = createCabinInterior()
  cabin.scale.setScalar(cabinScale)
  const { room, ambient: roomAmbient, key: roomKey, windowLight, screenGlow, outside, enclosure, entryWall, rearWall, skyPaint, roomPins, collage, speakerDrivers, lampLight, readingLight, monitorCorners, monitorDisplay, refreshDesktopScreen, loadRoomPhotos } = createStudio(assets.signal)
  const roomPinNames = Object.keys(roomPins) as RoomPin[]
  let workshopScene: ReturnType<typeof createWorkshop> | null = null
  const traffic = createTraffic(assets.signal)
  world.add(traffic.group)
  scene.add(world, horizon.group, clouds, flurries, cabin, room, skis)
  host.appendChild(renderer.domElement)

  function ensureWorkshop() {
    if (!workshopScene) {
      workshopScene = createWorkshop(assets.signal)
      scene.add(workshopScene.room)
      applyTheme(controls().theme)
    }
    return workshopScene
  }

  function landmark(x: number, z: number, height: number) {
    return new THREE.Vector3(x, surface(x, z) + height, z)
  }
  const boardingPin = landmark(boarding.x, boarding.z, 1.52)
  const slalom = slopePoint('slalom', 0, gateCount)
  const hoverPosts = avalanchePosts.map(({ x, z }) => landmark(x, z, 0.83))
  const pinPoints: Record<Landmark, THREE.Vector3> = {
    slalom: landmark(slalom.x + 0.2, slalom.z - 0.8, 3.12),
    lift: landmark(finishCabin.x, finishCabin.z + 0.8, 3.1),
    future: landmark(futurePoint.x, futurePoint.z, 3.45),
    studio: studioEntrance,
    workshop: workshopEntrance.clone().add(new THREE.Vector3(0, 0.62, 0)),
    mine: entrancePin.clone().add(new THREE.Vector3(0, -0.91, -0.26)),
  }
  const screen = new THREE.Vector3()
  const turn = new THREE.Vector3()
  const ray = new THREE.Raycaster()
  const point = new THREE.Vector3()
  const ahead = new THREE.Vector3()
  const device = navigator as Navigator & { deviceMemory?: number }
  const lowPower = navigator.hardwareConcurrency <= 4 || (device.deviceMemory ?? 8) <= 4
  const touchDisplay = window.matchMedia('(pointer: coarse)')
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const drift = () => !reducedQuery.matches
  let width = 1
  let height = 1
  let angle = initialAngle
  let tilt = initialTilt
  let targetAngle = angle
  let targetTilt = tilt
  let worldTime = 0
  let bicycleTime = 0
  let travel = 0
  let velocity = 0
  let segmentFrom = 0
  let segmentTarget = 0
  let segmentTime = 0
  let finishTurn = 0
  let riderOffset = 0
  let liftTime = 0
  let liftEducationStage = -1
  let boardingTime = 0
  const boardingDuration = 2.8
  const boardingFrom = new THREE.Vector3()
  const boardingLook = new THREE.Vector3()
  const boardingMid = new THREE.Vector3()
  const boardingInside = new THREE.Vector3()
  const boardingDoor = cable.line(0, false).add(new THREE.Vector3(-0.49, -cabinHang + 0.67, -0.055))
  const cabinEye = new THREE.Vector3(0, 1.18, -0.24)
  let approachTime = 0
  let lookX = 0
  let lookY = 0
  let mapZoom = 1
  let targetMapZoom = 1
  let roomZoom = 1
  let targetRoomZoom = 1
  let roomAngle = -0.15
  let roomTilt = 0.5
  let targetRoomAngle = roomAngle
  let targetRoomTilt = roomTilt
  let workshopAngle = Math.PI + 0.20
  let workshopTilt = 0.81
  let targetWorkshopAngle = workshopAngle
  let targetWorkshopTilt = workshopTilt
  let workshopZoom = 1
  let targetWorkshopZoom = 1
  let studioHeading = -0.34
  let workshopHeading = -0.03
  let studioPitch = -0.07
  let workshopPitch = -0.18
  let passageArrival: { x: number; z: number; yaw: number; pitch: number } | null = null
  const passageBoundary = (garagePassage.studioWall + garageOffset.z + garagePassage.garageWall) / 2
  const tableCenter = new THREE.Vector3(0, garageTable.y, garageTable.z)
  const projectCameraUp = new THREE.Vector3(-Math.sin(garageTable.heading), 0, -Math.cos(garageTable.heading))
  const projectCameraRotation = new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().lookAt(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), projectCameraUp),
  )
  const workshopWalker = new THREE.Vector3(0, 1.68, 3.42)
  let deskBlend = 0
  let collageBlend = 0
  let goalsBlend = 0
  const explorer = new THREE.Vector3(14, 4.7, 27.1)
  const explorerAim = new THREE.Vector3()
  const walker = new THREE.Vector3(1.38, 1.68, 2.80)
  const collageDistance = 2.05
  const collageEye = collage.center.clone().add(new THREE.Vector3(-collageDistance, 0, 0))
  const collageRotation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(collageEye, collage.center, camera.up))
  let projectedCollage: HTMLDivElement | null = null
  const projection = monitorCorners.map(() => new THREE.Vector3())
  let prevTime = 0
  let gateSignal: number | undefined
  let arrived = false
  let lastMode: Mode | undefined
  let lastTheme: Theme | undefined
  let frame = 0
  let frameCount = 0
  let projectedPins = 0
  let aiming = false
  let aimDistance = 32
  let closestAim: HTMLButtonElement | null = null
  let lastAim: HTMLButtonElement | null = null
  let markerIndex: number | null = null
  const markerHost = gateMarker.parentElement
  const occlusions = new Map<Landmark, boolean>()

  const mapAspectScale = () => Math.max(1, 1.17 / camera.aspect)
  const closestMapZoom = () => touchDisplay.matches || width <= 700
    ? Math.max(0.19, 0.30 / mapAspectScale())
    : 0.32

  function resize() {
    width = Math.max(host.clientWidth, 1)
    height = Math.max(host.clientHeight, 1)
    camera.aspect = width / height
    const minMapZoom = closestMapZoom()
    mapZoom = Math.max(mapZoom, minMapZoom)
    targetMapZoom = Math.max(targetMapZoom, minMapZoom)
    projectedCollage = null
    const { mode } = controls()
    const skiing = mode === 'slalom' || mode === 'approach' || mode === 'return'
    const maxResolution = touchDisplay.matches || skiing ? 1.28 : 1.65
    const resolution = lowPower ? 1 : Math.min(window.devicePixelRatio || 1, maxResolution)
    if (renderer.getPixelRatio() !== resolution) renderer.setPixelRatio(resolution)
    renderer.setSize(width, height)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()

  function applyTheme(theme: Theme) {
    const night = theme === 'dark'
    hemi.color.set(night ? '#91afff' : '#e1efff')
    hemi.groundColor.set(night ? '#546589' : '#a9b5b5')
    hemi.intensity = night ? 0.9 : 1.5
    sun.color.set(night ? '#a8c6ff' : '#fff1db')
    sun.intensity = night ? 1.08 : 2.75
    rim.color.set(night ? '#728eee' : '#a4ceff')
    rim.intensity = night ? 0.85 : 1.2
    renderer.toneMappingExposure = night ? 1.05 : 1.13
    for (const fixture of fixtures) fixture.emissiveIntensity = night ? 1.55 : 0
    skyPaint.color.set(night ? '#293e66' : '#b5cfe0')
    glowLight.intensity = night ? 10.5 : 4.5
    roomAmbient.color.set(night ? '#a4b9e6' : '#f5f0e2')
    roomAmbient.intensity = night ? 0.62 : 1.53
    roomKey.intensity = night ? 8 : 13
    windowLight.intensity = night ? 2 : 23
    lampLight.intensity = night ? 21 : 3
    readingLight.intensity = night ? 14 : 4
    screenGlow.intensity = night ? 0.58 : 0.26
    if (workshopScene) {
      workshopScene.sky.color.set(night ? '#516480' : '#b8cbd7')
      workshopScene.ambient.intensity = night ? 0.85 : 1.6
      workshopScene.key.intensity = night ? 16 : 13
      workshopScene.windowLight.intensity = night ? 2 : 15
      workshopScene.warmLamp.intensity = night ? 16 : 13
    }
    for (const lamp of lamps) lamp.visible = night
    const colors = night ? ['#6b80a8', '#536d99', '#3e5b82'] : ['#b2c9d6', '#99b5c8', '#7c9fb7']
    horizon.materials.forEach((material, index) => material.color.set(colors[index]))
    cloudMaterial.color.set(night ? '#869bc3' : '#fff9e6')
    cloudMaterial.opacity = night ? 0.16 : 0.52
    fog.color.set(night ? '#596d93' : '#c8dce6')
  }

  function showMap(dt: number) {
    const spring = drift() ? 1 - Math.exp(-dt * 5.3) : 1
    angle = THREE.MathUtils.lerp(angle, targetAngle, spring)
    tilt = THREE.MathUtils.lerp(tilt, targetTilt, spring)
    mapZoom = THREE.MathUtils.lerp(mapZoom, targetMapZoom, spring)
    const back = 1 - Math.cos(angle)
    const radius = (119.5 + back * 3 + Math.abs(tilt - initialTilt) * 15) * mapAspectScale() * mapZoom
    const ring = radius * Math.cos(tilt)
    const center = 3.25 - back * 0.83
    camera.fov = 37
    camera.far = Math.max(320, radius + 150)
    camera.position.set(Math.sin(angle) * ring, radius * Math.sin(tilt) + center, Math.cos(angle) * ring)
    camera.lookAt(0, center, 0)
  }

  function updateLook(dt: number, state: Controls) {
    lookX = drift() ? THREE.MathUtils.damp(lookX, state.lookX, 7.7, dt) : state.lookX
    lookY = drift() ? THREE.MathUtils.damp(lookY, state.lookY, 7.7, dt) : state.lookY
  }

  function positionCabin(progress: number, sway: number) {
    cable.line(progress, false, cabin.position)
    cabin.position.y -= cabinHang
    cabin.rotation.set(0, cable.yaw, sway)
    cabin.updateMatrixWorld(true)
  }

  function showLift(dt: number, state: Controls) {
    const boardingNow = boardingTime < boardingDuration
    if (!state.paused) {
      if (boardingNow) {
        boardingTime = Math.min(boardingDuration, boardingTime + dt)
        if (boardingTime === boardingDuration) onBoardingDone()
      }
      else liftTime = Math.min(cable.straightLength / cableSpeed, liftTime + dt)
    }
    const progress = liftTime * cableSpeed / cable.straightLength
    if (!boardingNow && educationCount > 0) {
      const educationStage = Math.min(educationCount - 1, Math.floor(progress * educationCount))
      if (educationStage !== liftEducationStage) {
        liftEducationStage = educationStage
        onEducationStage(educationStage)
      }
    }
    positionCabin(progress, !boardingNow && drift() ? Math.sin(liftTime * 1.19) * 0.021 : 0)
    if (boardingNow) {
      const t = boardingTime / boardingDuration
      const ease = (from: number, to: number) => THREE.MathUtils.smoothstep(t, from, to)
      setDoors(ease(0.03, 0.30) * (1 - ease(0.84, 1)))
      boardingMid.set(1.48, 1.37, 0.18)
      cabin.localToWorld(boardingMid)
      boardingInside.set(0.01, 1.36, 0.18)
      cabin.localToWorld(boardingInside)
      camera.fov = THREE.MathUtils.lerp(64, 69, ease(0.44, 1))
      camera.position.copy(boardingFrom).lerp(boardingMid, ease(0.13, 0.40))
        .lerp(boardingInside, ease(0.42, 0.76)).lerp(cabin.localToWorld(point.copy(cabinEye)), ease(0.77, 1))
      const faceForward = ahead.set(-0.37, -0.16, 0.91).multiplyScalar(5).add(cabinEye)
      cabin.localToWorld(faceForward)
      turn.copy(boardingLook).lerp(boardingInside, ease(0.03, 0.50)).lerp(faceForward, ease(0.58, 1))
      camera.lookAt(turn)
      return
    }

    setDoors(0)
    camera.fov = 69
    camera.position.copy(cabin.localToWorld(point.copy(cabinEye)))
    updateLook(dt, state)
    const defaultLook = THREE.MathUtils.lerp(-0.39, -0.49, Math.sin(Math.PI * progress))
    const yaw = defaultLook + lookX
    const pitch = THREE.MathUtils.clamp(-0.16 + lookY, -1.28, 1.28)
    ahead.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).add(cabinEye)
    camera.lookAt(cabin.localToWorld(ahead))
    if (progress >= 0.99999 && !arrived) {
      arrived = true
      onLiftDone()
    }
  }

  function skiView(run: ReturnType<typeof traceRun>, progress: number, offset = 0) {
    const current = run.sample(progress, offset)
    const lookAhead = run === runs.slalom ? 1.85 : 2.65
    const preview = run.offsetAt(run.atDistance(progress, lookAhead), offset)
    const backward = 0.28
    camera.fov = 64
    const bob = drift() ? Math.sin(progress * 96) * 0.012 : 0
    camera.position.set(current.x - current.dx * backward, current.y + 1.28 + bob, current.z - current.dz * backward)
    camera.lookAt(preview.x, preview.y + 0.49, preview.z)
    if (drift()) camera.rotateZ(THREE.MathUtils.clamp(velocity * -0.035, -0.08, 0.08))
    updateSkis(run, progress, offset)
  }

  function showConnector(elapsed: number, state: Controls, returning: boolean) {
    if (!state.paused) approachTime = Math.min(1, approachTime + elapsed / (returning ? 3.9 : 5.4))
    const p = approachTime * approachTime * (3 - 2 * approachTime)
    skiView(returning ? runs.return : runs.approach, p)
    if (returning) {
      const towardDoor = THREE.MathUtils.smoothstep(p, 0.72, 1)
      if (towardDoor > 0) {
        camera.getWorldDirection(ahead).multiplyScalar(4).add(camera.position)
        camera.lookAt(ahead.lerp(boardingDoor, towardDoor))
      }
    }
    if (p >= 1 && !arrived) {
      arrived = true
      if (returning) onReturnDone()
      else onApproachDone()
    }
  }

  function showSlope(dt: number, elapsed: number, state: Controls) {
    if (state.target !== segmentTarget) {
      segmentFrom = travel
      segmentTarget = state.target
      segmentTime = 0
    } else if (!state.paused) {
      segmentTime += elapsed
    }
    if (!state.paused) {
      const duration = drift() ? Math.min(1.70, Math.max(0.64, Math.abs(segmentTarget - segmentFrom) * 8.6)) : 0.26
      const blend = THREE.MathUtils.smoothstep(segmentTime, 0, duration)
      travel = THREE.MathUtils.lerp(segmentFrom, segmentTarget, blend)
      velocity = THREE.MathUtils.damp(velocity, -state.steer * 0.82, 8, dt)
      riderOffset = THREE.MathUtils.clamp(riderOffset + velocity * dt, -0.34, 0.34)
      if (!state.steer) riderOffset = THREE.MathUtils.damp(riderOffset, 0, 2.9, dt)
    }
    skiView(runs.slalom, travel, riderOffset)
    finishTurn = THREE.MathUtils.damp(finishTurn, segmentTarget === 1 ? THREE.MathUtils.smoothstep(travel, 0.925, 1) : 0, drift() ? 4.5 : 15, dt)
    if (finishTurn > 0.002) {
      const position = runs.slalom.sample(travel, riderOffset)
      const next = runs.slalom.offsetAt(runs.slalom.atDistance(travel, 4), riderOffset)
      camera.lookAt(THREE.MathUtils.lerp(next.x, boarding.x, finishTurn),
        THREE.MathUtils.lerp(position.y + 0.47, 4.05, finishTurn), THREE.MathUtils.lerp(next.z, boarding.z, finishTurn))
    }
    if (gateSignal !== state.target && Math.abs(state.target - travel) < 0.004) {
      gateSignal = state.target
      onSettled(state.target)
    }
  }

  const insidePassage = (x: number, center: number) => Math.abs(x - center) < garagePassage.width / 2 - 0.15
  function crossGarageDoor(destination: 'studio' | 'workshop', position: THREE.Vector3, yaw: number, pitch: number) {
    if (passageArrival) return
    const fromGarage = destination === 'studio'
    passageArrival = {
      x: position.x + (fromGarage ? garageOffset.x : 0),
      z: position.z + (fromGarage ? garageOffset.z : 0),
      yaw, pitch,
    }
    onGaragePassage(destination)
  }

  function showStudio(dt: number, state: Controls) {
    const { studioPlan: plan, studioDesk: desk } = state
    const spring = drift() ? 1 - Math.exp(-dt * 5.4) : 1
    roomAngle = THREE.MathUtils.lerp(roomAngle, targetRoomAngle, spring)
    roomTilt = THREE.MathUtils.lerp(roomTilt, targetRoomTilt, spring)
    roomZoom = THREE.MathUtils.lerp(roomZoom, targetRoomZoom, spring)
    deskBlend = THREE.MathUtils.lerp(deskBlend, desk ? 1 : 0, spring)
    goalsBlend = THREE.MathUtils.damp(goalsBlend, state.studioGoals ? 1 : 0, 5.4, dt)
    outside.visible = !plan
    enclosure.visible = !plan
    if (!plan) {
      entryWall.visible = true
      rearWall.visible = true
      updateLook(dt, state)
      const yaw = studioHeading - lookX
      const pitch = THREE.MathUtils.clamp(studioPitch + lookY, -1.08, 1.08)
      if (state.studioWalkMode && !desk && !state.studioGoals && !state.paused) {
        const length = Math.max(1, Math.hypot(state.roomForward, state.roomStrafe))
        const forward = state.roomForward * dt * 2.75 / length
        const sideways = state.roomStrafe * dt * 3.25 / length
        const dx = Math.sin(yaw) * forward + Math.cos(yaw) * sideways
        const dz = -Math.cos(yaw) * forward + Math.sin(yaw) * sideways
        const x = THREE.MathUtils.clamp(walker.x + dx, -3.04, 3.06)
        const z = THREE.MathUtils.clamp(walker.z + dz, -3.27, 3.82)
        const clear = (x: number, z: number) => (z <= 3.35 || insidePassage(x, garagePassage.studioX))
          && !(x > -1.65 && x < 2.01 && z < -2.06)
          && !(x < -1.69 && z > 0.42 && z < 2.62)
          && Math.hypot((x + 0.81) / 0.56, (z - 1.54) / 0.71) > 1
          && !(x > 2.57 && z > -1.94 && z < -0.65)
          && Math.hypot(x - studioFloorPlant.x, z - studioFloorPlant.z) > studioFloorPlant.radius + 0.13
          && !(x > -1.20 && x < 0.26 && z > 2.80)
        if (clear(x, walker.z)) walker.x = x
        if (clear(walker.x, z)) walker.z = z
        if (walker.z > passageBoundary) crossGarageDoor('workshop', walker, yaw, pitch)
      }
      const roomFov = (camera.aspect < 0.82 ? 74 : 62) * Math.max(0.67, roomZoom)
      const deskDistance = 1.53
      const halfHeight = Math.max(0.76, monitorPanel.width / (2 * camera.aspect * 0.88))
      const deskFov = THREE.MathUtils.radToDeg(2 * Math.atan(halfHeight / deskDistance))
      camera.fov = THREE.MathUtils.lerp(roomFov, deskFov, deskBlend)
      const face = monitorPanel.z + monitorPanel.depth / 2
      camera.position.copy(walker).lerp(point.set(monitorPanel.x, 1.31, face + deskDistance), deskBlend)
      turn.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(5).add(walker)
      camera.lookAt(turn.lerp(point.set(monitorPanel.x, 1.31, face), deskBlend))
      if (goalsBlend > 0.001) {
        const goalsPosition = new THREE.Vector3(-2, 2.32, -1.82)
        const goalsTarget = new THREE.Vector3(-2, 2.32, -3.37)
        const halfHeight = THREE.MathUtils.clamp(0.62 / camera.aspect, 0.56, 0.82)
        const goalsFov = THREE.MathUtils.radToDeg(2 * Math.atan(halfHeight / 1.55))
        camera.position.lerp(goalsPosition, goalsBlend)
        camera.quaternion.slerp(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(goalsPosition, goalsTarget, camera.up)), goalsBlend)
        camera.fov = THREE.MathUtils.lerp(camera.fov, goalsFov, goalsBlend)
      }
      return
    }
    const scale = 12.65 * Math.max(1, 1.08 / camera.aspect) * roomZoom
    const ring = scale * Math.cos(roomTilt)
    camera.fov = 46
    camera.position.set(Math.sin(roomAngle) * ring, scale * Math.sin(roomTilt) + 0.83, Math.cos(roomAngle) * ring)
    entryWall.visible = camera.position.x < 3.27
    rearWall.visible = camera.position.z < 3.48
    camera.lookAt(0, 0.71, -0.21)
  }

  function showWorkshop(dt: number, state: Controls) {
    const workshop = ensureWorkshop()
    const spring = drift() ? 1 - Math.exp(-dt * 5.2) : 1
    const inRoom = state.workshopView === 'room'
    const showWalls = state.workshopView !== 'projects'
    workshop.roof.visible = workshop.outside.visible = inRoom
    workshop.houseWall.visible = workshop.displayWall.visible = showWalls
    workshop.leftWall.visible = workshop.rightWall.visible = showWalls

    if (state.workshopView === 'projects') {
      // Frame the entire tabletop in portrait and landscape layouts.
      const fov = 40
      const halfHeight = Math.max(garageTable.depth / 1.34, garageTable.width / (1.76 * camera.aspect))
      const distance = halfHeight / Math.tan(THREE.MathUtils.degToRad(fov / 2))
      point.set(0, garageTable.y + distance, garageTable.z)
      camera.position.lerp(point, spring)
      turn.set(0, garageTable.y, garageTable.z)
      if (camera.position.distanceToSquared(point) < 0.0001) {
        camera.position.copy(point)
        camera.quaternion.copy(projectCameraRotation)
        camera.fov = fov
      } else {
        const look = new THREE.Matrix4().lookAt(camera.position, turn, projectCameraUp)
        camera.quaternion.slerp(new THREE.Quaternion().setFromRotationMatrix(look), spring)
        camera.fov = THREE.MathUtils.lerp(camera.fov, fov, spring)
      }
      return
    }

    workshopAngle = THREE.MathUtils.lerp(workshopAngle, targetWorkshopAngle, spring)
    workshopTilt = THREE.MathUtils.lerp(workshopTilt, targetWorkshopTilt, spring)
    workshopZoom = THREE.MathUtils.lerp(workshopZoom, targetWorkshopZoom, spring)

    if (inRoom) {
      updateLook(dt, state)
      const yaw = workshopHeading - lookX
      const pitch = THREE.MathUtils.clamp(workshopPitch + lookY, -1.08, 1.08)
      if (state.workshopWalkMode && !state.paused && (state.roomForward || state.roomStrafe)) {
        const length = Math.max(1, Math.hypot(state.roomForward, state.roomStrafe))
        const forward = state.roomForward * dt * 2.8 / length
        const sideways = state.roomStrafe * dt * 2.8 / length
        const x = workshopWalker.x + Math.sin(yaw) * forward + Math.cos(yaw) * sideways
        const z = workshopWalker.z - Math.cos(yaw) * forward + Math.sin(yaw) * sideways
        const clear = (px: number, pz: number) => px > -3.79 && px < 3.67 && pz > -4.34 && pz < 3.67
          && (pz > -3.82 || insidePassage(px, garagePassage.garageX))
          && !(Math.abs(px) < 2.57 && pz > -0.99 && pz < 1.91)
          && !(px > -1.40 && px < 3.20 && pz > 3.01)
          && !(px < -2.58 && pz > -0.46 && pz < 1.99)
          && !(Math.abs(px - garageSkiRack.x) < garageSkiRack.width / 2 + 0.17 && pz < garageSkiRack.z + 0.38)
          && !(px > -0.37 && px < 1.30 && pz < -3.55)
          && !(Math.abs(px - (garagePassage.garageX + garagePassage.width / 2)) < 0.14 && pz > -4.03 && pz < -2.92)
        if (clear(x, workshopWalker.z)) workshopWalker.x = x
        if (clear(workshopWalker.x, z)) workshopWalker.z = z
        if (workshopWalker.z < passageBoundary - garageOffset.z) crossGarageDoor('studio', workshopWalker, yaw, pitch)
      }
      camera.fov = camera.aspect < 0.82 ? 74 : 62
      camera.position.copy(workshopWalker)
      turn.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(5).add(workshopWalker)
      camera.lookAt(turn)
      return
    }

    const scale = 9.4 * Math.max(1, 0.70 / camera.aspect) * workshopZoom
    const ring = scale * Math.cos(workshopTilt)
    point.set(Math.sin(workshopAngle) * ring, scale * Math.sin(workshopTilt) + 1, Math.cos(workshopAngle) * ring)
    camera.position.lerp(point, spring)
    workshop.leftWall.visible = camera.position.x > -4.13
    workshop.rightWall.visible = camera.position.x < 4.13
    workshop.houseWall.visible = camera.position.z > garagePassage.garageWall
    workshop.displayWall.visible = camera.position.z < 4.13
    turn.set(0, 0.91, -0.17)
    const desiredRotation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(camera.position, turn, camera.up))
    camera.quaternion.slerp(desiredRotation, spring)
    camera.fov = THREE.MathUtils.lerp(camera.fov, 48, spring)
  }

  function showCollage(dt: number, open: boolean) {
    const target = Number(open)
    collageBlend = drift() ? THREE.MathUtils.damp(collageBlend, target, 8, dt) : target
    if (Math.abs(collageBlend - target) < 0.003) collageBlend = target
    collage.light.intensity = collageBlend * 4.7
    if (!collageBlend) return
    const halfHeight = Math.max(0.61, 0.84 / (camera.aspect * 0.9))
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfHeight / collageDistance))
    camera.position.lerp(collageEye, collageBlend)
    camera.quaternion.slerp(collageRotation, collageBlend)
    camera.fov = THREE.MathUtils.lerp(camera.fov, fov, collageBlend)
    entryWall.visible = camera.position.x < 3.27
    rearWall.visible = camera.position.z < 3.48
  }

  function showExplore(dt: number, state: Controls) {
    updateLook(dt, state)
    const yaw = 0.06 - lookX
    const pitch = THREE.MathUtils.clamp(-0.09 + lookY, -1.43, 1.43)
    if (!state.paused && (state.roomForward || state.roomStrafe)) {
      const speed = dt * 5.65 / Math.max(1, Math.hypot(state.roomForward, state.roomStrafe))
      const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)]
      const dx = (sin * state.roomForward + cos * state.roomStrafe) * speed
      const dz = (-cos * state.roomForward + sin * state.roomStrafe) * speed
      function open(x: number, z: number) {
        if (islandDistance(x, z) > 0.97) return false
        if (walkObstacles.some(obstacle => Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius)) return false
        if (wildlife.children.some(animal => Math.hypot(x - animal.position.x, z - animal.position.z) < 0.92)) return false
        if (traffic.group.children.some(vehicle => Math.hypot(x - vehicle.position.x, z - vehicle.position.z) < 1.48)) return false
        if (Math.hypot(x - cyclist.position.x, z - cyclist.position.z) < 0.66) return false
        return true
      }
      if (open(explorer.x + dx, explorer.z)) explorer.x += dx
      if (open(explorer.x, explorer.z + dz)) explorer.z += dz
    }
    const { x, z } = explorer
    const onRoad = distanceToRoad(x, z) < roadWidth * 0.51
    const y = surface(x, z)
    const floor = onRoad ? Math.max(y, roadHeight(Math.atan2(z, x) / fullTurn)) : y
    explorer.y = Math.max(floor + 1.38, THREE.MathUtils.damp(explorer.y, floor + 1.61, 13, dt))
    camera.fov = 70
    camera.position.copy(explorer)
    explorerAim.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
    camera.lookAt(explorerAim.add(explorer))
  }

  function positionWorkshopTooltip(button: HTMLButtonElement, x: number, y: number) {
    const inset = Math.min(132, width / 2)
    const anchor = THREE.MathUtils.clamp(x, inset, width - inset)
    button.style.setProperty('--tooltip-shift', `${anchor - x}px`)
    button.toggleAttribute('data-tooltip-below', y < 108)
  }

  function placePin(pin: HTMLButtonElement, position: THREE.Vector3) {
    screen.copy(position).project(camera)
    const visible = screen.z > -1 && screen.z < 1 && Math.abs(screen.x) < 0.96 && Math.abs(screen.y) < 0.92
    const x = (screen.x + 1) * width * 0.5, y = (1 - screen.y) * height * 0.5
    pin.style.visibility = visible ? 'visible' : 'hidden'
    pin.style.left = `${x}px`
    pin.style.top = `${y}px`
    if (visible && pin.dataset.tooltip) positionWorkshopTooltip(pin, x, y)
    if (visible && aiming) considerAim(pin, x, y)
  }

  function considerAim(pin: HTMLButtonElement, x: number, y: number) {
    const distance = Math.hypot(x - width * 0.5, y - height * 0.5)
    if (distance < aimDistance) {
      closestAim = pin
      aimDistance = distance
    }
  }

  function updateDeskPins() {
    for (const name of roomPinNames) {
      const pin = deskPins[name]
      if (!pin) continue
      if ((name === 'collage' && !entryWall.visible) || (name === 'garage' && !rearWall.visible)) pin.style.visibility = 'hidden'
      else placePin(pin, roomPins[name])
    }
  }

  const paperScreen = Array.from({ length: 4 }, () => new THREE.Vector3())
  function projectWorkshopPaper(corners: THREE.Vector3[], button: HTMLButtonElement | null) {
    for (const [index, corner] of corners.entries()) paperScreen[index].copy(corner).project(camera)
    if (paperScreen.some(point => point.z < -1 || point.z > 1)) {
      if (button) button.style.visibility = 'hidden'
      return Infinity
    }
    const xs = paperScreen.map(point => (point.x + 1) * width / 2)
    const ys = paperScreen.map(point => (1 - point.y) * height / 2)
    const left = Math.min(...xs), top = Math.min(...ys)
    const right = Math.max(...xs), bottom = Math.max(...ys)
    const w = right - left, h = bottom - top
    if (right < 0 || left > width || bottom < 0 || top > height || w < 4 || h < 4) {
      if (button) button.style.visibility = 'hidden'
      return Infinity
    }
    if (!button) return top
    const style = button.style
    style.visibility = 'visible'
    style.left = `${left}px`
    style.top = `${top}px`
    style.width = `${w}px`
    style.height = `${h}px`
    style.setProperty('--paper-hit', `polygon(${xs.map((x, index) => `${x - left}px ${ys[index] - top}px`).join(',')})`)
    const x = (left + right) / 2, y = (top + bottom) / 2
    positionWorkshopTooltip(button, x, y)
    if (aiming) considerAim(button, x, y)
    return top
  }

  function updateWorkshopPins(workshop: ReturnType<typeof createWorkshop>) {
    let firstPaperY = Infinity
    for (const [name, corners] of Object.entries(workshop.papers)) {
      firstPaperY = Math.min(firstPaperY, projectWorkshopPaper(corners, workshopPins[name as WorkshopPin]))
    }
    const tableButton = projectTableButton()
    if (tableButton) {
      screen.copy(tableCenter).project(camera)
      const showAbovePapers = firstPaperY < height * 0.88 && Math.abs(screen.x) < 0.88 && Math.abs(screen.y) < 0.92
      const x = showAbovePapers ? THREE.MathUtils.clamp((screen.x + 1) * width / 2, 24, width - 24) : width / 2
      const y = showAbovePapers ? firstPaperY - 29 : 0
      tableButton.style.setProperty('--projects-x', `${x}px`)
      tableButton.style.setProperty('--projects-y', `${y}px`)
      positionWorkshopTooltip(tableButton, x, y)
    }
    for (const [key, position] of Object.entries(workshop.pins)) {
      const name = key as WorkshopPin
      const pin = workshopPins[name]
      if (!pin) continue
      if ((name === 'toolbox' || name === 'ideas') && !workshop.displayWall.visible) pin.style.visibility = 'hidden'
      else placePin(pin, position)
    }
    const door = garageDoor()
    if (door && workshop.houseWall.visible) placePin(door, workshop.doorPin)
    else if (door) door.style.visibility = 'hidden'
  }

  function updateCollageTargets() {
    const first = collageTargets[0]
    if (collageBlend !== 1 || !first || projectedCollage === first) return
    const captionHalfWidth = Math.min(108, (width - 16) / 2)
    collage.corners.forEach((corners, index) => {
      const target = collageTargets[index]
      if (!target) return
      const points = corners.map(corner => {
        screen.copy(corner).project(camera)
        return { x: (screen.x + 1) * width * 0.5, y: (1 - screen.y) * height * 0.5 }
      })
      const xs = points.map(point => point.x), ys = points.map(point => point.y)
      const left = Math.min(...xs), top = Math.min(...ys)
      const w = Math.max(...xs) - left, h = Math.max(...ys) - top
      const polygon = points.map(({ x, y }) => `${x - left}px ${y - top}px`).join(', ')
      const caption = THREE.MathUtils.clamp(left + w / 2, captionHalfWidth + 8, width - captionHalfWidth - 8)
      target.style.left = `${left}px`
      target.style.top = `${top}px`
      target.style.width = `${w}px`
      target.style.height = `${h}px`
      target.style.setProperty('--photo-hit', `polygon(${polygon})`)
      target.style.setProperty('--photo-caption-x', `${caption - left}px`)
      target.toggleAttribute('data-caption-above', top + h + 79 > height)
      target.style.visibility = 'visible'
    })
    projectedCollage = first
  }

  function updateMonitor() {
    const element = monitor()
    if (!element) return
    const w = element.offsetWidth
    const h = element.offsetHeight
    if (!w || !h) return
    projection.forEach((corner, index) => {
      corner.copy(monitorCorners[index]).project(camera)
      corner.x = (corner.x + 1) * width * 0.5
      corner.y = (1 - corner.y) * height * 0.5
    })
    const [tl, tr, bl, br] = projection
    const dx1 = tr.x - br.x, dx2 = bl.x - br.x, dx3 = tl.x - tr.x - bl.x + br.x
    const dy1 = tr.y - br.y, dy2 = bl.y - br.y, dy3 = tl.y - tr.y - bl.y + br.y
    const determinant = dx1 * dy2 - dx2 * dy1
    if (Math.abs(determinant) < 0.01 || deskBlend < 0.38) {
      element.style.visibility = 'hidden'
      return
    }
    // Map the HTML desktop onto the monitor's four projected corners.
    const g = (dx3 * dy2 - dx2 * dy3) / determinant
    const k = (dx1 * dy3 - dx3 * dy1) / determinant
    const a = tr.x - tl.x + g * tr.x
    const b = bl.x - tl.x + k * bl.x
    const d = tr.y - tl.y + g * tr.y
    const e = bl.y - tl.y + k * bl.y
    element.style.transform = `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${k / h},0,0,1,0,${tl.x},${tl.y},0,1)`
    element.style.visibility = 'visible'
  }

  function updatePinPositions(map: boolean, exploring: boolean) {
    if (!map && !exploring) return
    const checkOcclusion = frameCount % 8 === 0 || !projectedPins
    for (const [name, position] of Object.entries(pinPoints) as [Landmark, THREE.Vector3][]) {
      const pin = pins[name]
      if (!pin) continue
      if (exploring && position.distanceToSquared(camera.position) > 145) {
        pin.style.visibility = 'hidden'
        continue
      }
      if (checkOcclusion) {
        turn.subVectors(position, camera.position)
        ray.set(camera.position, turn.clone().normalize())
        ray.far = Math.max(0, turn.length() - 0.65)
        occlusions.set(name, ray.intersectObject(terrain, false).length > 0)
      }
      screen.copy(position).project(camera)
      const visible = screen.z > -1 && screen.z < 1 && (name !== 'future' || exploring || camera.position.z > 8) && !occlusions.get(name) && Math.abs(screen.x) < 0.96 && Math.abs(screen.y) < 0.94
      pin.style.visibility = visible ? 'visible' : 'hidden'
      const x = (screen.x + 1) * width * 0.5
      pin.style.left = `${x}px`
      const y = (1 - screen.y) * height * 0.5
      pin.style.top = `${y}px`
      if (visible && aiming) considerAim(pin, x, name === 'mine' ? y : y - 24)
      if (name === 'future') {
        markerHost?.style.setProperty('--future-x', `${x}px`)
        markerHost?.style.setProperty('--future-y', `${y}px`)
        if (markerHost) markerHost.dataset.futureVisible = String(visible)
        if (visible && closure) {
          let minX = width, minY = height, maxX = 0, maxY = 0
          for (const post of hoverPosts) {
            screen.copy(post).project(camera)
            const x = (screen.x + 1) * width * 0.5
            const top = (1 - screen.y) * height * 0.5
            minX = Math.min(minX, x)
            minY = Math.min(minY, top)
            maxX = Math.max(maxX, x)
            maxY = Math.max(maxY, top)
          }
          markerHost?.style.setProperty('--future-zone-x', `${minX - 18}px`)
          markerHost?.style.setProperty('--future-zone-y', `${minY - 21}px`)
          markerHost?.style.setProperty('--future-zone-width', `${maxX - minX + 36}px`)
          markerHost?.style.setProperty('--future-zone-height', `${maxY - minY + 44}px`)
        }
      }
    }
    projectedPins++
  }

  function drawGateMarker(index: number | null) {
    const gate = index === null ? undefined : gates[index]
    if (!gate) {
      gateMarker.style.visibility = 'hidden'
      markerIndex = null
      return
    }
    screen.copy(gate).project(camera)
    const visible = screen.z < 1 && Math.abs(screen.x) < 0.95 && Math.abs(screen.y) < 0.95
    const x = (screen.x + 1) * width * 0.5
    const y = (1 - screen.y) * height * 0.5
    gateMarker.style.visibility = visible ? 'visible' : 'hidden'
    gateMarker.style.left = `${x}px`
    gateMarker.style.top = `${y}px`
    if (!markerHost) return
    if (markerIndex !== index) markerHost.dataset.cardSide = x < width * 0.45 ? 'right' : 'left'
    markerIndex = index
    markerHost.style.setProperty('--flag-x', `${x}px`)
    markerHost.style.setProperty('--flag-y', `${y}px`)
  }

  function render(now: number) {
    const elapsed = prevTime ? (now - prevTime) / 1000 : 0
    const dt = Math.min(elapsed, 0.09)
    prevTime = now
    const state = controls()
    if (state.theme !== lastTheme) {
      applyTheme(state.theme)
      lastTheme = state.theme
    }
    if (state.mode !== lastMode) {
      const fromStudio = lastMode === 'studio'
      const fromWorkshop = lastMode === 'workshop'
      if (state.mode === 'lift') {
        liftEducationStage = -1
        if (lastMode === 'return') {
          boardingFrom.copy(camera.position)
          boardingLook.copy(boardingDoor)
        } else {
          const start = runs.return.sample(1, 0)
          boardingFrom.set(start.x - start.dx * 0.28, start.y + 1.28, start.z - start.dz * 0.28)
          boardingLook.copy(boardingDoor)
        }
        boardingTime = 0
      }
      lastMode = state.mode
      resize()
      gateSignal = undefined
      liftTime = approachTime = travel = velocity = riderOffset = lookX = lookY = segmentFrom = segmentTarget = segmentTime = finishTurn = 0
      if (state.mode !== 'studio') deskBlend = collageBlend = goalsBlend = 0
      else {
        studioHeading = fromWorkshop ? passageArrival?.yaw ?? -0.59 : -0.34
        studioPitch = passageArrival?.pitch ?? -0.07
        if (fromWorkshop) walker.set(passageArrival?.x ?? garagePassage.studioX, 1.68, passageArrival?.z ?? 3.02)
        else walker.set(1.38, 1.68, 2.8)
        loadRoomPhotos()
      }
      if (state.mode === 'workshop') {
        workshopPitch = passageArrival?.pitch ?? (fromStudio ? -0.07 : -0.14)
        if (fromStudio) {
          workshopWalker.set((passageArrival?.x ?? garagePassage.studioX) - garageOffset.x, 1.68,
            (passageArrival?.z ?? passageBoundary + 0.13) - garageOffset.z)
        }
        else workshopWalker.set(3.42, 1.68, 0)
        const focusX = fromStudio ? 1.06 : 0.72
        const focusZ = fromStudio ? 3.78 : 2.63
        workshopHeading = passageArrival?.yaw ?? Math.atan2(focusX - workshopWalker.x, workshopWalker.z - focusZ)
      }
      passageArrival = null
      arrived = false
      projectedPins = 0
    }
    if (!state.paused && (drift() || state.mode === 'lift')) worldTime += dt
    if (!state.paused && state.theme !== 'dark') bicycleTime += dt
    flurries.position.y = -worldTime * 0.37 % 5.5
    flurries.position.x = Math.sin(worldTime * 0.21) * 2
    const map = state.mode === 'map'
    const exploring = state.mode === 'explore'
    if (!map) camera.far = 320
    const takingLift = state.mode === 'lift'
    const returning = state.mode === 'return'
    const indoor = state.mode === 'studio'
    const inWorkshop = state.mode === 'workshop'
    const studioConnected = indoor && !state.studioPlan && !state.studioDesk && !state.studioCollage && !state.studioGoals
    const workshopConnected = inWorkshop && state.workshopView === 'room'
    const workshop = inWorkshop || studioConnected ? ensureWorkshop() : workshopScene
    horizon.group.visible = !map && !indoor && !inWorkshop
    world.visible = clouds.visible = flurries.visible = !indoor && !inWorkshop
    hemi.visible = sun.visible = rim.visible = !indoor && !inWorkshop
    cabin.visible = takingLift || returning
    room.visible = indoor || workshopConnected
    room.position.set(workshopConnected ? -garageOffset.x : 0, 0, workshopConnected ? -garageOffset.z : 0)
    roomAmbient.visible = indoor
    if (workshopConnected) {
      entryWall.visible = rearWall.visible = enclosure.visible = outside.visible = true
    }
    if (workshop) {
      workshop.room.visible = inWorkshop || studioConnected
      workshop.room.position.set(studioConnected ? garageOffset.x : 0, 0, studioConnected ? garageOffset.z : 0)
      workshop.ambient.visible = inWorkshop
      if (studioConnected) {
        workshop.roof.visible = workshop.outside.visible = true
        workshop.leftWall.visible = workshop.rightWall.visible = true
        workshop.houseWall.visible = workshop.displayWall.visible = true
      }
      if (workshop.room.visible) workshop.refreshPapers(state.language)
    }
    fog.density = map || indoor || inWorkshop ? 0 : 0.006
    skis.visible = state.mode === 'slalom' || state.mode === 'approach' || state.mode === 'return'
    if (state.mode === 'map') showMap(dt)
    else if (exploring) showExplore(dt, state)
    else if (state.mode === 'lift') showLift(dt, state)
    else if (state.mode === 'approach' || state.mode === 'return') showConnector(elapsed, state, state.mode === 'return')
    else if (state.mode === 'studio') {
      showStudio(dt, state)
      showCollage(dt, state.studioCollage)
    }
    else if (inWorkshop) showWorkshop(dt, state)
    else showSlope(dt, elapsed, state)

    if (returning) {
      positionCabin(0, 0)
      setDoors(0)
    }
    const liftPhase = ((takingLift ? liftTime : worldTime) * cableSpeed) / cable.length
    cabins.forEach((cabin, index) => {
      const progress = liftPhase + index / cabins.length
      const loop = THREE.MathUtils.euclideanModulo(progress, 1)
      const nearBoarding = Math.min(loop, 1 - loop) * cable.length < 1.7
      cabin.visible = !(takingLift && index === 0) && !(returning && nearBoarding)
      cable.sample(progress, cabin.position)
      cable.sample(progress + 0.003, ahead)
      turn.subVectors(ahead, cabin.position)
      cabin.rotation.y = Math.atan2(turn.x, turn.z)
    })
    for (const wheel of wheels) wheel.rotation.y = -worldTime * cable.turnRate
    const cyclistProgress = bikeStart + bicycleTime * 0.017
    const bicycle = roadPoint(cyclistProgress, bikeLane)
    const next = roadPoint(cyclistProgress + 0.003, bikeLane)
    traffic.update(worldTime, state.theme === 'dark', state.paused ? 0 : dt)
    const cyclingDistance = Math.hypot(bicycle.x - cyclist.position.x, bicycle.z - cyclist.position.z)
    cyclist.position.set(bicycle.x, roadHeight(cyclistProgress), bicycle.z)
    cyclist.rotation.y = Math.atan2(next.x - bicycle.x, next.z - bicycle.z)
    cyclist.visible = state.theme !== 'dark'
    if (!indoor && cyclist.visible && !state.paused) {
      if (cyclingDistance > 0) pedalBicycle(cyclingDistance)
    }
    if (!indoor && !state.paused) updateWildlife(worldTime)

    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    aiming = state.mouseLocked && !state.paused && (exploring || (indoor && !state.studioDesk && !state.studioPlan) || (inWorkshop && state.workshopWalkMode))
    aimDistance = 32
    closestAim = null
    updatePinPositions(map, exploring)
    if (inWorkshop && workshop) updateWorkshopPins(workshop)
    if (indoor) {
      monitorDisplay.visible = !state.studioDesk || !state.studioWide
      for (const driver of speakerDrivers) {
        driver.position.z = driver.userData.rest + (state.musicPlaying && drift() && !state.paused ? Math.sin(now * 0.046) * 0.012 : 0)
      }
      refreshDesktopScreen(Date.now(), state.language)
      if (state.studioCollage) updateCollageTargets()
      else if (state.studioDesk && !state.studioWide) updateMonitor()
      else if (state.studioGoals) {
        for (const name of roomPinNames) {
          const pin = deskPins[name]
          if (pin) pin.style.visibility = 'hidden'
        }
      } else updateDeskPins()
    }
    if (closestAim !== lastAim) {
      lastAim = closestAim
      onAim(closestAim)
    }
    const liftButton = finishPin()
    if (liftButton) placePin(liftButton, boardingPin)
    drawGateMarker(state.gate)
    renderer.render(scene, camera)
    frameCount++
    frame = window.requestAnimationFrame(render)
  }

  const contextLost = (event: Event) => {
    event.preventDefault()
    window.cancelAnimationFrame(frame)
    onUnavailable()
  }
  renderer.domElement.addEventListener('webglcontextlost', contextLost)
  render(performance.now())

  return {
    zoom(direction: number) {
      const factor = Math.exp(direction * 0.17)
      if (controls().mode === 'studio') targetRoomZoom = THREE.MathUtils.clamp(targetRoomZoom * factor, 0.45, 1.42)
      else if (controls().mode === 'workshop') targetWorkshopZoom = THREE.MathUtils.clamp(targetWorkshopZoom * factor, 0.42, 1.5)
      else {
        targetMapZoom = THREE.MathUtils.clamp(targetMapZoom * factor, closestMapZoom(), 1.42)
      }
    },
    rotate(horizontal: number, vertical: number) {
      if (controls().mode === 'studio') {
        targetRoomAngle = THREE.MathUtils.clamp(targetRoomAngle - horizontal * 0.0065, -0.25, 1.12)
        targetRoomTilt = THREE.MathUtils.clamp(targetRoomTilt + vertical * 0.0045, 0.17, 1.02)
        return
      }
      if (controls().mode === 'workshop') {
        targetWorkshopAngle = THREE.MathUtils.clamp(targetWorkshopAngle - horizontal * 0.0065, Math.PI - 0.85, Math.PI + 0.85)
        targetWorkshopTilt = THREE.MathUtils.clamp(targetWorkshopTilt + vertical * 0.0048, 0.50, 1.32)
        return
      }
      targetAngle -= horizontal * 0.008
      targetTilt = THREE.MathUtils.clamp(targetTilt + vertical * 0.0045, 0.21, 0.99)
    },
    dispose() {
      assets.abort()
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      renderer.domElement.removeEventListener('webglcontextlost', contextLost)
      const geometries = new Set<THREE.BufferGeometry>()
      const materials = new Set<THREE.Material>()
      scene.traverse(object => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return
        geometries.add(object.geometry)
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material)
      })
      geometries.forEach(geometry => geometry.dispose())
      const textures = new Set<THREE.Texture>()
      materials.forEach(material => {
        for (const property of Object.values(material)) if (property instanceof THREE.Texture) textures.add(property)
        material.dispose()
      })
      textures.forEach(texture => texture.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}

export async function loadTerrainAsset(signal: AbortSignal) {
  try {
    if (typeof DecompressionStream !== 'function') return undefined
    const [data, { GLTFLoader }] = await Promise.all([
      fetch('/berget-terrang.glb.gz', { signal }),
      import('three/addons/loaders/GLTFLoader.js'),
    ])
    if (!data.ok || !data.body) return undefined
    const buffer = await new Response(data.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    if (signal.aborted) return undefined
    const { scene } = await new GLTFLoader().parseAsync(buffer, '/')
    const terrain = scene.children[0]
    return terrain instanceof THREE.Mesh ? terrain : undefined
  } catch { return undefined }
}
