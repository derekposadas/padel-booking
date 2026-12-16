// Miniaturas 3D del catálogo: un único renderizador fuera de pantalla dibuja cada producto una
// vez y lo guarda como imagen. Así el catálogo enseña los modelos de verdad sin tener un lienzo
// WebGL por tarjeta (los navegadores solo permiten unos pocos a la vez).
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { disposeModel, framedProductModel, type ModelSpec } from './productModels'

const SIZE = 256
const cache = new Map<string, string>()

const keyOf = (spec: ModelSpec) => [spec.model, spec.color, spec.accent, spec.variant, spec.brand, spec.name].join('|')

/**
 * Devuelve una imagen (data URL, fondo transparente) de cada modelo. Si no hay WebGL, devuelve un
 * mapa vacío. También la usa `scripts/render-product-images.mjs` para sacar las fotos de la app.
 */
export function renderThumbnails(specs: ModelSpec[], size = SIZE): Map<string, string> {
  const cacheKey = (spec: ModelSpec) => `${size}|${keyOf(spec)}`
  const pending = specs.filter((s) => !cache.has(cacheKey(s)))
  if (pending.length > 0) {
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    } catch {
      return new Map()
    }
    renderer.setSize(size, size)
    renderer.setPixelRatio(1)
    renderer.toneMapping = THREE.ACESFilmicToneMapping

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const room = new RoomEnvironment()
    const environment = pmrem.fromScene(room, 0.02).texture
    scene.environment = environment
    const key = new THREE.DirectionalLight('#ffffff', 1.6)
    key.position.set(1.5, 2, 2)
    scene.add(key)
    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 20)
    camera.position.set(0.35, 0.2, 1.15)
    camera.lookAt(0, 0, 0)

    for (const spec of pending) {
      const model = framedProductModel(spec)
      model.rotation.y = -0.5
      scene.add(model)
      renderer.render(scene, camera)
      cache.set(cacheKey(spec), renderer.domElement.toDataURL('image/png'))
      scene.remove(model)
      disposeModel(model)
    }

    environment.dispose()
    room.dispose()
    pmrem.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return new Map(specs.map((s) => [keyOf(s), cache.get(cacheKey(s))!]))
}

export { keyOf as thumbnailKey }
