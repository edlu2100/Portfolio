import * as THREE from 'three'

import { approachSamples, boarding, fullTurn, groomedRise, landingHeight, lanePoint, liftBottom, liftReturnSamples, liftTop, roadHeight, roadPoint, seededRandom, slopeHeight, summitDeck, summitLodge, trailProgress, villagePlots } from './routes'

const islandRadius = 44.6
const shellSegments = 104
const shellRings = 35
const snow = new THREE.Color('#d7e8f4')
const blueSnow = new THREE.Color('#a6c4df')
const granite = new THREE.Color('#5b6e89')
const cliff = new THREE.Color('#33445f')
export const lakeCenter = { x: -21, z: -7.6 }

export function paintFrozenLake(geometry: THREE.BufferGeometry) {
  const positions = geometry.getAttribute('position')
  const colors = geometry.getAttribute('color')
  if (!positions || !colors) return

  const ice = new THREE.Color('#8baec8')
  const tint = new THREE.Color()
  // Tint the snow itself so the ice meets the bank on the same triangles.
  for (let i = 0; i < positions.count; i++) {
    if (positions.getY(i) <= 0) continue
    const x = (positions.getX(i) - lakeCenter.x) / 4.25
    const z = (positions.getZ(i) - lakeCenter.z) / 5.25
    const distance = Math.hypot(x, z)
    if (distance >= 1.12) continue

    const blend = 0.72 * (1 - THREE.MathUtils.smoothstep(distance, 0.53, 1.12))
    tint.setRGB(colors.getX(i), colors.getY(i), colors.getZ(i)).lerp(ice, blend)
    colors.setXYZ(i, tint.r, tint.g, tint.b)
  }
  colors.needsUpdate = true
}

function outline(angle: number) {
  return 1 + 0.019 * Math.sin(angle * 3 + 0.7) + 0.009 * Math.cos(angle * 5 - 1.1)
}

export function islandDistance(x: number, z: number) {
  return Math.hypot(x, z) / (islandRadius * outline(Math.atan2(z, x)))
}

function peak(x: number, z: number, cx: number, cz: number, width: number, depth: number) {
  return Math.exp(-(((x - cx) / width) ** 2 + ((z - cz) / depth) ** 2))
}

function naturalHeight(x: number, z: number, gateCount: number) {
  const distance = islandDistance(x, z)
  const edge = 1 - THREE.MathUtils.smoothstep(distance, 0.79, 1.045) * 0.87
  const foundation = 2.3 + 2.1 * Math.max(0, 1 - distance)
  const main = 14.7 * peak(x, z, -3.4, -12.2, 14, 14.8)
  const shoulder = 9.35 * peak(x, z, 12.5, -8.7, 11.6, 14)
  const childHill = 4.2 * peak(x, z, -15.1, -0.5, 12, 12.7)
  const ridge = Math.sin(x * 0.55 + z * 0.34) * Math.cos(z * 0.62 - x * 0.18) * 0.67
    + Math.sin(x * 1.21 - z * 0.52) * 0.19
  let height = (foundation + main + shoulder + childHill + ridge) * edge

  for (const slope of ['childhood', 'slalom'] as const) {
    const progress = trailProgress(slope, z)
    const center = lanePoint(slope, progress, gateCount)
    const across = Math.abs(x - center.x) * Math.max(0.6, center.dz)
    const acrossWeight = 1 - THREE.MathUtils.smoothstep(across, slope === 'slalom' ? 3.22 : 2.38, 7.7)
    const outside = Math.max(0, -progress, progress - 1)
    const weight = acrossWeight * (1 - THREE.MathUtils.smoothstep(outside, 0.012, 0.12))
    height = THREE.MathUtils.lerp(height, slopeHeight(slope, progress), weight)
  }

  if (z < -6 && z > -20 && x > -14 && x < 7) {
    const plateau = Math.hypot((x - liftTop.x) * 0.82, (z - liftTop.z) * 1.09)
    height = THREE.MathUtils.lerp(height, landingHeight, 1 - THREE.MathUtils.smoothstep(plateau, 2.3, 5.7))
    let nearest = Infinity
    let grade = height
    for (const point of approachSamples) {
      const distance = Math.hypot(x - point.x, z - point.z)
      if (distance >= nearest) continue
      nearest = distance
      grade = point.y - groomedRise
    }
    height = THREE.MathUtils.lerp(height, grade, 1 - THREE.MathUtils.smoothstep(nearest, 2.04, 4.65))
  }

  if (z >= liftTop.z - 1.7 && z <= liftBottom.z + 1.7 && Math.abs(x - liftTop.x) < 4.7) {
    const progress = THREE.MathUtils.clamp((liftBottom.z - z) / (liftBottom.z - liftTop.z), 0, 1)
    const center = THREE.MathUtils.lerp(liftBottom.x, liftTop.x, progress)
    const cap = THREE.MathUtils.lerp(3.2, landingHeight, progress ** 1.24)
    const weight = 1 - THREE.MathUtils.smoothstep(Math.abs(x - center), 2.22, 4.7)
    height = THREE.MathUtils.lerp(height, Math.min(height, cap), weight)
  }

  if (x > -18.6 && x < -2.1 && z > -17.5 && z < -8.5) {
    // A continuous shelf joins the lodge footprint with the boarding area.
    const along = Math.max(summitLodge.x - x, 0, x - summitDeck.x) / 3.15
    const across = (z - summitLodge.z) / 2.25
    const shelf = Math.hypot(along, across)
    height = THREE.MathUtils.lerp(height, summitLodge.height, 1 - THREE.MathUtils.smoothstep(shelf, 0.94, 1.83))
  }

  if (z > 18 && z < 29.5 && x > -13 && x < 3) {
    let nearest = Infinity
    let grade = height
    for (const point of liftReturnSamples) {
      const distance = Math.hypot(x - point.x, z - point.z)
      if (distance >= nearest) continue
      nearest = distance
      grade = point.y - groomedRise
    }
    height = THREE.MathUtils.lerp(height, grade, 1 - THREE.MathUtils.smoothstep(nearest, 0.92, 3.15))
  }

  const angle = Math.atan2(z, x) / fullTurn
  const road = roadPoint(angle)
  const roadDistance = Math.hypot(x - road.x, z - road.z)
  height = THREE.MathUtils.lerp(height, roadHeight(angle) - 0.19, 1 - THREE.MathUtils.smoothstep(roadDistance, 2.46, 5.0))
  const landing = Math.hypot((x - boarding.x) * 1.2, (z - boarding.z) * 0.81)
  height = THREE.MathUtils.lerp(height, boarding.height, 1 - THREE.MathUtils.smoothstep(landing, 1.1, 2.9))
  return Math.max(0.65, height)
}

const villagePads = new Map<number, (typeof villagePlots[number] & { height: number })[]>()
export function terrainHeight(x: number, z: number, gateCount: number) {
  let height = naturalHeight(x, z, gateCount)
  let pads = villagePads.get(gateCount)
  if (!pads) {
    pads = villagePlots.map(plot => ({ ...plot, height: naturalHeight(plot.x, plot.z, gateCount) }))
    villagePads.set(gateCount, pads)
  }
  for (const plot of pads) {
    const distance = Math.hypot(x - plot.x, z - plot.z)
    if (distance > 3.75) continue
    height = THREE.MathUtils.lerp(height, plot.height, 1 - THREE.MathUtils.smoothstep(distance, 2.23 * plot.scale, 3.75))
  }
  return height
}

export function createTerrain(gateCount: number) {
  const random = seededRandom(328)
  const positions: number[] = []
  const colors: number[] = []
  const normal = new THREE.Vector3()
  const edgeA = new THREE.Vector3()
  const edgeB = new THREE.Vector3()

  const rings = Array.from({ length: shellRings + 1 }, (_, ring) => Array.from({ length: shellSegments }, (_, slice) => {
    const last = ring === shellRings
    const radius = (ring + (last || ring === 0 ? 0 : (random() - 0.5) * 0.55)) / shellRings
    const angle = (slice + (last ? 0 : (random() - 0.5) * 0.57)) * Math.PI * 2 / shellSegments
    const x = Math.cos(angle) * radius * outline(angle) * islandRadius
    const z = Math.sin(angle) * radius * outline(angle) * islandRadius
    return new THREE.Vector3(x, terrainHeight(x, z, gateCount), z)
  }))

  const color = new THREE.Color()
  function face(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, kind: 'snow' | 'rim' | 'cliff') {
    normal.crossVectors(edgeA.subVectors(b, a), edgeB.subVectors(c, a)).normalize()
    const variation = random()
    const slope = 1 - Math.abs(normal.y)
    const height = (a.y + b.y + c.y) / 3
    const x = (a.x + b.x + c.x) / 3
    const z = (a.z + b.z + c.z) / 3

    if (kind === 'snow') {
      const ridges = (Math.sin(x * 0.59 + z * 0.46) + 1) * 0.5
      const rocky = height > 9.2 && (slope + variation * 0.17 + ridges * 0.17 > 0.47)
      color.copy(snow).lerp(blueSnow, 0.16 + variation * 0.52)
      if (rocky) color.lerp(granite, 0.62 + variation * 0.3)
      for (const slope of ['slalom', 'childhood'] as const) {
        const p = trailProgress(slope, z)
        if (p < 0 || p > 1) continue
        const point = lanePoint(slope, p, gateCount)
        const width = slope === 'slalom' ? 3.15 : 2.14
        const onPiste = 1 - THREE.MathUtils.smoothstep(Math.abs(x - point.x), width - 0.45, width + 0.12)
        color.lerp(snow, onPiste * 0.92)
      }
    } else {
      color.copy(cliff).lerp(kind === 'rim' ? blueSnow : granite, 0.1 + variation * (kind === 'rim' ? 0.65 : 0.49))
    }
    for (const point of [a, b, c]) {
      positions.push(point.x, point.y, point.z)
      colors.push(color.r, color.g, color.b)
    }
  }

  for (let ring = 1; ring <= shellRings; ring++) {
    const inner = rings[ring - 1]
    const outer = rings[ring]
    for (let i = 0; i < shellSegments; i++) {
      const next = (i + 1) % shellSegments
      face(inner[i], outer[next], outer[i], 'snow')
      if (ring > 1) face(inner[i], inner[next], outer[next], 'snow')
    }
  }

  const rim = rings[shellRings]
  const stoneRings = [rim, ...[0, 1, 2, 3].map(layer => rim.map((point, index) => {
    const scale = [1.005, 0.977, 0.86, 0.38][layer] + (random() - 0.5) * (layer < 2 ? 0.018 : 0.065)
    const depth = [-0.8, -3.2, -6.6, -9.2][layer]
    const twist = Math.sin(index * 0.23 + layer) * layer * 0.38
    const height = (random() - 0.5) * (layer + 1) * 1.38
    return new THREE.Vector3(point.x * scale + twist, depth + height, point.z * scale)
  }))]
  for (let ring = 1; ring < stoneRings.length; ring++) {
    const upper = stoneRings[ring - 1]
    const lower = stoneRings[ring]
    for (let i = 0; i < shellSegments; i++) {
      const next = (i + 1) % shellSegments
      const kind = ring === 1 && random() > 0.23 ? 'rim' : 'cliff'
      face(upper[i], upper[next], lower[i], kind)
      face(upper[next], lower[next], lower[i], kind)
    }
  }

  const base = stoneRings[stoneRings.length - 1]
  const center = new THREE.Vector3(0, -10.6, 0)
  for (let i = 0; i < shellSegments; i++) face(center, base[i], base[(i + 1) % shellSegments], 'cliff')

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: THREE.DoubleSide }))
}
