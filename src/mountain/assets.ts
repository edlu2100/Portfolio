import { Mesh, Texture, type Object3D } from 'three'

export async function loadModel(url: string, signal: AbortSignal) {
  try {
    const [response, { GLTFLoader }] = await Promise.all([
      fetch(url, { signal }),
      import('three/addons/loaders/GLTFLoader.js'),
    ])
    if (!response.ok) return undefined
    const base = new URL('.', response.url || new URL(url, location.href)).href
    const model = await new GLTFLoader().parseAsync(await response.arrayBuffer(), base)
    if (!signal.aborted) return model
    disposeModel(model.scene)
  } catch { /* A missing room prop should not stop the rest of the scene. */ }
}

export function disposeModel(root: Object3D) {
  root.traverse(object => {
    if (!(object instanceof Mesh)) return
    object.geometry.dispose()
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      for (const property of Object.values(material)) if (property instanceof Texture) property.dispose()
      material.dispose()
    }
  })
}
