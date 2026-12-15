import { AnimationMixer, Box3, BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { loadModel } from './assets'

export function createWildlife(ground: (x: number, z: number) => number, signal: AbortSignal) {
  const group = new Group()
  const rounded = new IcosahedronGeometry(1, 1)
  const beam = new CylinderGeometry(1, 1, 1, 6)
  const block = new BoxGeometry()
  const limbAxis = new Vector3(0, 1, 0)
  const direction = new Vector3()
  let mixer: AnimationMixer | undefined
  let lastTime = 0
  const animals = [
    { moose: true, x: -23, z: -5.3, rx: 2.0, rz: 3.2, phase: 1 },
    { moose: false, x: 18.4, z: 12.6, rx: 3, rz: 2.5, phase: 2.7 },
    { moose: false, x: 21.7, z: 10.1, rx: 2.8, rz: 1.9, phase: 4.1 },
  ].map(({ moose, x, z, rx, rz, phase }) => {
    const body = new Group()
    group.add(body)
    const terrain = Array.from({ length: 49 }, (_, index) => {
      const path = index / 48 * Math.PI * 2
      return ground(x + Math.cos(path) * rx, z + Math.sin(path) * rz)
    })
    if (moose) {
      void loadModel('/animundo-moose.glb', signal).then(model => {
        if (!model) return
        const base = new Box3().setFromObject(model.scene)
        model.scene.position.y -= base.min.y
        body.add(model.scene)
        const walk = model.animations.find(clip => clip.name === 'walk')
        if (walk) {
          mixer = new AnimationMixer(model.scene)
          mixer.clipAction(walk).setEffectiveTimeScale(0.82).play()
        }
      })
      return { body, x, z, rx, rz, phase, legs: [], terrain }
    }
    body.scale.setScalar(0.79)
    const coat = new MeshStandardMaterial({ color: '#7a7064', roughness: 0.95, flatShading: true })
    const cream = new MeshStandardMaterial({ color: '#c1ae92', roughness: 0.9, flatShading: true })
    const hoof = new MeshStandardMaterial({ color: '#372d2b', roughness: 1 })
    function ellipsoid(x: number, y: number, z: number, w: number, h: number, d: number, lighter = false) {
      const mesh = new Mesh(rounded, lighter ? cream : coat)
      mesh.position.set(x, y, z)
      mesh.scale.set(w, h, d)
      body.add(mesh)
      return mesh
    }
    function antler(from: [number, number, number], to: [number, number, number], radius: number) {
      const mesh = new Mesh(beam, cream)
      const end = new Vector3(...to)
      const root = new Vector3(...from)
      direction.subVectors(end, root)
      mesh.position.copy(root).lerp(end, 0.5)
      mesh.scale.set(radius, direction.length(), radius)
      mesh.quaternion.setFromUnitVectors(limbAxis, direction.normalize())
      body.add(mesh)
    }
    ellipsoid(0, 1.08, -0.11, 0.31, 0.36, 0.70)
    ellipsoid(0, 1.20, 0.33, 0.33, 0.47, 0.38, true)
    ellipsoid(0, 1.45, 0.53, 0.19, 0.45, 0.21, true).rotation.x = 0.38
    ellipsoid(0, 1.68, 0.72, 0.22, 0.22, 0.36)
    ellipsoid(0, 1.58, 0.93, 0.163, 0.132, 0.24, true)
    ellipsoid(0, 1.14, -0.75, 0.13, 0.14, 0.18, true)
    const legs = [-1, 1].flatMap(side => [-1, 1].map(end => {
      const pivot = new Group()
      pivot.position.set(side * 0.195, 0.88, end * 0.42 - 0.075)
      const upper = new Mesh(beam, coat)
      upper.scale.set(0.075, 0.48, 0.075)
      upper.position.y = -0.21
      const lower = new Mesh(beam, cream)
      lower.scale.set(0.049, 0.43, 0.049)
      lower.position.set(0, -0.64, -0.04 * end)
      const foot = new Mesh(block, hoof)
      foot.scale.set(0.11, 0.085, 0.16)
      foot.position.set(0, -0.84, 0.028)
      pivot.add(upper, lower, foot)
      body.add(pivot)
      return { pivot, side, end }
    }))
    for (const side of [-1, 1]) {
      ellipsoid(side * 0.199, 1.76, 0.61, 0.23, 0.085, 0.11, true).rotation.z = side * 0.49
      const eye = new Mesh(rounded, hoof)
      eye.scale.setScalar(0.032)
      eye.position.set(side * 0.193, 1.714, 0.79)
      body.add(eye)
      const antlerEnd: [number, number, number] = [side * 0.32, 2.15, 0.48]
      antler([side * 0.115, 1.78, 0.64], antlerEnd, 0.038)
      for (let branch = 0; branch < 3; branch++) {
        const height = 0.16 + branch * 0.065
        antler(antlerEnd, [side * (0.26 + branch * 0.13), 2.12 + height, 0.38 + branch * 0.18], 0.023)
      }
    }
    return { body, x, z, rx, rz, phase, legs, terrain }
  })

  function update(seconds: number) {
    mixer?.update(Math.max(0, seconds - lastTime))
    lastTime = seconds
    for (const { body, x, z, rx, rz, phase, legs, terrain } of animals) {
      const path = seconds * 0.16 + phase
      const px = x + Math.cos(path) * rx
      const pz = z + Math.sin(path) * rz
      const sample = path % (Math.PI * 2) / (Math.PI * 2) * 48
      const index = Math.floor(sample)
      const y = terrain[index] + (sample - index) * (terrain[index + 1] - terrain[index])
      body.position.set(px, y + 0.014 + Math.cos(seconds * 5 + phase) * 0.028, pz)
      body.rotation.y = Math.atan2(-rx * Math.sin(path), rz * Math.cos(path))
      for (const { pivot, side, end } of legs) pivot.rotation.x = Math.sin(seconds * 4.5 + phase) * side * end * 0.27
    }
  }

  update(0)
  return { group, update }
}
