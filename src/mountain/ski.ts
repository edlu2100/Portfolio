import { BufferGeometry, Float32BufferAttribute, Group, Mesh, DoubleSide, Matrix4, Vector3 } from 'three'
import { paintedPanel } from './interiors'
import { skiSpacing, type lanePoint } from './routes'

type RunPoint = ReturnType<typeof lanePoint>
export type SampleRun = (progress: number, offset: number) => RunPoint
const segments = 360

export function traceRun(sample: SampleRun) {
  const lengths = [0]
  let previous = sample(0, 0)
  for (let index = 1; index <= segments; index++) {
    const next = sample(index / segments, 0)
    lengths.push(lengths[index - 1] + Math.hypot(next.x - previous.x, next.z - previous.z))
    previous = next
  }
  const length = lengths[segments]

  function atDistance(progress: number, meters: number) {
    const station = progress * segments
    const index = Math.min(segments - 1, Math.floor(station))
    const start = lengths[index] + (lengths[index + 1] - lengths[index]) * (station - index)
    const desired = start + meters
    if (desired < 0) return { p: 0, beyond: desired }
    if (desired > length) return { p: 1, beyond: desired - length }
    let lower = 0
    let upper = segments
    while (upper - lower > 1) {
      const middle = Math.floor((upper + lower) / 2)
      if (lengths[middle] > desired) upper = middle
      else lower = middle
    }
    const fraction = (desired - lengths[lower]) / (lengths[upper] - lengths[lower])
    return { p: (lower + fraction) / segments, beyond: 0 }
  }

  function offsetAt(station: ReturnType<typeof atDistance>, offset: number) {
    const point = sample(station.p, offset)
    return { ...point, x: point.x + point.dx * station.beyond, z: point.z + point.dz * station.beyond }
  }

  return { sample, atDistance, offsetAt }
}

const design = [
  [-0.31, 0.052], [-0.26, 0.065], [-0.05, 0.061], [0.09, 0.056], [0.21, 0.057],
  [0.36, 0.058], [0.57, 0.060], [0.72, 0.066], [0.82, 0.069], [0.95, 0.070],
  [1.09, 0.069], [1.22, 0.062], [1.35, 0.036], [1.40, 0.01],
] as const

export function createSkis() {
  const group = new Group()
  const indices: number[] = []
  const uvs: number[] = []
  design.forEach(([meters], index) => {
    const v = (meters + 0.31) / 1.71
    uvs.push(1, v, 0, v)
    if (index) indices.push(index * 2 - 2, index * 2, index * 2 - 1, index * 2 - 1, index * 2, index * 2 + 1)
  })
  const material = paintedPanel(196, 1280, ctx => {
    ctx.fillStyle = '#181e2a'; ctx.fillRect(0, 0, 196, 1280)
    ctx.fillStyle = '#b22037'; ctx.fillRect(9, 0, 178, 1280)
    ctx.fillStyle = '#e53b4c'; ctx.fillRect(18, 0, 21, 1280)
    ctx.fillStyle = '#28303d'; ctx.fillRect(54, 877, 91, 158)
    ctx.fillStyle = '#f18b69'; ctx.fillRect(66, 904, 69, 13); ctx.fillRect(66, 995, 69, 13)
    ctx.fillStyle = '#202632'; ctx.fillRect(53, 203, 98, 545)
    ctx.save(); ctx.translate(103, 478); ctx.rotate(-Math.PI / 2)
    ctx.font = 'bold 77px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fd946d'; ctx.fillText('ATOMIC', 0, 0); ctx.restore()
    ctx.fillStyle = '#e76a57'; ctx.beginPath(); ctx.moveTo(98, 75); ctx.lineTo(129, 163); ctx.lineTo(67, 163); ctx.fill()
  })
  material.side = DoubleSide
  const geometry = new BufferGeometry()
  const vertices = design.flatMap(([meters, halfWidth]) => {
    const tip = Math.max(0, meters - 1.02) ** 2 * 0.53
    return [-halfWidth, tip, meters, halfWidth, tip, meters]
  })
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const boards = [-1, 1].map(side => {
    const ski = new Group()
    const base = geometry.clone()
    base.translate(0, -0.024, 0)
    const edge = material.clone()
    edge.map = null
    edge.color.set('#20242c')
    ski.add(new Mesh(base, edge), new Mesh(geometry, material))
    group.add(ski)
    return { side, ski }
  })
  const forward = new Vector3()
  const across = new Vector3()
  const up = new Vector3()
  const basis = new Matrix4()

  function update(run: ReturnType<typeof traceRun>, progress: number, offset: number) {
    const rear = run.offsetAt(run.atDistance(progress, -0.26), offset)
    const front = run.offsetAt(run.atDistance(progress, 0.98), offset)
    const current = run.sample(progress, offset)
    forward.set(front.x - rear.x, front.y - rear.y, front.z - rear.z).normalize()
    across.set(current.dz, 0, -current.dx).normalize()
    up.crossVectors(forward, across).normalize()
    across.crossVectors(up, forward).normalize()
    basis.makeBasis(across, up, forward)
    for (const { side, ski } of boards) {
      const skiOffset = offset + side * skiSpacing * 0.5
      const center = run.sample(progress, skiOffset)
      // Lift the whole ski over terrain crests while keeping its shape rigid.
      let y = center.y
      for (const distance of [-0.27, 0.35, 0.91, 1.23]) {
        const sample = run.offsetAt(run.atDistance(progress, distance), skiOffset)
        y = Math.max(y, sample.y - forward.y * distance - Math.max(0, distance - 1.02) ** 2 * 0.53)
      }
      ski.position.set(center.x, y + 0.052, center.z)
      ski.quaternion.setFromRotationMatrix(basis)
    }
  }

  return { group, update }
}
