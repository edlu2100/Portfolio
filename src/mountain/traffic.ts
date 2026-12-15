import * as THREE from 'three'
import { loadModel } from './assets'
import { roadHeight, roadPoint } from './routes'

export const bikeLane = -0.83
export function createTraffic(signal: AbortSignal) {
  const group = new THREE.Group()
  const shape = new THREE.BoxGeometry(1, 1, 1)
  const palette = new Map<string, THREE.MeshStandardMaterial>()
  function box(parent: THREE.Group, color: string, position: number[], scale: number[]) {
    let material = palette.get(color)
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color, roughness: 0.77 })
      palette.set(color, material)
    }
    const mesh = new THREE.Mesh(shape, material)
    mesh.position.fromArray(position)
    mesh.scale.fromArray(scale)
    parent.add(mesh)
    return mesh
  }
  const car = new THREE.Group()
  group.add(car)
  box(car, '#a84742', [0, 0.33, 0], [1.32, 0.42, 2.45])
  box(car, '#ba554b', [0, 0.62, 0.64], [1.25, 0.18, 1.01])
  box(car, '#365367', [0, 0.72, -0.27], [1.08, 0.52, 1.33]).rotation.x = 0.075
  box(car, '#b6544b', [0, 1.002, -0.31], [1.13, 0.075, 1.08])
  box(car, '#344654', [0, 0.27, 1.184], [1.28, 0.178, 0.15])
  box(car, '#344654', [0, 0.27, -1.184], [1.28, 0.178, 0.15])
  for (const x of [-0.46, 0.46]) {
    box(car, '#ffe4ab', [x, 0.47, 1.228], [0.26, 0.137, 0.042])
    box(car, '#d45355', [x, 0.48, -1.235], [0.24, 0.127, 0.044])
  }
  const lamps = palette.get('#ffe4ab')!
  lamps.emissive.set('#ffdd9e')
  const wheels = new THREE.CylinderGeometry(0.253, 0.253, 0.15, 11)
  const rubber = new THREE.MeshStandardMaterial({ color: '#28313a' })
  const hubs = new THREE.MeshStandardMaterial({ color: '#97a7b2', roughness: 0.55 })
  const hubShape = new THREE.CylinderGeometry(0.12, 0.12, 0.165, 9)
  for (const x of [-0.642, 0.642]) for (const z of [-0.75, 0.76]) {
    for (const [geometry, material] of [[wheels, rubber], [hubShape, hubs]] as const) {
      const wheel = new THREE.Mesh(geometry, material)
      wheel.rotation.z = Math.PI / 2
      wheel.position.set(x, 0.249, z)
      car.add(wheel)
    }
  }
  const headlight = new THREE.SpotLight('#ffe3b5', 71, 22, 0.37, 0.65, 1.45)
  headlight.position.set(0, 0.48, 1.35)
  headlight.target.position.set(0, 0, 17)
  headlight.visible = false
  car.add(headlight, headlight.target)

  const plane = new THREE.Group()
  group.add(plane)
  let propeller: THREE.AnimationMixer | undefined
  void loadModel('/berget-corsair/scene.gltf', signal).then(model => {
    if (!model) return
    const modelHolder = new THREE.Group()
    modelHolder.scale.setScalar(0.43)
    modelHolder.rotation.y = Math.PI
    modelHolder.add(model.scene)
    plane.add(modelHolder)
    const spin = model.animations.find(clip => clip.name === 'helice')
    if (spin) {
      propeller = new THREE.AnimationMixer(model.scene)
      propeller.clipAction(spin).play()
    }
  })

  function update(time: number, dark: boolean, dt: number) {
    const progress = 0.59 - time * 0.025
    const position = roadPoint(progress, -bikeLane)
    const ahead = roadPoint(progress - 0.016, -bikeLane)
    car.position.set(position.x, roadHeight(progress), position.z)
    car.rotation.y = Math.atan2(ahead.x - position.x, ahead.z - position.z)
    headlight.visible = dark
    lamps.emissiveIntensity = dark ? 2.05 : 0
    const phase = ((time + 6) % 40) / 17
    plane.visible = phase < 1
    if (plane.visible) {
      propeller?.update(dt)
      plane.position.set(-80 + 159 * phase, 29 + Math.sin(Math.PI * phase) * 2.7, -39 - 20 * phase)
      plane.rotation.set(0, 1.697, Math.sin(Math.PI * phase) * -0.105)
    }
  }
  return { group, update }
}
