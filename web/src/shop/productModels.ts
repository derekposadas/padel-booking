// Modelos 3D de los productos de la tienda, construidos con código (three.js puro, sin React):
// sirven igual para el visor que se puede girar, para las miniaturas del catálogo y para el
// expositor de palas de la tienda dentro de la maqueta del club.
//
// Medidas reales en metros: una pala mide 45,5 cm de largo, 26 cm de ancho y 38 mm de grosor.
import * as THREE from 'three'
import type { ProductModel } from '../api/types'
import { buildRealPaddle, paddleBodyGeometry, paddleDesign } from './paddles'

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

/** Cuerpo de la pala (cabeza y garganta) para el expositor de la tienda en la maqueta. */
export function paddleHeadGeometry(variant: string | null) {
  return paddleBodyGeometry((variant ?? 'ROUND') as 'ROUND' | 'TEARDROP' | 'DIAMOND')
}

/** Réplica de la pala (ver paddles.ts): forma, garganta, agujeros, diseño, grip y correa. */
function buildPaddle(spec: ModelSpec) {
  return buildRealPaddle(paddleDesign(spec.name, spec.brand, spec.color, spec.accent, spec.variant))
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
