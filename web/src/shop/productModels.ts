// Modelos 3D de los productos de la tienda, construidos con código (three.js puro, sin React):
// sirven igual para el visor que se puede girar, para las miniaturas del catálogo y para el
// expositor de palas de la tienda dentro de la maqueta del club.
//
// Medidas reales en metros: una pala mide 45,5 cm de largo, 26 cm de ancho y 38 mm de grosor.
import * as THREE from 'three'
import type { ProductModel } from '../api/types'

export interface ModelSpec {
  model: ProductModel
  color: string
  /** Color secundario del diseño. */
  accent: string | null
  variant: string | null
  brand: string | null
  /** Nombre comercial (se imprime en la pala o en el envase). */
  name: string
}

const BLACK = '#15181d'
const LIME = '#d4f53c'
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif'

function standard(color: string, roughness = 0.5, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

function physical(params: THREE.MeshPhysicalMaterialParameters) {
  return new THREE.MeshPhysicalMaterial(params)
}

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void, color = true) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new THREE.CanvasTexture(canvas)
  if (color) texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** ¿Es un color claro? (para elegir texto oscuro o claro encima). */
function isLight(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return 0.299 * r + 0.587 * g + 0.114 * b > 160
}

/** Escribe un texto ajustando el tamaño para que quepa en el ancho dado. */
function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, size: number, weight = 900) {
  let s = size
  ctx.font = `${weight} ${s}px ${FONT}`
  while (ctx.measureText(text).width > maxWidth && s > 8) {
    s -= 2
    ctx.font = `${weight} ${s}px ${FONT}`
  }
  ctx.fillText(text, x, y)
}

/**
 * Reescala las UV de una geometría para que una textura cubra su caja (en el plano XY). La cara
 * de detrás va en espejo para que el texto se lea bien también por ese lado.
 */
function fitUv(geometry: THREE.BufferGeometry) {
  geometry.computeBoundingBox()
  geometry.computeVertexNormals()
  const box = geometry.boundingBox!
  const uv = geometry.attributes.uv
  const position = geometry.attributes.position
  const normal = geometry.attributes.normal
  for (let i = 0; i < uv.count; i++) {
    const u = (position.getX(i) - box.min.x) / (box.max.x - box.min.x)
    uv.setXY(i, normal.getZ(i) < -0.5 ? 1 - u : u, (position.getY(i) - box.min.y) / (box.max.y - box.min.y))
  }
  uv.needsUpdate = true
}

/** Tubo que sigue un contorno 2D (marco de la pala, cremallera del paletero…). */
function outlineTube(points: THREE.Vector2[], radius: number, z = 0, closed = true, segments = 200) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p.x, p.y, z)), closed)
  return new THREE.TubeGeometry(curve, segments, radius, 10, closed)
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

/**
 * Cabeza de la pala: la perforación ocupa la zona central (como en las palas reales, el borde y
 * la parte del puente van macizos) y el puente tiene su hueco triangular.
 */
export function paddleHeadGeometry(variant: string | null, withHoles = true) {
  const shape = paddleOutline(variant)
  const outline = shape.getPoints(64)
  if (withHoles) {
    const spacing = 0.022
    const margin = 0.028
    const cy = HEAD_HEIGHT * 0.6
    let row = 0
    for (let y = HEAD_HEIGHT * 0.3; y < HEAD_HEIGHT - margin; y += spacing * 0.87, row++) {
      const offset = row % 2 ? spacing / 2 : 0
      for (let x = -HEAD_WIDTH / 2 + offset; x < HEAD_WIDTH / 2; x += spacing) {
        // Zona perforada: un óvalo centrado en la cara
        const inOval = (x / (HEAD_WIDTH * 0.4)) ** 2 + ((y - cy) / (HEAD_HEIGHT * 0.36)) ** 2 < 1
        if (!inOval) continue
        const clear = [
          [x - margin, y],
          [x + margin, y],
          [x, y - margin],
          [x, y + margin],
        ].every(([px, py]) => insidePolygon(px, py, outline))
        if (!clear) continue
        const hole = new THREE.Path()
        hole.absarc(x, y, 0.0062, 0, Math.PI * 2, true)
        shape.holes.push(hole)
      }
    }
  }
  const bridge = new THREE.Path()
  bridge.moveTo(0, 0.022)
  bridge.lineTo(-0.03, 0.075)
  bridge.quadraticCurveTo(0, 0.094, 0.03, 0.075)
  bridge.closePath()
  shape.holes.push(bridge)

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 3,
    curveSegments: 20,
  })
  geometry.translate(0, 0, -0.015)
  return geometry
}

/** Cara de la pala: color base, franjas con el color secundario, marca y modelo. */
function paddleFaceTexture(spec: ModelSpec) {
  const accent = spec.accent ?? LIME
  const base = spec.color
  return canvasTexture(1024, 1024, (ctx) => {
    const S = 1024
    ctx.fillStyle = base
    ctx.fillRect(0, 0, S, S)
    // Degradado suave para que el carbono no parezca plano
    const shade = ctx.createLinearGradient(0, 0, S, S)
    shade.addColorStop(0, 'rgba(255,255,255,0.10)')
    shade.addColorStop(0.5, 'rgba(255,255,255,0)')
    shade.addColorStop(1, 'rgba(0,0,0,0.18)')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, S, S)
    // Trama de carbono muy sutil
    ctx.strokeStyle = isLight(base) ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'
    ctx.lineWidth = 2
    for (let i = -S; i < S * 2; i += 14) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i + S, S)
      ctx.stroke()
    }
    // Franjas del diseño con el color secundario
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.moveTo(0, S * 0.62)
    ctx.bezierCurveTo(S * 0.35, S * 0.5, S * 0.6, S * 0.7, S, S * 0.42)
    ctx.lineTo(S, S * 0.5)
    ctx.bezierCurveTo(S * 0.6, S * 0.8, S * 0.35, S * 0.6, 0, S * 0.74)
    ctx.fill()
    ctx.globalAlpha = 0.55
    ctx.beginPath()
    ctx.moveTo(0, S * 0.8)
    ctx.bezierCurveTo(S * 0.4, S * 0.66, S * 0.65, S * 0.86, S, S * 0.6)
    ctx.lineTo(S, S * 0.63)
    ctx.bezierCurveTo(S * 0.65, S * 0.9, S * 0.4, S * 0.71, 0, S * 0.84)
    ctx.fill()
    ctx.globalAlpha = 1
    // Marca arriba y modelo abajo
    const ink = isLight(base) ? BLACK : '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = ink
    fitText(ctx, (spec.brand ?? 'PADEL').toUpperCase(), S / 2, S * 0.2, S * 0.62, 120)
    const model = spec.brand && spec.name.startsWith(spec.brand) ? spec.name.slice(spec.brand.length).trim() : spec.name
    ctx.fillStyle = ink
    fitText(ctx, model.toUpperCase(), S / 2, S * 0.92, S * 0.5, 64, 800)
  })
}

function buildPaddle(spec: ModelSpec) {
  const group = new THREE.Group()
  const accent = spec.accent ?? LIME

  const headGeometry = paddleHeadGeometry(spec.variant)
  fitUv(headGeometry)
  const map = paddleFaceTexture(spec)
  const face = physical({ map, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.12 })
  const frameMaterial = physical({ color: '#16181c', roughness: 0.3, metalness: 0.3, clearcoat: 0.8 })
  const head = new THREE.Mesh(headGeometry, [face, frameMaterial])
  const headGroup = new THREE.Group()
  headGroup.position.y = 0.165
  headGroup.add(head)

  // Marco tubular por todo el contorno y protector en la parte de arriba
  const outline = paddleOutline(spec.variant).getSpacedPoints(160)
  headGroup.add(new THREE.Mesh(outlineTube(outline, 0.0192), frameMaterial))
  // El contorno sube por la izquierda, cruza por arriba y baja por la derecha: la parte alta es un tramo seguido
  const top = outline.filter((p) => p.y > HEAD_HEIGHT * 0.62)
  const protector = new THREE.Mesh(outlineTube(top, 0.0205, 0, false, 120), physical({ color: '#2a2d33', roughness: 0.55, clearcoat: 0.4 }))
  headGroup.add(protector)
  group.add(headGroup)

  // Cuello con el color secundario, empuñadura con overgrip en espiral, tapón y cordón
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.028, 0.05, 24), frameMaterial)
  neck.position.y = 0.142
  group.add(neck)
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.0205, 0.012, 24), standard(accent, 0.4, 0.2))
  ring.position.y = 0.112
  group.add(ring)
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0195, 0.125, 24), standard('#f4f4f2', 0.85))
  grip.position.y = 0.045
  group.add(grip)
  const helix = new THREE.CatmullRomCurve3(
    Array.from({ length: 90 }, (_, i) => {
      const t = i / 89
      const angle = t * Math.PI * 2 * 7
      return new THREE.Vector3(Math.cos(angle) * 0.0197, -0.016 + t * 0.122, Math.sin(angle) * 0.0197)
    }),
  )
  group.add(new THREE.Mesh(new THREE.TubeGeometry(helix, 300, 0.0012, 5, false), standard('#c9ccd1', 0.9)))
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0225, 0.021, 0.016, 24), standard(accent, 0.35, 0.2))
  cap.position.y = -0.024
  group.add(cap)
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0032, 8, 40), standard(BLACK, 0.7))
  cord.position.set(0, -0.06, 0)
  cord.scale.set(0.8, 1.2, 1)
  group.add(cord)

  group.position.y = -0.23
  return group
}

/* ------------------------------------------------------------------ */
/* Bote de pelotas                                                     */
/* ------------------------------------------------------------------ */

/** Fieltro de la pelota con su costura en forma de S. */
function feltTexture(color: string) {
  return canvasTexture(512, 256, (ctx) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 512, 256)
    // Pelusa del fieltro
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`
      ctx.fillRect(Math.random() * 512, Math.random() * 256, 1.5, 1.5)
    }
    ctx.strokeStyle = '#f7f7f2'
    ctx.lineWidth = 9
    for (const offset of [0, 256]) {
      ctx.beginPath()
      for (let x = 0; x <= 256; x += 4) {
        const y = 128 + Math.sin((x / 256) * Math.PI * 2) * 70 * (offset ? -1 : 1)
        if (x === 0) ctx.moveTo(x + offset, y)
        else ctx.lineTo(x + offset, y)
      }
      ctx.stroke()
    }
  })
}

function buildBalls(spec: ModelSpec) {
  const group = new THREE.Group()
  const felt = feltTexture(spec.color)
  const ball = new THREE.MeshStandardMaterial({ map: felt, bumpMap: felt, bumpScale: 0.6, roughness: 1 })
  for (let i = 0; i < 3; i++) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.033, 40, 28), ball)
    mesh.position.y = -0.069 + i * 0.068
    mesh.rotation.set(i * 1.3, i * 2.1, i * 0.4)
    group.add(mesh)
  }
  // Bote de plástico transparente
  group.add(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.0372, 0.0372, 0.215, 48, 1, true),
      physical({ color: '#ffffff', transparent: true, opacity: 0.18, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
    ),
  )
  // Etiqueta impresa alrededor
  const accent = spec.accent ?? BLACK
  const label = canvasTexture(1024, 160, (ctx) => {
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, 1024, 160)
    ctx.fillStyle = spec.color
    ctx.fillRect(0, 118, 1024, 12)
    ctx.fillStyle = isLight(accent) ? BLACK : '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const x of [256, 768]) fitText(ctx, 'PADEL PRO · 3 BALLS', x, 62, 460, 64)
  })
  const sleeve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0378, 0.0378, 0.055, 48, 1, true),
    physical({ map: label, roughness: 0.5, clearcoat: 0.6, side: THREE.DoubleSide }),
  )
  sleeve.position.y = -0.03
  group.add(sleeve)
  // Tapa metálica con anilla y sobretapa de plástico, y base
  const metal = standard('#c9ced4', 0.25, 0.95)
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.0385, 0.0385, 0.012, 48), metal)
  lid.position.y = 0.113
  group.add(lid)
  const pull = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0022, 8, 24), metal)
  pull.rotation.x = Math.PI / 2
  pull.position.set(0.012, 0.12, 0)
  group.add(pull)
  const overcap = new THREE.Mesh(new THREE.CylinderGeometry(0.0395, 0.0395, 0.01, 48), standard(accent, 0.45))
  overcap.position.y = 0.127
  group.add(overcap)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.0385, 0.036, 0.012, 48), standard(BLACK, 0.4))
  base.position.y = -0.112
  group.add(base)
  return group
}

/* ------------------------------------------------------------------ */
/* Paletero                                                            */
/* ------------------------------------------------------------------ */

function bagProfile() {
  const w = 0.17
  const h = 0.34
  const shape = new THREE.Shape()
  shape.moveTo(-w, -h / 2)
  shape.lineTo(w, -h / 2)
  shape.quadraticCurveTo(w + 0.05, -h / 2, w + 0.05, -h / 2 + 0.05)
  shape.lineTo(w + 0.05, h * 0.15)
  shape.bezierCurveTo(w + 0.05, h * 0.55, w * 0.6, h / 2 + 0.03, 0, h / 2 + 0.03)
  shape.bezierCurveTo(-w * 0.6, h / 2 + 0.03, -w - 0.05, h * 0.55, -w - 0.05, h * 0.15)
  shape.lineTo(-w - 0.05, -h / 2 + 0.05)
  shape.quadraticCurveTo(-w - 0.05, -h / 2, -w, -h / 2)
  return shape
}

function buildBag(spec: ModelSpec) {
  const group = new THREE.Group()
  const accent = spec.accent ?? LIME
  const depth = 0.12
  const shape = bagProfile()
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 6,
    curveSegments: 32,
  })
  geometry.translate(0, 0, -depth / 2)
  fitUv(geometry)
  const print = canvasTexture(1024, 1024, (ctx) => {
    ctx.fillStyle = spec.color
    ctx.fillRect(0, 0, 1024, 1024)
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.moveTo(0, 760)
    ctx.bezierCurveTo(300, 620, 700, 860, 1024, 640)
    ctx.lineTo(1024, 700)
    ctx.bezierCurveTo(700, 920, 300, 690, 0, 830)
    ctx.fill()
    ctx.fillStyle = isLight(spec.color) ? BLACK : '#ffffff'
    ctx.textAlign = 'center'
    fitText(ctx, 'PADEL BOOKING', 512, 330, 700, 110)
    ctx.fillStyle = accent
    fitText(ctx, 'THERMO · CLUB', 512, 430, 500, 60, 800)
  })
  // Tejido acolchado: textura impresa en las caras y el mismo color, mate, en los cantos
  const fabric = new THREE.MeshStandardMaterial({ map: print, roughness: 0.82 })
  const side = standard(spec.color, 0.85)
  group.add(new THREE.Mesh(geometry, [fabric, side]))

  // Cremallera que recorre todo el canto, con sus tiradores
  const zipPoints = shape.getSpacedPoints(160).map((p) => p.clone().multiplyScalar(1.01))
  const zipper = new THREE.Mesh(outlineTube(zipPoints, 0.006, 0), standard('#8d939b', 0.3, 0.9))
  group.add(zipper)
  for (const x of [-0.06, 0.06]) {
    const puller = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.034, 0.006), standard(accent, 0.4, 0.3))
    puller.position.set(x, 0.205, 0.012)
    group.add(puller)
  }
  // Asas con empuñadura
  for (const z of [-0.035, 0.035]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 10, 32, Math.PI), standard(BLACK, 0.6))
    handle.position.set(0, 0.215, z)
    group.add(handle)
  }
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 16), standard(BLACK, 0.8))
  sleeve.rotation.z = Math.PI / 2
  sleeve.position.y = 0.275
  group.add(sleeve)
  // Bolsillo térmico frontal y correas de mochila detrás
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.03), physical({ color: '#c9ced4', roughness: 0.25, metalness: 0.7, clearcoat: 0.6 }))
  pocket.position.set(0, -0.09, 0.105)
  group.add(pocket)
  const pocketZip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.006, 0.006), standard('#8d939b', 0.3, 0.9))
  pocketZip.position.set(0, -0.04, 0.12)
  group.add(pocketZip)
  for (const x of [-0.07, 0.07]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.3, 0.012), standard(BLACK, 0.7))
    strap.position.set(x, -0.01, -0.105)
    strap.rotation.z = x > 0 ? -0.08 : 0.08
    group.add(strap)
  }
  return group
}

/* ------------------------------------------------------------------ */
/* Overgrips                                                           */
/* ------------------------------------------------------------------ */

function wrapTexture(color: string) {
  const texture = canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 128, 128)
    ctx.strokeStyle = 'rgba(0,0,0,0.16)'
    ctx.lineWidth = 3
    for (let i = -128; i < 256; i += 16) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i + 128, 128)
      ctx.stroke()
    }
  })
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(4, 2)
  return texture
}

function buildGrips(spec: ModelSpec) {
  const group = new THREE.Group()
  const accent = spec.accent ?? LIME
  // Cartón impreso del pack
  const card = canvasTexture(512, 768, (ctx) => {
    ctx.fillStyle = BLACK
    ctx.fillRect(0, 0, 512, 768)
    ctx.fillStyle = accent
    ctx.fillRect(0, 0, 512, 110)
    ctx.fillStyle = isLight(accent) ? BLACK : '#ffffff'
    ctx.textAlign = 'center'
    fitText(ctx, 'OVERGRIP', 256, 74, 440, 70)
    ctx.fillStyle = '#ffffff'
    fitText(ctx, 'x3 · PERFORADO', 256, 720, 400, 44, 700)
  })
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.004), [
    standard(BLACK),
    standard(BLACK),
    standard(BLACK),
    standard(BLACK),
    new THREE.MeshStandardMaterial({ map: card, roughness: 0.6 }),
    standard(BLACK),
  ])
  back.position.z = -0.028
  group.add(back)
  // Tres rollos con su enrollado en espiral
  const colors = [spec.color, accent, '#ffffff']
  colors.forEach((c, i) => {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.115, 32), new THREE.MeshStandardMaterial({ map: wrapTexture(c), roughness: 0.9 }))
    roll.rotation.z = Math.PI / 2
    roll.position.set(0, -0.045 + i * 0.047, 0)
    group.add(roll)
  })
  // Blíster transparente
  group.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(0.135, 0.16, 0.05),
      physical({ color: '#ffffff', transparent: true, opacity: 0.15, roughness: 0.05, clearcoat: 1, depthWrite: false }),
    ),
  )
  return group
}

/* ------------------------------------------------------------------ */
/* Muñequeras                                                          */
/* ------------------------------------------------------------------ */

function buildWristbands(spec: ModelSpec) {
  const group = new THREE.Group()
  const accent = spec.accent ?? BLACK
  // Rizo de algodón (relieve) con franjas de color
  const terry = canvasTexture(1024, 128, (ctx) => {
    ctx.fillStyle = spec.color
    ctx.fillRect(0, 0, 1024, 128)
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`
      ctx.fillRect(Math.random() * 1024, Math.random() * 128, 2, 2)
    }
    // Dos franjas del color secundario cerca de los bordes, como las muñequeras de verdad
    ctx.fillStyle = accent
    for (const y of [14, 38, 82, 106]) ctx.fillRect(0, y, 1024, 7)
  })
  const material = new THREE.MeshStandardMaterial({ map: terry, bumpMap: terry, bumpScale: 2, roughness: 1, side: THREE.DoubleSide })
  // Perfil de la muñequera (sección de 8 cm de ancho y 8 mm de grosor, con los cantos redondeados)
  // girado alrededor del eje: un tubo corto y ancho, como las de verdad
  const inner = 0.034
  const outer = 0.042
  const half = 0.04
  const profile: THREE.Vector2[] = []
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * Math.PI
    profile.push(new THREE.Vector2((inner + outer) / 2 + Math.cos(a) * (outer - inner) / 2, -half + Math.sin(a) * 0.004 + 0.004))
  }
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI / 2 - (i / 8) * Math.PI
    profile.push(new THREE.Vector2((inner + outer) / 2 + Math.cos(a) * (outer - inner) / 2, half + Math.sin(a) * 0.004 - 0.004))
  }
  const geometry = new THREE.LatheGeometry([...profile, profile[0]], 64)
  ;[-0.05, 0.05].forEach((x, i) => {
    const band = new THREE.Mesh(geometry, material)
    band.position.set(x, 0, 0)
    band.rotation.set(Math.PI / 2 + (i ? 0.25 : -0.25), 0, i ? 0.3 : -0.3)
    group.add(band)
  })
  return group
}

/** Construye el modelo 3D de un producto, centrado y de unos 40 cm de alto como mucho. */
export function buildProductModel(spec: ModelSpec): THREE.Group {
  switch (spec.model) {
    case 'PADDLE':
      return buildPaddle(spec)
    case 'BALLS':
      return buildBalls(spec)
    case 'BAG':
      return buildBag(spec)
    case 'GRIP':
      return buildGrips(spec)
    case 'WRISTBAND':
      return buildWristbands(spec)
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
      const standardMaterial = material as THREE.MeshStandardMaterial
      standardMaterial.map?.dispose()
      standardMaterial.bumpMap?.dispose()
      material.dispose()
    }
  })
}

/**
 * Modelo listo para enseñarlo en el visor o en una miniatura: centrado y escalado para que ocupe
 * lo mismo que una pala (así unas muñequeras no se ven diminutas al lado de una pala).
 */
export function framedProductModel(spec: ModelSpec, size = 0.46): THREE.Group {
  const model = buildProductModel(spec)
  const box = new THREE.Box3().setFromObject(model)
  const dimensions = box.getSize(new THREE.Vector3())
  const scale = size / Math.max(dimensions.x, dimensions.y, dimensions.z)
  const centre = box.getCenter(new THREE.Vector3())
  model.position.sub(centre)
  const frame = new THREE.Group()
  frame.add(model)
  frame.scale.setScalar(scale)
  return frame
}
