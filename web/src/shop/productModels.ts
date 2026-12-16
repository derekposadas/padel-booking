// Modelos 3D de los productos de la tienda, construidos con código (three.js puro, sin React):
// así sirven igual para el visor que se puede girar, para las miniaturas del catálogo y para el
// expositor de palas de la tienda dentro de la maqueta del club.
//
// Medidas reales en metros: una pala mide 45,5 cm de largo y 26 cm de ancho.
import * as THREE from 'three'
import type { ProductModel } from '../api/types'

export interface ModelSpec {
  model: ProductModel
  color: string
  variant: string | null
}

const BLACK = '#15181d'
const LIME = '#d4f53c'

function standard(color: string, roughness = 0.5, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

/* ------------------------------------------------------------------ */
/* Pala                                                                */
/* ------------------------------------------------------------------ */

const HEAD_WIDTH = 0.26
const HEAD_HEIGHT = 0.29

/**
 * Contorno de la cabeza de la pala según su forma: redonda (control), lágrima (polivalente) o
 * diamante (potencia). El origen está en la base de la cabeza, donde empieza el puente.
 */
export function paddleOutline(variant: string | null): THREE.Shape {
  const w = HEAD_WIDTH / 2
  const h = HEAD_HEIGHT
  const shape = new THREE.Shape()
  shape.moveTo(-0.035, 0)
  if (variant === 'DIAMOND') {
    // Más ancha arriba y con la punta marcada
    shape.bezierCurveTo(-w * 0.85, h * 0.22, -w, h * 0.55, -w * 0.92, h * 0.72)
    shape.bezierCurveTo(-w * 0.75, h * 0.9, -w * 0.3, h, 0, h)
    shape.bezierCurveTo(w * 0.3, h, w * 0.75, h * 0.9, w * 0.92, h * 0.72)
    shape.bezierCurveTo(w, h * 0.55, w * 0.85, h * 0.22, 0.035, 0)
  } else if (variant === 'TEARDROP') {
    shape.bezierCurveTo(-w * 0.9, h * 0.15, -w, h * 0.5, -w * 0.97, h * 0.68)
    shape.bezierCurveTo(-w * 0.9, h * 0.95, -w * 0.4, h, 0, h)
    shape.bezierCurveTo(w * 0.4, h, w * 0.9, h * 0.95, w * 0.97, h * 0.68)
    shape.bezierCurveTo(w, h * 0.5, w * 0.9, h * 0.15, 0.035, 0)
  } else {
    // Redonda: el punto más ancho, a media altura
    shape.bezierCurveTo(-w * 0.95, h * 0.05, -w, h * 0.35, -w, h * 0.55)
    shape.bezierCurveTo(-w, h * 0.85, -w * 0.55, h, 0, h)
    shape.bezierCurveTo(w * 0.55, h, w, h * 0.85, w, h * 0.55)
    shape.bezierCurveTo(w, h * 0.35, w * 0.95, h * 0.05, 0.035, 0)
  }
  shape.closePath()
  return shape
}

function insidePolygon(x: number, y: number, polygon: THREE.Vector2[]) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]
    const b = polygon[j]
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** Cabeza de la pala con su retícula de agujeros y el hueco del puente. */
export function paddleHeadGeometry(variant: string | null, withHoles = true) {
  const shape = paddleOutline(variant)
  const outline = shape.getPoints(48)
  if (withHoles) {
    // Retícula de agujeros de 13 mm, separados del borde
    const spacing = 0.026
    for (let y = HEAD_HEIGHT * 0.3; y < HEAD_HEIGHT - 0.03; y += spacing) {
      const offset = Math.round(y / spacing) % 2 ? spacing / 2 : 0
      for (let x = -HEAD_WIDTH / 2 + offset; x < HEAD_WIDTH / 2; x += spacing) {
        const clear = [
          [x - 0.026, y],
          [x + 0.026, y],
          [x, y - 0.026],
          [x, y + 0.026],
        ].every(([px, py]) => insidePolygon(px, py, outline))
        if (!clear) continue
        const hole = new THREE.Path()
        hole.absarc(x, y, 0.0065, 0, Math.PI * 2, true)
        shape.holes.push(hole)
      }
    }
  }
  // Hueco triangular del puente, típico de las palas de pádel
  const bridge = new THREE.Path()
  bridge.moveTo(0, 0.025)
  bridge.lineTo(-0.028, 0.072)
  bridge.quadraticCurveTo(0, 0.09, 0.028, 0.072)
  bridge.closePath()
  shape.holes.push(bridge)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 18,
  })
  geometry.translate(0, 0, -0.015)
  return geometry
}

/** Textura de la cara de la pala: color del modelo con una franja y el logo del club. */
function paddleFaceTexture(color: string) {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = color
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  ctx.beginPath()
  ctx.moveTo(0, size * 0.62)
  ctx.lineTo(size, size * 0.38)
  ctx.lineTo(size, size * 0.5)
  ctx.lineTo(0, size * 0.74)
  ctx.fill()
  ctx.fillStyle = color === LIME ? BLACK : LIME
  ctx.font = `900 ${size * 0.11}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.fillText('PADEL', size / 2, size * 0.32)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function buildPaddle(color: string, variant: string | null) {
  const group = new THREE.Group()
  const headGeometry = paddleHeadGeometry(variant)
  // Las UV de una extrusión van en metros: se reescalan a la cabeza para que la textura la cubra
  headGeometry.computeBoundingBox()
  const box = headGeometry.boundingBox!
  const uv = headGeometry.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) - box.min.x) / (box.max.x - box.min.x), (uv.getY(i) - box.min.y) / (box.max.y - box.min.y))
  }
  const face = new THREE.MeshPhysicalMaterial({
    map: paddleFaceTexture(color),
    roughness: 0.35,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
  })
  const frame = standard(BLACK, 0.4, 0.3)
  const head = new THREE.Mesh(headGeometry, [face, frame])
  head.position.y = 0.165
  group.add(head)

  // Cuello y empuñadura con su grip enrollado y el cordón de seguridad
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.05, 20), frame)
  neck.position.y = 0.14
  group.add(neck)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.13, 20), standard('#f4f6f8', 0.8))
  handle.position.y = 0.05
  group.add(handle)
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0016, 6, 24), standard('#c9ced4', 0.8))
    ring.rotation.x = Math.PI / 2 + 0.25
    ring.position.y = -0.005 + i * 0.021
    group.add(ring)
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.021, 0.014, 20), frame)
  cap.position.y = -0.02
  group.add(cap)
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.003, 6, 24, Math.PI * 1.4), standard(color, 0.7))
  cord.position.set(0, -0.05, 0)
  cord.rotation.z = Math.PI * 0.8
  group.add(cord)

  group.position.y = -0.23
  return group
}

/* ------------------------------------------------------------------ */
/* Bote de pelotas                                                     */
/* ------------------------------------------------------------------ */

function feltTexture(color: string) {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = color
  ctx.fillRect(0, 0, size, size)
  // Costura blanca de la pelota
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(0, size * 0.3)
  ctx.bezierCurveTo(size * 0.3, size * 0.05, size * 0.2, size * 0.95, size * 0.5, size * 0.7)
  ctx.bezierCurveTo(size * 0.8, size * 0.45, size * 0.7, size * 0.05, size, size * 0.3)
  ctx.stroke()
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function buildBalls(color: string) {
  const group = new THREE.Group()
  const ball = new THREE.MeshStandardMaterial({ map: feltTexture(color), roughness: 1 })
  for (let i = 0; i < 3; i++) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.033, 32, 24), ball)
    mesh.position.y = -0.068 + i * 0.068
    mesh.rotation.set(i, i * 2, 0)
    group.add(mesh)
  }
  // Bote de plástico transparente con tapa y etiqueta
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.037, 0.037, 0.21, 40, 1, true),
    new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
  )
  group.add(tube)
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.022, 40), standard(BLACK, 0.4))
  lid.position.y = 0.115
  group.add(lid)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.036, 0.012, 40), standard(BLACK, 0.4))
  base.position.y = -0.11
  group.add(base)
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.0375, 0.05, 40, 1, true, 0, Math.PI * 1.2), standard(LIME, 0.6))
  label.position.y = -0.01
  group.add(label)
  return group
}

/* ------------------------------------------------------------------ */
/* Paletero                                                            */
/* ------------------------------------------------------------------ */

function buildBag(color: string) {
  const group = new THREE.Group()
  // Cuerpo acolchado con forma de pala grande (perfil redondeado, extruido y biselado)
  const shape = new THREE.Shape()
  const w = 0.17
  const h = 0.34
  shape.moveTo(-w, -h / 2)
  shape.lineTo(w, -h / 2)
  shape.quadraticCurveTo(w + 0.05, -h / 2, w + 0.05, -h / 2 + 0.05)
  shape.lineTo(w + 0.05, h * 0.15)
  shape.bezierCurveTo(w + 0.05, h * 0.55, w * 0.6, h / 2 + 0.03, 0, h / 2 + 0.03)
  shape.bezierCurveTo(-w * 0.6, h / 2 + 0.03, -w - 0.05, h * 0.55, -w - 0.05, h * 0.15)
  shape.lineTo(-w - 0.05, -h / 2 + 0.05)
  shape.quadraticCurveTo(-w - 0.05, -h / 2, -w, -h / 2)
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 5, curveSegments: 24 }),
    standard(color, 0.75),
  )
  body.position.z = -0.06
  group.add(body)
  // Franja lateral, cremallera, asas y bolsillo térmico
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.006, 8, 64, Math.PI), standard(LIME, 0.5))
  band.scale.set(1.08, 1.02, 1)
  band.position.y = -0.005
  band.position.z = 0.096
  group.add(band)
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.03), standard('#c9ced4', 0.35, 0.6))
  pocket.position.set(0, -0.09, 0.1)
  group.add(pocket)
  for (const z of [-0.02, 0.02]) {
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 8, 24, Math.PI), standard(BLACK, 0.6))
    strap.position.set(0, h / 2 + 0.05, z)
    group.add(strap)
  }
  return group
}

/* ------------------------------------------------------------------ */
/* Overgrips y muñequeras                                              */
/* ------------------------------------------------------------------ */

function buildGrips(color: string) {
  const group = new THREE.Group()
  const colors = [color, LIME, '#2463c2']
  colors.forEach((c, i) => {
    // Cada overgrip, enrollado sobre sí mismo
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 28), standard(c, 0.9))
    roll.rotation.z = Math.PI / 2
    roll.position.set(0, -0.05 + i * 0.05, 0)
    group.add(roll)
    for (let k = -2; k <= 2; k++) {
      const turn = new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0015, 6, 28), standard('#ffffff', 0.9))
      turn.rotation.y = Math.PI / 2 + 0.2
      turn.position.set(k * 0.02, -0.05 + i * 0.05, 0)
      group.add(turn)
    }
  })
  // Cartón del pack
  const card = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.005), standard(BLACK, 0.6))
  card.position.z = -0.026
  group.add(card)
  return group
}

function buildWristbands(color: string) {
  const group = new THREE.Group()
  ;[-0.045, 0.045].forEach((x, i) => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.016, 20, 48), standard(color, 1))
    band.scale.z = 2.4
    band.position.set(x, 0, 0)
    band.rotation.y = i ? 0.5 : -0.5
    group.add(band)
    const logo = new THREE.Mesh(new THREE.TorusGeometry(0.0545, 0.002, 6, 48, 0.9), standard(BLACK, 0.5))
    logo.position.copy(band.position)
    logo.rotation.copy(band.rotation)
    logo.rotation.z = 1.1
    group.add(logo)
  })
  return group
}

/** Construye el modelo 3D de un producto, centrado y de unos 40 cm de alto como mucho. */
export function buildProductModel(spec: ModelSpec): THREE.Group {
  switch (spec.model) {
    case 'PADDLE':
      return buildPaddle(spec.color, spec.variant)
    case 'BALLS':
      return buildBalls(spec.color)
    case 'BAG':
      return buildBag(spec.color)
    case 'GRIP':
      return buildGrips(spec.color)
    case 'WRISTBAND':
      return buildWristbands(spec.color)
  }
}

/** Libera la memoria de la tarjeta gráfica de un modelo que ya no se usa. */
export function disposeModel(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of list) {
      const map = (material as THREE.MeshStandardMaterial).map
      map?.dispose()
      material.dispose()
    }
  })
}
