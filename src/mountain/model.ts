import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createTerrain, islandDistance, lakeCenter, paintFrozenLake, terrainHeight } from './terrain'
import {
  approachPoint, approachSamples, avalanchePosts, bikeStart, distanceToRoad, finishCabin, fullTurn, lanePoint,
  liftReturnPoint, liftReturnSamples, liftTop, minePoint, racingPoint, roadHeight, roadPoint, roadWidth, seededRandom,
  skiSpacing, slalomGates, slopePoint, summitDeck, summitLodge, trailProgress, villagePlots,
} from './routes'
import { cabinHang, cabinScale, cableRadius, createCable } from './lift'
import { paintedPanel } from './interiors'
import { createWildlife } from './wildlife'

const unitBox = () => new THREE.BoxGeometry(1, 1, 1)
const metal = '#3b526c'
const cream = '#fff2d6'
const red = '#d44658'
const blue = '#3478bf'

export function createMountain(closure: boolean, gateCount: number, signal: AbortSignal, terrainAsset?: THREE.Mesh) {
  const world = new THREE.Group()
  const walkObstacles: { x: number; z: number; radius: number }[] = []
  const terrain = terrainAsset ?? createTerrain(gateCount)
  paintFrozenLake(terrain.geometry)
  const cable = createCable()
  const fixtures: THREE.MeshStandardMaterial[] = []
  const lamps: THREE.SpotLight[] = []
  world.add(terrain)
  const boxGeo = unitBox()
  const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 6)
  const materials = new Map<string, THREE.MeshStandardMaterial>()

  function material(color: string) {
    let value = materials.get(color)
    if (!value) {
      value = new THREE.MeshStandardMaterial({ color, roughness: 0.83, flatShading: true })
      materials.set(color, value)
    }
    return value
  }

  const fixture = material('#ffc986')
  fixture.emissive.set('#ffbf75')
  fixture.emissiveIntensity = 0
  fixtures.push(fixture)

  function box(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    const mesh = new THREE.Mesh(boxGeo, material(color))
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }

  function rod(parent: THREE.Object3D, start: THREE.Vector3, end: THREE.Vector3, width: number, color: string) {
    const mesh = new THREE.Mesh(rodGeo, material(color))
    const direction = end.clone().sub(start)
    mesh.position.copy(start).addScaledVector(direction, 0.5)
    mesh.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, direction.clone().normalize())
    mesh.scale.set(width, direction.length(), width)
    parent.add(mesh)
  }

  const ray = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 60)
  function surface(x: number, z: number) {
    ray.ray.origin.set(x, 42, z)
    return ray.intersectObject(terrain, false)[0]?.point.y ?? terrainHeight(x, z, gateCount)
  }

  function strip(sample: (p: number, offset: number) => { x: number; y: number; z: number }, width: number, steps: number, across: number, paint: THREE.MeshStandardMaterial, offset = 0, from = 0, to = 1) {
    const vertices: number[] = []
    const indices: number[] = []
    for (let i = 0; i <= steps; i++) {
      for (let j = 0; j <= across; j++) {
        const p = THREE.MathUtils.lerp(from, to, i / steps)
        const { x, y, z } = sample(p, offset + width * (j / across - 0.5))
        vertices.push(x, y, z)
        if (i === 0 || j === 0) continue
        const corner = i * (across + 1) + j
        const left = corner - 1
        const prev = corner - across - 1
        indices.push(prev - 1, left, corner, prev - 1, corner, prev)
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh = new THREE.Mesh(geometry, paint)
    world.add(mesh)
    return mesh
  }

  const slalom = (p: number, offset: number) => racingPoint(p, gateCount, offset)
  const nursery = (p: number, offset: number) => lanePoint('childhood', p, gateCount, offset)
  const summitStep = { x: liftTop.x + 1.59, z: liftTop.z + 0.69, width: 0.34, depth: 1.38, height: summitDeck.height - 0.02 }
  function deckSurface(x: number, z: number) {
    const snow = surface(x, z)
    return Math.max(...[summitDeck, summitStep].map(board => {
      const distance = Math.max(Math.abs(x - board.x) - board.width / 2, Math.abs(z - board.z) - board.depth / 2)
      return THREE.MathUtils.lerp(Math.max(snow, board.height), snow, THREE.MathUtils.smoothstep(distance, 0.02, 0.42))
    }))
  }
  function followSnow(sample: typeof slalom, heightAt = surface, side = 0.64) {
    const steps = 120
    const heights = Array.from({ length: steps + 1 }, (_, step) => [-side, 0, side].map(offset => {
      const { x, z } = sample(step / steps, offset)
      return heightAt(x, z) + 0.032
    }))
    return (progress: number, offset: number) => {
      const section = progress * steps
      const index = Math.min(steps - 1, Math.floor(section))
      const column = offset < 0 ? 0 : 1
      const across = THREE.MathUtils.clamp(offset / side + 1 - column, 0, 1)
      const low = THREE.MathUtils.lerp(heights[index][column], heights[index][column + 1], across)
      const high = THREE.MathUtils.lerp(heights[index + 1][column], heights[index + 1][column + 1], across)
      return { ...sample(progress, offset), y: THREE.MathUtils.lerp(low, high, section - index) }
    }
  }
  const riderPaths = { slalom: followSnow(slalom), approach: followSnow(approachPoint, deckSurface, 0.26), return: followSnow(liftReturnPoint) }
  const grooves = new THREE.MeshStandardMaterial({ color: '#b0c5d5', roughness: 0.96, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 })
  for (const sample of [slalom, nursery, approachPoint, liftReturnPoint]) {
    for (const offset of [-skiSpacing / 2, skiSpacing / 2]) {
      strip((p, o) => { const point = sample(p, o); return { ...point, y: surface(point.x, point.z) + 0.021 } }, 0.057, 240, 1, grooves, offset)
    }
  }

  function pistePole(x: number, z: number, height: number, color: string) {
    const y = surface(x, z)
    walkObstacles.push({ x, z, radius: 0.39 })
    box(world, x, y + height * 0.5, z, 0.083, height, 0.083, color)
    box(world, x, y + height * 0.96, z, 0.103, 0.092, 0.103, cream)
    return y
  }

  const gates = slalomGates(gateCount).map(({ x, z, side, color: gateColor }) => {
    const color = gateColor === 'red' ? red : blue
    const width = 0.78
    const height = 1.49
    const center = x + side * width * 0.5
    const first = pistePole(center - width * 0.5, z, height, color)
    const second = pistePole(center + width * 0.5, z, height, color)
    const flag = box(world, center, (first + second) * 0.5 + 1.08, z, width, 0.51, 0.053, color)
    flag.rotation.z = Math.atan2(second - first, width)
    box(world, center, flag.position.y - 0.17, z + 0.036, 0.49, 0.031, 0.013, '#e8eef5').rotation.z = flag.rotation.z
    return new THREE.Vector3(center, flag.position.y + 0.26, z)
  })

  for (let i = 1; i < 13; i++) {
    const { x, z } = slopePoint('childhood', i / 13, gateCount)
    for (const offset of [-2.18, 2.18]) pistePole(x + offset, z, 0.48, '#5eb9c4')
  }

  for (const progress of [0.19, 0.34, 0.51, 0.69, 0.86]) {
    for (const offset of [-1.77, 1.77]) {
      const { x, z } = approachPoint(progress, offset)
      pistePole(x, z, 0.56, '#5e9fbb')
    }
  }

  function banner(x: number, z: number, width: number, height: number, color: string, finish = false) {
    const floor = Math.max(surface(x - width / 2, z), surface(x + width / 2, z))
    for (const offset of [-width / 2, width / 2]) {
      const ground = surface(x + offset, z)
      box(world, x + offset, (ground + floor + height) / 2, z, 0.17, floor - ground + height, 0.2, color)
    }
    box(world, x, floor + height - 0.19, z, width, 0.44, 0.2, color)
    if (!finish) return
    const square = 0.17
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 18; i++) {
        if ((row + i) % 2 === 0) box(world, x + (i - 8.5) * square, floor + height - 0.27 + row * square, z - 0.11, square, square, 0.035, cream)
      }
    }
  }

  const start = slopePoint('slalom', 0, gateCount)
  const finish = slopePoint('slalom', 0.91, gateCount)
  banner(start.x, start.z - 0.65, 4.3, 2.24, blue)
  banner(finish.x, finish.z, 5.2, 2.40, metal, true)
  const finishSign = paintedPanel(600, 114, ctx => {
    ctx.fillStyle = '#344d63'; ctx.fillRect(0, 0, 600, 114)
    ctx.textAlign = 'center'; ctx.fillStyle = '#f2e7ca'; ctx.font = 'bold 53px system-ui'; ctx.fillText('MÅL', 300, 75)
  })
  const finishBoard = new THREE.Mesh(new THREE.PlaneGeometry(3.75, 0.40), finishSign)
  const finishGround = Math.max(surface(finish.x - 2.6, finish.z), surface(finish.x + 2.6, finish.z))
  finishBoard.position.set(finish.x, finishGround + 2.2, finish.z - 0.151)
  finishBoard.rotation.y = Math.PI
  world.add(finishBoard)
  for (const [a, b] of [[[-4.5, 22.7], [-6.4, 23.28]], [[3.5, 23.6], [3.7, 29.0]], [[3.7, 29.0], [-7.3, 29.45]], [[-7.3, 29.45], [-10.2, 25.0]]]) {
    const points = Array.from({ length: 10 }, (_, index) => {
      const p = index / 9
      const x = THREE.MathUtils.lerp(a[0], b[0], p), z = THREE.MathUtils.lerp(a[1], b[1], p)
      return new THREE.Vector3(x, pistePole(x, z, 0.95, '#bd6559'), z)
    })
    for (let i = 1; i < points.length; i++) for (let h = 0.32; h < 0.93; h += 0.23) {
      const lift = new THREE.Vector3(0, h, 0)
      rod(world, points[i - 1].clone().add(lift), points[i].clone().add(lift), 0.042, '#c67361')
    }
  }
  const stationTravel = Array.from({ length: 75 }, (_, index) => cable.sample((index / 74 - 0.5) * 0.14))
  for (const progress of [0.28, 0.52, 0.73, 0.9]) for (const offset of [-1.12, 1.12]) {
    const { x, z } = liftReturnPoint(progress, offset)
    const y = surface(x, z)
    // Keep guide posts outside the volume swept by the cabins as they turn.
    if (stationTravel.some(point => Math.hypot(x - point.x, z - point.z) < 0.94 && y + 0.6 > point.y - cabinHang - 0.12)) continue
    pistePole(x, z, 0.53, '#599ca6')
  }
  const childStart = slopePoint('childhood', 0.04, gateCount)
  banner(childStart.x, childStart.z - 0.65, 3.45, 1.85, '#4d9ca7')

  if (closure) {
    const fenceColor = '#e4a353'
    const panelColor = '#d38442'
    const posts = avalanchePosts.map(({ x, z }) => {
      const y = pistePole(x, z, 1.32, fenceColor)
      return new THREE.Vector3(x, y, z)
    })
    posts.slice(1).forEach((post, index) => {
      const prev = posts[index]
      for (const line of [0.34, 0.58, 0.82, 1.06]) {
        const raise = new THREE.Vector3(0, line, 0)
        rod(world, prev.clone().add(raise), post.clone().add(raise), 0.043, panelColor)
      }
      rod(world, prev.clone().add(new THREE.Vector3(0, 0.34, 0)), post.clone().add(new THREE.Vector3(0, 1.06, 0)), 0.037, panelColor)
    })
    const sign = new THREE.Group()
    sign.position.copy(posts[17]).add(new THREE.Vector3(0, 1.64, 0.12))
    world.add(sign)
    const triangle = (size: number, color: string, z: number) => {
      const shape = new THREE.Shape()
      shape.moveTo(0, size * 0.62)
      shape.lineTo(-size * 0.59, -size * 0.4)
      shape.lineTo(size * 0.59, -size * 0.4)
      shape.closePath()
      const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }))
      mesh.position.z = z
      sign.add(mesh)
    }
    triangle(1.0, '#ffc578', 0)
    triangle(0.73, '#513a45', 0.015)
    box(sign, 0, 0.088, 0.038, 0.086, 0.25, 0.049, cream)
    box(sign, 0, -0.116, 0.038, 0.083, 0.082, 0.049, cream)
  }

  const road = (p: number, offset: number) => ({ ...roadPoint(p, offset), y: roadHeight(p) })
  const roadPaint = new THREE.MeshStandardMaterial({ color: '#607f90', roughness: 0.94, side: THREE.DoubleSide })
  const markings = new THREE.MeshStandardMaterial({ color: '#d9cdb0', roughness: 1, side: THREE.DoubleSide })
  strip(road, roadWidth, 288, 4, roadPaint)
  const dashes = Array.from({ length: 80 }, (_, i) => {
    const start = i / 80
    return strip((p, offset) => ({ ...road(p, offset), y: roadHeight(p) + 0.017 }), 0.082, 2, 1, markings, 0, start, start + 0.0045)
  })
  const dashGeometry = mergeGeometries(dashes.map(dash => dash.geometry))
  if (dashGeometry) {
    for (const dash of dashes) {
      dash.removeFromParent()
      dash.geometry.dispose()
    }
    world.add(new THREE.Mesh(dashGeometry, markings))
  }

  function lightPost(x: number, z: number, towardX: number, towardZ: number, height: number, strength: number) {
    const post = new THREE.Group()
    const ground = surface(x, z)
    const turn = Math.atan2(towardX - x, towardZ - z)
    post.position.set(x, ground, z)
    post.rotation.y = turn
    world.add(post)
    box(post, 0, 0.13, 0, 0.54, 0.26, 0.54, '#95aabe')
    box(post, 0, height * 0.5, 0, 0.105, height, 0.105, '#52687b')
    box(post, 0, height - 0.03, 0.32, 0.12, 0.1, 0.76, '#52687b')
    box(post, 0, height - 0.105, 0.67, 0.29, 0.13, 0.36, '#344c63')
    box(post, 0, height - 0.178, 0.67, 0.22, 0.038, 0.28, '#ffc986')
    const light = new THREE.SpotLight('#ffdfaa', strength, height * 4.4, Math.PI * 0.238, 0.53, 2)
    light.position.set(x + Math.sin(turn) * 0.67, ground + height - 0.19, z + Math.cos(turn) * 0.67)
    light.target.position.set(towardX, surface(towardX, towardZ), towardZ)
    light.visible = false
    world.add(light, light.target)
    lamps.push(light)
  }

  for (let i = 0; i <= 10; i++) {
    const progress = 0.025 + i * 0.094
    const post = lanePoint('slalom', progress, gateCount, i % 2 ? -3.72 : 3.72)
    const target = lanePoint('slalom', Math.min(1, progress + 0.045), gateCount)
    lightPost(post.x, post.z, target.x, target.z, 4.65, 81)
  }
  for (const [index, progress] of [0.07, 0.33, 0.59, 0.84].entries()) {
    const post = lanePoint('childhood', progress, gateCount, index % 2 ? -3.09 : 3.09)
    const target = lanePoint('childhood', Math.min(1, progress + 0.04), gateCount)
    lightPost(post.x, post.z, target.x, target.z, 3.65, 57)
  }
  for (const progress of [0.16, 0.56]) {
    const post = approachPoint(progress, -2.35)
    const target = approachPoint(progress + 0.12)
    lightPost(post.x, post.z, target.x, target.z, 3.38, 63)
  }
  lightPost(13.3, 25.8, 15.6, 21.5, 3.45, 54)
  lightPost(-13.1, -24.9, -15.1, -26.6, 3.45, 54)

  function station(x: number, z: number, scale: number, turn = 0, wall = '#8a655f', roof = '#52708a', hasFoundation = true) {
    const chalet = new THREE.Group()
    const cos = Math.cos(turn)
    const sin = Math.sin(turn)
    const footprint = [[-1.74, -1.37], [0, -1.37], [1.74, -1.37], [1.74, 0],
      [1.74, 1.37], [0, 1.37], [-1.74, 1.37], [-1.74, 0]]
    const corners = footprint.map(([px, pz]) => ({
      x: px, z: pz,
      y: surface(x + (px * cos + pz * sin) * scale, z + (-px * sin + pz * cos) * scale),
    }))
    const heights = corners.map(corner => corner.y).concat(surface(x, z))
    const ground = hasFoundation ? Math.max(...heights) : Math.min(...heights)
    chalet.position.set(x, ground - (hasFoundation ? 0.41 : 0.37) * scale, z)
    chalet.scale.setScalar(scale)
    chalet.rotation.y = turn
    world.add(chalet)
    if (hasFoundation) {
      const vertices: number[] = []
      for (let i = 0; i < corners.length; i++) {
        const start = corners[i]
        const end = corners[(i + 1) % corners.length]
        const a = (start.y - chalet.position.y) / scale - 0.2
        const b = (end.y - chalet.position.y) / scale - 0.2
        vertices.push(start.x, a, start.z, end.x, b, end.z, end.x, 0.58, end.z,
          start.x, a, start.z, end.x, 0.58, end.z, start.x, 0.58, start.z)
      }
      const foundation = new THREE.BufferGeometry()
      foundation.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
      foundation.computeVertexNormals()
      const stone = material('#738395')
      stone.side = THREE.DoubleSide
      chalet.add(new THREE.Mesh(foundation, stone))
      box(chalet, 0, 0.56, 0, 3.48, 0.11, 2.74, '#8a98a6')
    }
    box(chalet, 0, 1.19, 0, 3.04, 1.71, 2.35, wall)
    for (const side of [-1, 1]) {
      box(chalet, side * 0.78, 2.27, 0, 1.92, 0.14, 2.82, roof).rotation.z = side * -0.39
      box(chalet, side * 0.79, 2.36, 0, 1.94, 0.12, 2.86, '#ecf1f8').rotation.z = side * -0.39
      box(chalet, side * 0.91, 1.32, 1.194, 0.54, 0.55, 0.04, '#473e48')
      box(chalet, side * 0.91, 1.32, 1.224, 0.38, 0.43, 0.05, '#ffc986')
      box(chalet, side * 1.53, 1.31, 0.22, 0.038, 0.4, 0.48, '#ffc986')
    }
    box(chalet, 0, 1.01, 1.194, 0.63, 1.13, 0.08, '#384558')
    box(chalet, 1.03, 2.51, -0.68, 0.26, 0.58, 0.3, '#665d6b')
    return chalet
  }

  station(finishCabin.x, finishCabin.z, 1.04)
  walkObstacles.push({ ...finishCabin, radius: 1.65 })
  station(summitLodge.x, summitLodge.z, summitLodge.scale, summitLodge.turn, '#826761', undefined, false)
  walkObstacles.push({ x: summitLodge.x, z: summitLodge.z, radius: 1.55 })
  station(-19.1, 8.3, 0.66)
  walkObstacles.push({ x: -19.1, z: 8.3, radius: 1.12 })

  const wallColors = ['#9a6762', '#667f85', '#99795d', '#a16e64']
  const village = villagePlots
  let studioEntrance = new THREE.Vector3()
  let workshopEntrance = new THREE.Vector3()
  const garageCenter = new THREE.Vector3()
  village.forEach(({ x, z, scale, turn }, index) => {
    const studio = index === 1
    walkObstacles.push({ x, z, radius: scale * 1.53 })
    const chalet = station(x, z, scale, turn,
      studio ? '#476e6a' : wallColors[index % wallColors.length], studio ? '#385767' : undefined)
    if (!studio) return

    box(chalet, 0, 0.99, 1.248, 0.53, 1.07, 0.044, '#719585')
    box(chalet, 0.17, 1.09, 1.277, 0.037, 0.093, 0.036, '#e1be87')
    box(chalet, 0, 0.36, 1.53, 0.99, 0.14, 0.38, '#876958')
    // The large window beside the desk looks out through the back of the house.
    box(chalet, 0.53, 1.37, -1.193, 1.28, 0.72, 0.07, '#31494c')
    box(chalet, 0.53, 1.37, -1.235, 1.13, 0.55, 0.028, '#ffc986')
    box(chalet, 0.53, 1.37, -1.256, 0.054, 0.55, 0.038, '#31494c')
    box(chalet, 0.53, 1.37, -1.256, 1.13, 0.044, 0.038, '#31494c')
    studioEntrance = new THREE.Vector3(x + Math.sin(turn) * 1.47, chalet.position.y + 2.12, z + Math.cos(turn) * 1.47)

    const garageX = -2.72
    garageCenter.copy(chalet.localToWorld(new THREE.Vector3(garageX, 0, 0)))
    walkObstacles.push({ x: garageCenter.x, z: garageCenter.z, radius: 1.57 * scale })
    box(chalet, garageX, 1.06, 0.02, 2.50, 1.49, 2.55, '#476e6a')
    const garageCorners = [[-1.24, -1.32], [1.24, -1.32], [1.24, 1.4], [-1.24, 1.4]].map(([dx, z]) => {
      const localX = garageX + dx
      const worldCorner = chalet.localToWorld(new THREE.Vector3(localX, 0, z))
      const ground = (surface(worldCorner.x, worldCorner.z) - chalet.position.y) / scale
      return { x: localX, y: Math.min(0.53, ground - 0.12), z }
    })
    const plinth = new THREE.BufferGeometry()
    const edges: number[] = []
    garageCorners.forEach((start, index) => {
      const end = garageCorners[(index + 1) % garageCorners.length]
      edges.push(start.x, start.y, start.z, end.x, end.y, end.z, end.x, 0.6, end.z,
        start.x, start.y, start.z, end.x, 0.6, end.z, start.x, 0.6, start.z)
    })
    plinth.setAttribute('position', new THREE.Float32BufferAttribute(edges, 3))
    plinth.computeVertexNormals()
    chalet.add(new THREE.Mesh(plinth, material('#738395')))
    box(chalet, garageX, 0.57, 0.04, 2.50, 0.11, 2.74, '#8a98a6')
    // The lean-to ends outside the house's eave. Flashing closes the join below it.
    const roofCenter = -2.94
    box(chalet, roofCenter, 1.787, 0.02, 2.34, 0.10, 2.78, '#385767').rotation.z = 0.045
    box(chalet, roofCenter, 1.854, 0.02, 2.33, 0.04, 2.78, '#ecf1f8').rotation.z = 0.045
    box(chalet, -1.65, 1.801, 0.02, 0.30, 0.054, 2.58, '#45545a')
    box(chalet, garageX, 1.17, 1.316, 1.91, 1.06, 0.055, '#263842')
    box(chalet, garageX, 1.17, 1.35, 1.79, 0.96, 0.035, '#9b7856')
    for (let slat = 0; slat < 7; slat++) box(chalet, garageX, 0.75 + slat * 0.137, 1.373, 1.76, 0.025, 0.025, '#d4b28a')
    for (const side of [-1, 1]) {
      box(chalet, garageX + side * 0.99, 1.17, 1.33, 0.055, 1.12, 0.08, '#35434a')
      box(chalet, garageX + side * 0.99, 1.17, 1.385, 0.026, 0.78, 0.025, '#f4c985')
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.34), paintedPanel(520, 124, ctx => {
      ctx.fillStyle = '#283b3c'
      ctx.fillRect(0, 0, 520, 124)
      ctx.strokeStyle = '#d7b98e'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(23, 19); ctx.lineTo(48, 47); ctx.moveTo(47, 18); ctx.lineTo(22, 49)
      ctx.moveTo(38, 42); ctx.lineTo(50, 56); ctx.moveTo(47, 52); ctx.lineTo(53, 46)
      ctx.stroke()
      ctx.fillStyle = '#e9d7b6'
      ctx.font = '700 31px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText("EDWIN'S WORKSHOP", 284, 42)
      ctx.fillStyle = '#d7b98e'
      ctx.font = '600 16px system-ui, sans-serif'
      ctx.fillText('SOFTWARE · AI · DIGITAL PRODUCTS', 284, 89)
    }))
    sign.position.set(garageX, 1.43, 1.397)
    chalet.add(sign)
    box(chalet, garageX - 1.267, 1.38, -0.52, 0.038, 0.58, 0.94, '#34464b')
    box(chalet, garageX - 1.294, 1.38, -0.52, 0.024, 0.44, 0.78, '#ffc986')
    const workshopGlow = new THREE.PointLight('#ffd18c', 4.4, 6, 2)
    workshopGlow.position.set(garageX, 1.76, 1.5)
    chalet.add(workshopGlow)
    workshopEntrance = chalet.localToWorld(new THREE.Vector3(garageX, 1.25, 1.82))
  })

  const deckY = summitDeck.height
  box(world, summitDeck.x, deckY - 0.17, summitDeck.z, summitDeck.width, 0.31, summitDeck.depth, '#896954')
  for (let i = 0; i < 20; i++) box(world, summitDeck.x, deckY - 0.02, summitDeck.z + (i - 9.5) * 0.205, 4.44, 0.04, 0.18, '#b18b6e')
  box(world, summitStep.x, summitStep.height - 0.08, summitStep.z, summitStep.width, 0.16, summitStep.depth, '#a48166')
  for (const offset of [-1.78, 1.35]) {
    const x = liftTop.x + offset
    box(world, x, deckY + 0.39, liftTop.z - 2.34, 0.095, 0.79, 0.095, '#c2a083')
  }
  box(world, liftTop.x - 0.23, deckY + 0.69, liftTop.z - 2.34, 3.34, 0.078, 0.094, '#c2a083')

  const mine = new THREE.Group()
  const mineFloor = surface(minePoint.x, minePoint.z)
  mine.position.set(minePoint.x, mineFloor + 0.04, minePoint.z)
  mine.rotation.y = Math.PI
  world.add(mine)
  walkObstacles.push({ x: minePoint.x, z: minePoint.z, radius: 1.72 })
  const mineStone = new THREE.IcosahedronGeometry(1, 0)
  for (const [x, y, z, sx, sy, sz] of [
    [-1.31, 0.84, -0.38, 1.45, 1.26, 1.31], [1.42, 0.88, -0.40, 1.42, 1.37, 1.29],
    [-0.70, 1.76, -0.62, 1.27, 0.83, 1.12], [0.69, 1.80, -0.57, 1.10, 0.91, 1.03],
    [-2.05, 0.26, 0.32, 0.67, 0.46, 0.76], [2.26, 0.28, 0.19, 0.77, 0.52, 0.81],
  ]) {
    const boulder = new THREE.Mesh(mineStone, material('#68788c'))
    boulder.position.set(x, y, z)
    boulder.scale.set(sx, sy, sz)
    boulder.rotation.z = x * 0.25
    mine.add(boulder)
  }
  const entrance = new THREE.Shape()
  entrance.moveTo(-0.88, -0.16)
  entrance.lineTo(-0.88, 1.20)
  entrance.quadraticCurveTo(-0.88, 1.92, 0, 2.02)
  entrance.quadraticCurveTo(0.88, 1.92, 0.88, 1.20)
  entrance.lineTo(0.88, -0.16)
  entrance.closePath()
  const mouth = new THREE.Mesh(new THREE.ShapeGeometry(entrance), new THREE.MeshBasicMaterial({ color: '#131b27' }))
  mouth.position.z = 0.49
  mine.add(mouth)
  for (const side of [-1, 1]) {
    box(mine, side * 0.94, 0.85, 0.64, 0.235, 1.71, 0.28, '#795949')
    box(mine, side * 1.21, 1.34, 0.68, 0.18, 0.27, 0.18, '#ffc986')
  }
  box(mine, 0, 1.77, 0.64, 2.18, 0.23, 0.29, '#9b775e')
  const plate = paintedPanel(256, 91, ctx => {
    ctx.fillStyle = '#303d4a'; ctx.fillRect(0, 0, 256, 91)
    ctx.strokeStyle = '#d1ac76'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 248, 83)
    ctx.fillStyle = '#f0d7a1'; ctx.font = 'bold 53px system-ui'; ctx.textAlign = 'center'; ctx.fillText('LKAB', 128, 65)
  })
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.91, 0.324), plate)
  plaque.position.set(0, 2.01, 0.81)
  mine.add(plaque)
  const bedHeight = (x: number, z: number) => surface(minePoint.x - x, minePoint.z - z) - mineFloor + 0.087
  for (let i = 0; i < 11; i++) {
    const z = 0.58 + i * 0.337
    box(mine, 0, bedHeight(0, z), z, 1.17, 0.074, 0.107, '#795949')
    if (i === 10) continue
    for (const side of [-1, 1]) {
      const x = side * 0.36
      rod(mine, new THREE.Vector3(x, bedHeight(x, z) + 0.056, z), new THREE.Vector3(x, bedHeight(x, z + 0.337) + 0.056, z + 0.337), 0.052, '#98a3ae')
    }
  }
  const wagonZ = 2.22
  const wagonY = bedHeight(0, wagonZ)
  box(mine, 0, wagonY + 0.19, wagonZ, 0.71, 0.14, 0.80, '#38434c')
  box(mine, 0, wagonY + 0.29, wagonZ, 0.63, 0.12, 0.68, '#514340')
  for (const side of [-1, 1]) {
    box(mine, side * 0.33, wagonY + 0.41, wagonZ, 0.10, 0.36, 0.81, '#79514c').rotation.z = -side * 0.22
    box(mine, 0, wagonY + 0.42, wagonZ + side * 0.364, 0.76, 0.31, 0.09, '#93655a').rotation.x = side * 0.20
    box(mine, side * 0.37, wagonY + 0.584, wagonZ, 0.075, 0.058, 0.84, '#a47a67')
  }
  for (const [x, z, size] of [[-0.18, -0.18, 0.15], [0.15, -0.20, 0.16], [0.15, 0.17, 0.19], [-0.18, 0.13, 0.16], [0.01, 0.01, 0.22]]) {
    const load = new THREE.Mesh(mineStone, material('#6a7078'))
    load.position.set(x, wagonY + 0.35 + size * 0.45, wagonZ + z)
    load.scale.setScalar(size)
    load.rotation.z = x * 2
    mine.add(load)
  }
  for (const side of [-1, 1]) for (const z of [-0.22, 0.22]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.127, 0.127, 0.083, 8), material('#485563'))
    wheel.rotation.z = Math.PI / 2
    wheel.position.set(side * 0.36, wagonY + 0.09, wagonZ + z)
    mine.add(wheel)
  }
  const entrancePin = new THREE.Vector3(minePoint.x, mineFloor + 2.66, minePoint.z - 1.01)

  const lodge = new THREE.Group()
  const lodgeGround = [-0.8, 0.8].flatMap(x => [-0.7, 0.7].map(z => surface(-11.5 + x, -23.2 + z)))
  lodge.position.set(-11.5, Math.max(...lodgeGround), -23.2)
  world.add(lodge)
  const baseDepth = lodge.position.y - Math.min(...lodgeGround) + 0.3
  box(lodge, 0, -baseDepth / 2 + 0.03, 0, 1.62, baseDepth, 1.43, '#8592a0')
  box(lodge, 0, 1.45, 0, 1.6, 2.9, 1.4, '#a18c7f')
  box(lodge, 0, 2.19, -0.72, 0.61, 0.61, 0.07, '#ffc986')
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.16, 2.42, 4), material('#52677d'))
  spire.position.y = 4.07
  spire.rotation.y = Math.PI / 4
  lodge.add(spire)
  box(lodge, 0, 5.32, 0, 0.1, 0.36, 0.1, '#ffc986')

  const roadsideFences = [[0.606, -2.94], [0.187, -2.68], [0.917, -2.74]]
  for (const [start, offset] of roadsideFences) {
    const posts = Array.from({ length: 7 }, (_, index) => {
      const { x, z } = roadPoint(start + index * 0.0038, offset)
      const y = surface(x, z)
      walkObstacles.push({ x, z, radius: 0.52 })
      box(world, x, y + 0.42, z, 0.12, 0.84, 0.12, '#907d68')
      return new THREE.Vector3(x, y, z)
    })
    for (let i = 1; i < posts.length; i++) {
      for (const height of [0.36, 0.65]) {
        const offset = new THREE.Vector3(0, height, 0)
        rod(world, posts[i - 1].clone().add(offset), posts[i].clone().add(offset), 0.04, '#917968')
      }
    }
  }

  const wheelGeo = new THREE.TorusGeometry(cableRadius - 0.075, 0.075, 5, 28)
  const wheels = [cable.bottom, cable.top].map((center, index) => {
    const floor = surface(center.x, center.z)
    walkObstacles.push({ x: center.x, z: center.z, radius: 0.64 })
    if (index === 0) box(world, center.x, floor + 0.08, center.z, 0.56, 0.16, 0.56, '#bbc8da')
    rod(world, new THREE.Vector3(center.x, floor, center.z), center, 0.24, metal)
    const wheel = new THREE.Group()
    wheel.position.copy(center)
    world.add(wheel)
    const rim = new THREE.Mesh(wheelGeo, material('#ba825d'))
    rim.rotation.x = Math.PI / 2
    wheel.add(rim)
    for (let i = 0; i < 8; i++) {
      const angle = i * fullTurn / 8
      rod(wheel, new THREE.Vector3(), new THREE.Vector3(Math.cos(angle) * cableRadius, 0, Math.sin(angle) * cableRadius), 0.06, '#8eaaae')
    }
    box(wheel, 0, 0.08, 0, 0.34, 0.16, 0.34, metal)
    return wheel
  })

  for (const progress of [0.23, 0.47, 0.69, 0.86]) {
    const left = cable.line(progress, false)
    const right = cable.line(progress, true)
    const center = left.clone().lerp(right, 0.5)
    walkObstacles.push({ x: center.x, z: center.z, radius: 0.64 })
    const floor = surface(center.x, center.z)
    box(world, center.x, floor + 0.2, center.z, 0.92, 0.4, 0.92, '#bbc8da')
    rod(world, new THREE.Vector3(center.x, floor, center.z), center.clone().add(new THREE.Vector3(0, 0.2, 0)), 0.166, metal)
    rod(world, left.clone().add(new THREE.Vector3(-0.15, -0.07, 0)), right.clone().add(new THREE.Vector3(0.15, -0.07, 0)), 0.098, metal)
    for (const a of [left, right]) box(world, a.x, a.y, a.z, 0.22, 0.19, 0.54, '#647a91')
  }

  const cableCurve = new THREE.CatmullRomCurve3(Array.from({ length: 216 }, (_, i) => cable.sample(i / 216)), true)
  world.add(new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 300, 0.038, 4, true), material('#3a4058')))

  const cabins = Array.from({ length: 8 }, (_, index) => {
    const cabin = new THREE.Group()
    world.add(cabin)
    cabin.scale.setScalar(cabinScale)
    box(cabin, 0, -0.31, 0, 0.087, 0.62, 0.087, metal)
    box(cabin, 0, -0.59, 0, 1.97, 0.19, 1.77, '#b73f4c')
    box(cabin, 0, -1.37, 0, 1.81, 1.38, 1.64, '#344d61')
    box(cabin, 0, -2.21, 0, 1.91, 0.56, 1.74, index === 0 ? '#d35160' : '#b83245')
    box(cabin, 0, -2.49, 0, 1.67, 0.16, 1.58, '#74534b')
    box(cabin, 0, -1.38, 0.832, 1.59, 0.84, 0.041, '#a7bebf')
    box(cabin, 0, -1.37, -0.832, 1.59, 0.84, 0.041, '#86abbf')
    for (const side of [-1, 1]) {
      box(cabin, side * 0.915, -1.37, 0, 0.036, 0.88, 1.41, '#819faf')
      box(cabin, side * 0.941, -1.39, 0, 0.038, 0.98, 0.074, metal)
    }
    return cabin
  })

  const cyclist = new THREE.Group()
  const bicycleScale = 0.72
  cyclist.scale.setScalar(bicycleScale)
  world.add(cyclist)
  const bikeBase = roadPoint(bikeStart)
  cyclist.position.set(bikeBase.x, roadHeight(bikeStart), bikeBase.z)
  const tire = new THREE.TorusGeometry(0.362, 0.023, 6, 20)
  const rim = new THREE.TorusGeometry(0.336, 0.011, 5, 20)
  const bikeWheels = [-0.62, 0.62].map(z => {
    const wheel = new THREE.Group()
    wheel.position.set(0, 0.385, z)
    cyclist.add(wheel)
    for (const [geometry, color] of [[tire, '#26333d'], [rim, '#b6d2d3']] as const) {
      const ring = new THREE.Mesh(geometry, material(color))
      ring.rotation.y = Math.PI / 2
      wheel.add(ring)
    }
    for (let i = 0; i < 7; i++) {
      const angle = i * fullTurn / 7
      rod(wheel, new THREE.Vector3(), new THREE.Vector3(0, Math.sin(angle) * 0.336, Math.cos(angle) * 0.336), 0.014, '#a6babb')
    }
    return wheel
  })
  const rear = new THREE.Vector3(0, 0.385, -0.62)
  const crank = new THREE.Vector3(0, 0.45, -0.07)
  const seat = new THREE.Vector3(0, 1.055, -0.31)
  const head = new THREE.Vector3(0, 1.025, 0.44)
  const fork = new THREE.Vector3(0, 0.385, 0.62)
  for (const [from, to] of [[rear, crank], [rear, seat], [seat, head], [seat, crank], [crank, head], [head, fork]]) {
    rod(cyclist, from, to, 0.035, '#5e9d8e')
  }
  box(cyclist, 0, 1.105, -0.33, 0.22, 0.075, 0.28, '#3f4a54')
  rod(cyclist, head, new THREE.Vector3(0, 1.15, 0.49), 0.035, metal)
  const handlebar = new THREE.CatmullRomCurve3([
    [-0.23, 1.01, 0.51], [-0.23, 1.02, 0.68], [-0.21, 1.14, 0.70], [-0.17, 1.16, 0.51],
    [0.17, 1.16, 0.51], [0.21, 1.14, 0.70], [0.23, 1.02, 0.68], [0.23, 1.01, 0.51],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)))
  cyclist.add(new THREE.Mesh(new THREE.TubeGeometry(handlebar, 24, 0.018, 6), material('#2e414a')))
  box(cyclist, 0, 1.151, 0.56, 0.085, 0.068, 0.057, '#ffc986')
  const torso = box(cyclist, 0, 1.34, -0.075, 0.29, 0.56, 0.28, '#bc6d55')
  torso.rotation.x = 0.72
  const helmet = new THREE.Mesh(new THREE.IcosahedronGeometry(0.153, 0), material('#dfb075'))
  helmet.position.set(0, 1.71, 0.16)
  cyclist.add(helmet)
  const limbs = [-1, 1].map(side => {
    rod(cyclist, new THREE.Vector3(side * 0.12, 1.46, 0.07), new THREE.Vector3(side * 0.23, 1.14, 0.66), 0.052, '#b2614f')
    const upper = new THREE.Mesh(rodGeo, material('#435568'))
    const lower = new THREE.Mesh(rodGeo, material('#435568'))
    const arm = new THREE.Mesh(rodGeo, material('#8a9da7'))
    cyclist.add(upper, lower, arm)
    const shoe = box(cyclist, 0, 0, 0, 0.106, 0.089, 0.189, '#e1be8f')
    const pedal = box(cyclist, 0, 0, 0, 0.136, 0.056, 0.118, '#435563')
    return { side, upper, lower, arm, shoe, pedal }
  })
  const hip = new THREE.Vector3()
  const knee = new THREE.Vector3()
  const foot = new THREE.Vector3()
  const joint = new THREE.Vector3()
  const axle = new THREE.Vector3()
  const segment = new THREE.Vector3()
  let revolutions = 0
  function align(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3, radius: number) {
    segment.subVectors(to, from)
    mesh.position.copy(from).lerp(to, 0.5)
    mesh.scale.set(radius, segment.length(), radius)
    mesh.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, segment.normalize())
  }
  function pedalBicycle(distance: number) {
    revolutions += distance / (0.362 * bicycleScale)
    for (const wheel of bikeWheels) wheel.rotation.x = revolutions
    for (const limb of limbs) {
      const { side, upper, lower, arm, shoe, pedal } = limb
      const phase = revolutions * 0.65 + (side === 1 ? Math.PI : 0)
      const x = side * 0.175
      axle.set(x, crank.y, crank.z)
      joint.set(x, crank.y + Math.cos(phase) * 0.184, crank.z + Math.sin(phase) * 0.184)
      foot.copy(joint)
      foot.y += 0.069
      hip.set(side * 0.105, 1.105, -0.29)
      const dy = foot.y - hip.y
      const dz = foot.z - hip.z
      const length = Math.max(0.01, Math.hypot(dy, dz))
      const bend = Math.sqrt(Math.max(0.001, 0.445 ** 2 - (length * 0.5) ** 2))
      knee.set((hip.x + foot.x) * 0.5, (hip.y + foot.y) * 0.5 + dz / length * bend,
        (hip.z + foot.z) * 0.5 - dy / length * bend)
      align(upper, hip, knee, 0.072)
      align(lower, knee, foot, 0.06)
      align(arm, axle, joint, 0.027)
      shoe.position.copy(foot)
      shoe.position.z += 0.041
      pedal.position.copy(joint)
    }
  }
  pedalBicycle(0)

  const { group: wildlife, update: updateWildlife } = createWildlife(surface, signal)
  world.add(wildlife)

  // Keep the existing tree and rock layout after removing the separate ice mesh.
  const random = seededRandom(1417119346)
  const treeSpots: { x: number; z: number; y: number; size: number; turn: number }[] = []
  for (let i = 0; i < 1060 && treeSpots.length < 291; i++) {
    const x = (random() - 0.5) * 87
    const z = (random() - 0.5) * 87
    if (distanceToRoad(x, z) < 2.55 || islandDistance(x, z) > 0.95 || (x > 10 && z < 2.6 && z > -5.8)) continue
    if (village.some(house => Math.hypot(x - house.x, z - house.z) < 2.75)) continue
    if (Math.hypot(x - garageCenter.x, z - garageCenter.z) < 2.5) continue
    if (closure && avalanchePosts.some(post => Math.hypot(x - post.x, z - post.z) < 1.05)) continue
    if (Math.hypot(x - lakeCenter.x, (z - lakeCenter.z) * 0.87) < 5.2) continue
    if (z > liftTop.z - 2 && Math.abs(x + 7.3) < 3.12) continue
    if (Math.hypot(x - minePoint.x, z - minePoint.z + 1.64) < 4.7) continue
    if (Math.hypot(x - liftTop.x, z - liftTop.z) < 4.7 || (z > -15 && z < -7.3 && approachSamples.some(point => Math.hypot(x - point.x, z - point.z) < 2.76))) continue
    if (Math.hypot(x - summitLodge.x, z - summitLodge.z) < 2.75 || liftReturnSamples.some(point => Math.hypot(x - point.x, z - point.z) < 1.48)) continue
    if (Math.hypot(x + 19.1, z - 8.3) < 2.1) continue
    const nearTrail = (['childhood', 'slalom'] as const).some(slope => {
      const p = trailProgress(slope, z)
      return p > -0.09 && p < 1.08 && Math.abs(x - slopePoint(slope, THREE.MathUtils.clamp(p, 0, 1), gateCount).x) < 3.9
    })
    const y = terrainHeight(x, z, gateCount)
    if (nearTrail || y > 16.7 || (y > 11.7 && random() < 0.55)) continue
    if (treeSpots.some(spot => Math.hypot(x - spot.x, z - spot.z) < 1.08)) continue
    treeSpots.push({ x, z, y: surface(x, z) - 0.06, size: 0.5 + random() ** 0.7 * 1.12, turn: random() * Math.PI })
  }

  const fencePosts = roadsideFences.flatMap(([start, offset]) =>
    Array.from({ length: 7 }, (_, index) => roadPoint(start + index * 0.0038, offset)))
  const obstructingTrees = new Set(treeSpots.filter(tree => tree.size < 1.05).map(tree => ({
    tree, distance: Math.min(...fencePosts.map(post => Math.hypot(tree.x - post.x, tree.z - post.z))),
  })).sort((a, b) => a.distance - b.distance).slice(0, 2).map(item => item.tree))
  const visibleTrees = treeSpots.filter(tree => !obstructingTrees.has(tree))
  for (const tree of visibleTrees) walkObstacles.push({ x: tree.x, z: tree.z, radius: 0.35 + tree.size * 0.11 })
  if (closure) for (const post of avalanchePosts) walkObstacles.push({ ...post, radius: 0.56 })

  const treeDummy = new THREE.Object3D()
  const cone = new THREE.ConeGeometry(1, 1, 5)
  const bark = new THREE.InstancedMesh(rodGeo, material('#51474e'), visibleTrees.length)
  const needles = new THREE.InstancedMesh(cone, material('#385b6c'), visibleTrees.length * 3)
  const frosting = new THREE.InstancedMesh(cone, material('#c6deea'), visibleTrees.length * 3)
  const treeTint = new THREE.Color()
  visibleTrees.forEach(({ x, z, y, size, turn }, index) => {
    treeDummy.rotation.y = turn
    treeDummy.position.set(x, y + size * 0.51, z)
    treeDummy.scale.set(size * 0.106, size * 1.08, size * 0.106)
    treeDummy.updateMatrix()
    bark.setMatrixAt(index, treeDummy.matrix)
    for (let j = 0; j < 3; j++) {
      const radius = (0.62 - j * 0.137) * size
      const layer = (0.82 + j * 0.43) * size
      treeDummy.position.set(x, y + layer, z)
      treeDummy.scale.set(radius, size * 0.86, radius)
      treeDummy.updateMatrix()
      needles.setMatrixAt(index * 3 + j, treeDummy.matrix)
      treeTint.setScalar(0.68 + random() * 0.31)
      needles.setColorAt(index * 3 + j, treeTint)
      treeDummy.position.y += size * 0.15
      treeDummy.scale.set(radius * 0.77, size * 0.65, radius * 0.77)
      treeDummy.updateMatrix()
      frosting.setMatrixAt(index * 3 + j, treeDummy.matrix)
    }
  })
  world.add(bark, needles, frosting)

  const rockGeometry = new THREE.IcosahedronGeometry(1, 0)
  const rockFaces = ['#7f8eab', '#65748e', '#9dafc5']
  for (let i = 0; i < 37; i++) {
    const x = (random() - 0.5) * 49
    const z = -1.5 - random() * 17
    if (islandDistance(x, z) > 0.92 || (z > -10 && Math.abs(x) < 6.5)) continue
    if (Math.hypot(x - liftTop.x, z - liftTop.z) < 4.85 || approachSamples.some(point => Math.hypot(x - point.x, z - point.z) < 2.55)) continue
    if (Math.hypot(x - minePoint.x, z - minePoint.z) < 3.82) continue
    const rock = new THREE.Mesh(rockGeometry, material(rockFaces[i % rockFaces.length]))
    const width = 0.28 + random() * 1.06
    walkObstacles.push({ x, z, radius: width * 0.52 + 0.3 })
    rock.position.set(x, surface(x, z) - 0.09, z)
    rock.scale.set(width, width * (0.56 + random() * 0.58), width * 0.9)
    rock.rotation.set(random(), random() * Math.PI, random() * 0.5)
    world.add(rock)
  }

  // The repeated static props can share draw calls without changing their positions.
  world.updateMatrixWorld(true)
  const dynamic = new Set([cyclist, ...cabins, ...wheels])
  const batches = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>()
  world.traverse(object => {
    if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh || Array.isArray(object.material)) return
    if (object.geometry !== boxGeo && object.geometry !== rodGeo) return
    for (let parent = object.parent; parent && parent !== world; parent = parent.parent) if (dynamic.has(parent as THREE.Group)) return
    const id = object.geometry.uuid + object.material.uuid
    const batch = batches.get(id)
    if (batch) batch.push(object)
    else batches.set(id, [object])
  })
  for (const batch of batches.values()) {
    if (batch.length < 3) continue
    const group = new THREE.InstancedMesh(batch[0].geometry, batch[0].material, batch.length)
    batch.forEach((mesh, index) => {
      group.setMatrixAt(index, mesh.matrixWorld)
      mesh.removeFromParent()
    })
    world.add(group)
  }

  return { world, terrain, cabins, cable, wheels, fixtures, lamps, gates, cyclist, wildlife, pedalBicycle, updateWildlife, surface, studioEntrance, workshopEntrance, entrancePin, riderPaths, walkObstacles }
}
