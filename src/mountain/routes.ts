export type Slope = 'childhood' | 'slalom'
export type Landmark = 'slalom' | 'future' | 'lift' | 'studio' | 'workshop' | 'mine'
export const landmarks: Landmark[] = ['lift', 'slalom', 'future', 'studio', 'workshop', 'mine']

export const liftBottom = { x: -7.5, z: 20.7 }
export const boarding = { x: liftBottom.x - 1.15, z: liftBottom.z + 0.22, height: 3.2 }
export const boardingQueue = { x: boarding.x - 1.1, z: liftBottom.z - 0.08 }
export const liftTop = { x: -7.6, z: -13.1 }
export const studioPoint = { x: 14.5, z: 21.2 }
export const studioFacing = 0.23
export const minePoint = { x: 12.1, z: -19.8 }
export const futurePoint = { x: 17.45, z: 0.26 }
export const bikeStart = 0.17
export const fullTurn = Math.PI * 2
export const roadWidth = 3.35
export const skiSpacing = 0.36
export const groomedRise = 0.045
export const finishCabin = { x: -12, z: 22.2 }
export const landingHeight = 17.65
export const summitLodge = { x: liftTop.x - 5.15, z: liftTop.z - 0.15, height: 18.4, scale: 0.92, turn: 0.3 }
export const summitDeck = { x: liftTop.x - 0.35, z: liftTop.z - 0.12, height: 18.51, width: 4.55, depth: 4.62 }
const avalancheCorners = [[8.9, -1.6], [12.0, 5.2], [19, 9.2], [26.9, 7.3], [29.5, 1.1], [29.8, -9.3], [24.7, -13.1]]
export const avalanchePosts = avalancheCorners.flatMap(([x, z], index) => {
  const next = avalancheCorners[index + 1]
  if (!next) return [{ x, z }]
  const steps = Math.ceil(Math.hypot(next[0] - x, next[1] - z) / 0.95)
  return Array.from({ length: steps }, (_, step) => ({ x: x + (next[0] - x) * step / steps, z: z + (next[1] - z) * step / steps }))
})


export function seededRandom(seed: number) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function clamp(value: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value))
}

function ease(value: number) {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}

export function roadPoint(progress: number, offset = 0) {
  const angle = progress * fullTurn
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const radius = 35.8 + Math.sin(angle * 3 + 0.1) * 2.04 + Math.sin(angle * 5 + 0.7) * 0.79
  if (!offset) return { x: cos * radius, z: sin * radius }
  const change = Math.cos(angle * 3 + 0.1) * 6.12 + Math.cos(angle * 5 + 0.7) * 3.95
  const dx = change * cos - radius * sin
  const dz = change * sin + radius * cos
  const length = Math.hypot(dx, dz)
  return { x: cos * radius + dz / length * offset, z: sin * radius - dx / length * offset }
}

export function roadHeight(progress: number) {
  const angle = progress * fullTurn
  return 2.65 + Math.sin(angle * 2 + 0.55) * 0.21 + Math.cos(angle * 3) * 0.105
}

export function distanceToRoad(x: number, z: number) {
  const angle = Math.atan2(z, x) / fullTurn
  let closest = Infinity
  let start = roadPoint(angle - 0.04)
  for (let i = 1; i <= 16; i++) {
    const end = roadPoint(angle - 0.04 + i * 0.005)
    const dx = end.x - start.x
    const dz = end.z - start.z
    const t = clamp(((x - start.x) * dx + (z - start.z) * dz) / (dx * dx + dz * dz))
    closest = Math.min(closest, Math.hypot(x - start.x - t * dx, z - start.z - t * dz))
    start = end
  }
  return closest
}

export function placeBesideRoad(x: number, z: number, clearance: number) {
  if (distanceToRoad(x, z) >= clearance) return { x, z }
  const angle = Math.atan2(z, x) / fullTurn
  const center = roadPoint(angle)
  const side = Math.hypot(x, z) < Math.hypot(center.x, center.z) ? -1 : 1
  return roadPoint(angle, side * (clearance + 0.18))
}

const finishZ = 25.3
const slalomLength = finishZ + 8

const outsideEast = roadPoint(-0.035, 4.7)
const outsideNorthEast = roadPoint(-0.113, 4.8)
const outsideWest = roadPoint(0.453, 4.1)
const outsideSouth = roadPoint(0.155, 4.55)
export const villagePlots = [
  [8.4, 25.8, 1.16, -0.18], [studioPoint.x, studioPoint.z, 1.16, studioFacing], [21.1, 28, 0.93, 0.35],
  [22.1, 18.4, 1.1, 0.48],
  [-9.7, -27.6, 1.24, 2.72], [-15.5, -24.7, 0.98, 3.04], [-19.9, -20.6, 1.1, 3.48],
  [-4.3, -26.9, 0.96, 3.23], [1.5, -29, 0.87, 3.38], [6.8, -24.1, 1.09, 3.05],
  [outsideNorthEast.x, outsideNorthEast.z, 0.91, -0.65], [outsideEast.x, outsideEast.z, 0.86, -1.35], [-24.8, 14, 0.84, -0.94],
  [outsideWest.x, outsideWest.z, 0.84, 1.45], [outsideSouth.x, outsideSouth.z, 0.82, -2.52],
].map(([x, z, scale, turn]) => ({ ...placeBesideRoad(x, z, roadWidth / 2 + scale * 2.15 + 0.31), scale, turn }))

export function slopePoint(slope: Slope, progress: number, _gateCount: number) {
  const p = clamp(progress)
  if (slope === 'childhood') {
    return { x: -14.1 - 2.1 * Math.sin(p * Math.PI) + p * 1.9, z: 3.7 + 16.1 * p }
  }
  const turn = ease((p - 0.33) / 0.54)
  return { x: 3.25 + 0.6 * p - 4.65 * turn, z: -8 + slalomLength * p }
}

export function trailProgress(slope: Slope, z: number) {
  return slope === 'childhood' ? (z - 3.7) / 16.1 : (z + 8) / slalomLength
}

export function slopeHeight(slope: Slope, progress: number) {
  const p = clamp(progress)
  return slope === 'childhood'
    ? 3.05 + 4.65 * (1 - 0.55 * p - 0.45 * ease(p))
    : 2.95 + 13.3 * (1 - ease(Math.min(1, p / 0.96)))
}

export function lanePoint(slope: Slope, progress: number, gateCount: number, offset = 0) {
  const point = slopePoint(slope, progress, gateCount)
  const before = slopePoint(slope, progress - 0.0015, gateCount)
  const after = slopePoint(slope, progress + 0.0015, gateCount)
  const dx = after.x - before.x
  const dz = after.z - before.z
  const length = Math.hypot(dx, dz) || 1
  const x = point.x + dz / length * offset
  const z = point.z - dx / length * offset
  return { x, z, y: slopeHeight(slope, trailProgress(slope, z)) + groomedRise, dx: dx / length, dz: dz / length }
}

const gateStart = 0.1
const gateSpan = 0.72
const gateStride = (count: number) => gateSpan / Math.max(1, count - 1)

function racingCenter(progress: number, count: number) {
  const p = clamp(progress)
  const spine = slopePoint('slalom', p, count)
  const stride = gateStride(count)
  const last = gateStart + stride * (count - 1)
  const entrance = ease((p - (gateStart - stride * 0.9)) / (stride * 0.9))
  const exit = ease(((last + stride * 0.95) - p) / (stride * 0.95))
  // Looking downhill (+z), world -x is the skier's right.
  const carve = -1.91 * Math.cos(Math.PI * (p - gateStart) / stride) * entrance * exit
  return { ...spine, x: spine.x + carve }
}

export function racingPoint(progress: number, count: number, offset = 0) {
  const center = racingCenter(progress, count)
  const before = racingCenter(progress - 0.0015, count)
  const after = racingCenter(progress + 0.0015, count)
  const dx = after.x - before.x
  const dz = after.z - before.z
  const length = Math.hypot(dx, dz) || 1
  const x = center.x + dz / length * offset
  const z = center.z - dx / length * offset
  return { x, z, y: slopeHeight('slalom', trailProgress('slalom', z)) + groomedRise, dx: dx / length, dz: dz / length }
}

export function approachPoint(progress: number, offset = 0) {
  const p = clamp(progress)
  const q = 1 - p
  const x = q ** 3 * (liftTop.x + 0.8) + 3 * q * q * p * -4.8 + (3 * q * p * p + p ** 3) * 3.25
  const z = q ** 3 * (liftTop.z + 1.05) + 3 * q * q * p * -12.0 + 3 * q * p * p * -11.15 + p ** 3 * -8
  const dx = 3 * q * q * (-4.8 - liftTop.x - 0.8) + 6 * q * p * (3.25 + 4.8)
  const dz = 3 * q * q * (-12 - liftTop.z - 1.05) + 6 * q * p * 0.85 + 3 * p * p * 3.15
  const length = Math.hypot(dx, dz)
  return { x: x + dz / length * offset, z: z - dx / length * offset, y: landingHeight + (slopeHeight('slalom', 0) - landingHeight) * p + groomedRise, dx: dx / length, dz: dz / length }
}

export const approachSamples = Array.from({ length: 37 }, (_, index) => approachPoint(index / 36))

export function liftReturnPoint(progress: number, offset = 0) {
  const p = clamp(progress)
  const q = 1 - p
  const start = slopePoint('slalom', 1, 0)
  const end = boardingQueue
  const ax = -4.85, az = 25.85
  const bx = end.x - 0.14, bz = 24.24
  const x = q ** 3 * start.x + 3 * q * q * p * ax + 3 * q * p * p * bx + p ** 3 * end.x
  const z = q ** 3 * start.z + 3 * q * q * p * az + 3 * q * p * p * bz + p ** 3 * end.z
  const dx = 3 * q * q * (ax - start.x) + 6 * q * p * (bx - ax) + 3 * p * p * (end.x - bx)
  const dz = 3 * q * q * (az - start.z) + 6 * q * p * (bz - az) + 3 * p * p * (end.z - bz)
  const length = Math.hypot(dx, dz)
  return { x: x + dz / length * offset, z: z - dx / length * offset, y: 2.95 + (boarding.height - 2.95) * p + groomedRise, dx: dx / length, dz: dz / length }
}

export const liftReturnSamples = Array.from({ length: 29 }, (_, index) => liftReturnPoint(index / 28))

export function slalomGates(count: number) {
  const stride = gateStride(count)
  const approach = Math.min(0.060, stride * 0.65)
  return Array.from({ length: count }, (_, index) => {
    const progress = gateStart + stride * index
    const point = slopePoint('slalom', progress, count)
    const color = index % 2 === 0 ? 'red' : 'blue'
    const side = color === 'red' ? -1 : 1
    return { progress, stop: progress - approach, x: point.x + side * 0.27, z: point.z, side, color } as const
  })
}
