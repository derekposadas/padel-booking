// Réplicas de las palas de la tienda, hechas con código para no depender de modelos descargados.
// Cada pala reproduce su forma (redonda, lágrima o diamante con sus proporciones), la garganta de
// dos brazos con el "corazón" abierto, la cara rugosa con su patrón de agujeros, el marco y el
// protector, la empuñadura con su grip y la correa, y un diseño inspirado en el modelo real
// (colores y nombre; sin copiar logotipos).
//
// Medidas reales: 45,5 cm de largo, 26 cm de ancho, 38 mm de grosor y mango de 13,5 cm.
import * as THREE from 'three'

type Shape = 'ROUND' | 'TEARDROP' | 'DIAMOND'
type Pattern = 'vertex' | 'metalbone' | 'at10' | 'delta' | 'ml10' | 'contact' | 'generic'

export interface PaddleDesign {
  shape: Shape
  /** Color de la cara. */
  base: string
  /** Color principal del dibujo. */
  accent: string
  /** Segundo color del dibujo. */
  second: string
  /** Marco (canto) y protector. */
  frame: string
  /** Texto grande del modelo que va en la cara (p. ej. "AT10"). */
  model: string
  brand: string
  pattern: Pattern
  /** Acabado: rugoso y mate (más efecto) o liso con brillo. */
  rough: boolean
  /** Agujeros: en toda la zona central o concentrados arriba (palas de potencia). */
  holes: 'full' | 'upper'
  grip: string
}

/** Diseños de las palas del catálogo (por nombre del producto). */
const DESIGNS: Record<string, Omit<PaddleDesign, 'brand'>> = {
  'Bullpadel Vertex 04': {
    shape: 'DIAMOND', base: '#141619', accent: '#e8d21d', second: '#f4f4f2', frame: '#0e0f11',
    model: 'VERTEX 04', pattern: 'vertex', rough: true, holes: 'upper', grip: '#f4f4f2',
  },
  'Adidas Metalbone 3.3': {
    shape: 'DIAMOND', base: '#111214', accent: '#e5302d', second: '#9aa0a8', frame: '#1b1c1f',
    model: 'METALBONE 3.3', pattern: 'metalbone', rough: true, holes: 'upper', grip: '#1b1c1f',
  },
  'Nox AT10 Genius 18K': {
    shape: 'TEARDROP', base: '#0f1012', accent: '#f2b705', second: '#ffffff', frame: '#16171a',
    model: 'AT10', pattern: 'at10', rough: true, holes: 'full', grip: '#f4f4f2',
  },
  'Head Delta Pro': {
    shape: 'TEARDROP', base: '#191c21', accent: '#1aa6b7', second: '#e9eef2', frame: '#121417',
    model: 'DELTA PRO', pattern: 'delta', rough: false, holes: 'full', grip: '#1b1c1f',
  },
  'Nox ML10 Pro Cup': {
    shape: 'ROUND', base: '#1c1e21', accent: '#c8102e', second: '#c9ced4', frame: '#121316',
    model: 'ML10', pattern: 'ml10', rough: false, holes: 'full', grip: '#f4f4f2',
  },
  'Babolat Contact': {
    shape: 'ROUND', base: '#f2f4f6', accent: '#1f5fbf', second: '#7fb2ff', frame: '#1d2a44',
    model: 'CONTACT', pattern: 'contact', rough: false, holes: 'full', grip: '#1f5fbf',
  },
}

/** Diseño de una pala: el del catálogo si se conoce, o uno genérico con sus colores. */
export function paddleDesign(name: string, brand: string | null, color: string, accent: string | null, variant: string | null): PaddleDesign {
  const known = DESIGNS[name]
  if (known) return { ...known, brand: brand ?? name.split(' ')[0] }
  return {
    shape: (variant as Shape) ?? 'ROUND',
    base: color,
    accent: accent ?? '#d4f53c',
    second: '#ffffff',
    frame: '#15181d',
    model: name.toUpperCase(),
    brand: brand ?? 'PADEL',
    pattern: 'generic',
    rough: false,
    holes: 'full',
    grip: '#f4f4f2',
  }
}

/* ------------------------------------------------------------------ */
/* Contorno                                                            */
/* ------------------------------------------------------------------ */

/** Altura (m) desde el arranque de la garganta hasta la punta de la cabeza. */
export const PADDLE_HEAD_TOP = 0.32
const HANDLE_LENGTH = 0.135

/**
 * Lado derecho del contorno (de abajo arriba) según la forma. Proporciones de palas reales:
 * la redonda tiene el ancho máximo a media cabeza; la lágrima, algo más arriba; el diamante, muy
 * arriba y con la punta más marcada.
 */
const RIGHT_SIDE: Record<Shape, [number, number][]> = {
  ROUND: [[0.021, 0], [0.03, 0.025], [0.058, 0.06], [0.094, 0.098], [0.12, 0.142], [0.13, 0.19], [0.128, 0.236], [0.114, 0.276], [0.083, 0.306], [0.042, 0.32], [0, 0.323]],
  TEARDROP: [[0.021, 0], [0.03, 0.025], [0.055, 0.062], [0.088, 0.104], [0.115, 0.152], [0.129, 0.206], [0.127, 0.25], [0.11, 0.288], [0.074, 0.314], [0.033, 0.325], [0, 0.327]],
  DIAMOND: [[0.021, 0], [0.03, 0.025], [0.052, 0.064], [0.082, 0.11], [0.108, 0.162], [0.126, 0.222], [0.128, 0.252], [0.112, 0.285], [0.074, 0.313], [0.03, 0.329], [0, 0.332]],
}

function sidePoints(shape: Shape): THREE.Vector2[] {
  const right = new THREE.SplineCurve(RIGHT_SIDE[shape].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(60)
  const left = right
    .slice(0, -1)
    .reverse()
    .map((p) => new THREE.Vector2(-p.x, p.y))
  return [...right, ...left]
}

/** Contorno completo (garganta + cabeza), con el origen en el arranque del mango. */
export function paddleOutlinePoints(shape: Shape): THREE.Vector2[] {
  return sidePoints(shape)
}

function inside(x: number, y: number, polygon: THREE.Vector2[]) {
  let result = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]
    const b = polygon[j]
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) result = !result
  }
  return result
}

/**
 * Cabeza y garganta extruidas: el "corazón" (hueco triangular entre los dos brazos) y los
 * agujeros de 12 mm en la zona central o, en las de potencia, más concentrados arriba.
 */
export function paddleBodyGeometry(shape: Shape, holes: 'full' | 'upper' = 'full', withHoles = true) {
  const outline = paddleOutlinePoints(shape)
  const body = new THREE.Shape(outline)

  // Corazón: triángulo de lados curvos entre los brazos de la garganta
  const heart = new THREE.Path()
  const heartPoints = new THREE.SplineCurve(
    [[0, 0.03], [0.016, 0.052], [0.03, 0.082], [0.028, 0.098], [0.012, 0.104], [0, 0.101]].map(([x, y]) => new THREE.Vector2(x, y)),
  ).getPoints(16)
  heart.setFromPoints([...heartPoints, ...heartPoints.slice(1, -1).reverse().map((p) => new THREE.Vector2(-p.x, p.y))])
  body.holes.push(heart)

  if (withHoles) {
    const spacing = 0.0205
    const margin = 0.024
    // La perforación deja libres la punta (marca) y la zona sobre el corazón (modelo)
    const centreY = holes === 'upper' ? 0.222 : 0.207
    const radiusY = holes === 'upper' ? 0.058 : 0.07
    let row = 0
    for (let y = 0.13; y < PADDLE_HEAD_TOP - margin; y += spacing * 0.87, row++) {
      const offset = row % 2 ? spacing / 2 : 0
      for (let x = -0.13 + offset; x < 0.13; x += spacing) {
        if ((x / 0.1) ** 2 + ((y - centreY) / radiusY) ** 2 > 1) continue
        if (![[x - margin, y], [x + margin, y], [x, y - margin], [x, y + margin]].every(([px, py]) => inside(px, py, outline))) continue
        const hole = new THREE.Path()
        hole.absarc(x, y, 0.006, 0, Math.PI * 2, true)
        body.holes.push(hole)
      }
    }
  }

  const geometry = new THREE.ExtrudeGeometry(body, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 3,
    curveSegments: 16,
  })
  geometry.translate(0, 0, -0.016)
  return geometry
}

/* ------------------------------------------------------------------ */
/* Texturas                                                            */
/* ------------------------------------------------------------------ */

const FONT = '"Arial Black", "Helvetica Neue", system-ui, sans-serif'

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, S: number) => void, color = true) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d')!, size)
  const texture = new THREE.CanvasTexture(canvas)
  if (color) texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, size: number, weight = 900) {
  let s = size
  ctx.font = `italic ${weight} ${s}px ${FONT}`
  while (ctx.measureText(text).width > maxWidth && s > 8) {
    s -= 2
    ctx.font = `italic ${weight} ${s}px ${FONT}`
  }
  ctx.fillText(text, x, y)
}

/**
 * Diseño de la cara. La textura cubre la caja de la pala: arriba la punta de la cabeza y abajo
 * la garganta. Las coordenadas van en fracciones de esa caja (S = lado de la textura).
 */
function faceTexture(d: PaddleDesign) {
  return canvasTexture(1024, (ctx, S) => {
    ctx.fillStyle = d.base
    ctx.fillRect(0, 0, S, S)
    // Trama de carbono 3K
    ctx.globalAlpha = 0.07
    ctx.fillStyle = d.base === '#f2f4f6' ? '#000' : '#fff'
    for (let y = 0; y < S; y += 8) for (let x = (y / 8) % 2 ? 0 : 4; x < S; x += 8) ctx.fillRect(x, y, 4, 4)
    ctx.globalAlpha = 1

    const A = d.accent
    const B = d.second
    const path = (points: [number, number][], color: string, alpha = 1) => {
      ctx.globalAlpha = alpha
      ctx.fillStyle = color
      ctx.beginPath()
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x * S, y * S) : ctx.moveTo(x * S, y * S)))
      ctx.closePath()
      ctx.fill()
      ctx.globalAlpha = 1
    }
    switch (d.pattern) {
      case 'vertex':
        // Líneas finas en diagonal y un gran triángulo en la parte baja de la cabeza
        ctx.strokeStyle = A
        ctx.lineWidth = 6
        for (const o of [0.08, 0.16, 0.24]) {
          ctx.beginPath()
          ctx.moveTo(0, (0.5 + o) * S)
          ctx.lineTo(S, (0.18 + o) * S)
          ctx.stroke()
        }
        path([[0.1, 0.72], [0.9, 0.48], [0.9, 0.58], [0.25, 0.78]], A)
        path([[0.55, 0.0], [1, 0.0], [1, 0.32]], B, 0.18)
        break
      case 'metalbone':
        // Grandes bloques en diagonal rojo y gris metálico
        path([[0, 0.55], [1, 0.3], [1, 0.42], [0, 0.67]], A)
        path([[0, 0.7], [1, 0.45], [1, 0.5], [0, 0.75]], B)
        path([[0, 0.0], [0.45, 0.0], [0, 0.28]], A, 0.85)
        break
      case 'at10': {
        // Barrido dorado desde abajo y el "AT10" enorme
        const g = ctx.createLinearGradient(0, S * 0.75, S, S * 0.35)
        g.addColorStop(0, A)
        g.addColorStop(1, '#ffdf6b')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(0, S * 0.8)
        ctx.bezierCurveTo(S * 0.3, S * 0.55, S * 0.7, S * 0.7, S, S * 0.4)
        ctx.lineTo(S, S * 0.52)
        ctx.bezierCurveTo(S * 0.7, S * 0.82, S * 0.3, S * 0.66, 0, S * 0.9)
        ctx.fill()
        break
      }
      case 'delta':
        // Gran triángulo (delta) apuntando hacia arriba
        path([[0.5, 0.2], [0.92, 0.78], [0.08, 0.78]], A, 0.9)
        path([[0.5, 0.36], [0.76, 0.72], [0.24, 0.72]], d.base)
        path([[0.5, 0.45], [0.66, 0.68], [0.34, 0.68]], B, 0.9)
        break
      case 'ml10':
        // Paneles plateados laterales con un filo rojo
        path([[0, 0.25], [0.22, 0.32], [0.22, 0.85], [0, 0.85]], B, 0.85)
        path([[1, 0.25], [0.78, 0.32], [0.78, 0.85], [1, 0.85]], B, 0.85)
        path([[0.22, 0.32], [0.25, 0.33], [0.25, 0.85], [0.22, 0.85]], A)
        path([[0.78, 0.32], [0.75, 0.33], [0.75, 0.85], [0.78, 0.85]], A)
        break
      case 'contact':
        // Ondas azules sobre blanco
        for (const [o, c, w] of [[0, A, 0.06], [0.08, B, 0.04], [0.15, A, 0.02]] as const) {
          ctx.strokeStyle = c
          ctx.lineWidth = w * S
          ctx.beginPath()
          ctx.moveTo(-S * 0.1, S * (0.66 + o))
          ctx.bezierCurveTo(S * 0.3, S * (0.48 + o), S * 0.65, S * (0.78 + o), S * 1.1, S * (0.5 + o))
          ctx.stroke()
        }
        break
      default:
        path([[0, 0.62], [1, 0.42], [1, 0.52], [0, 0.72]], A)
    }

    // Marca arriba y modelo en grande en la parte baja de la cabeza
    const ink = d.base === '#f2f4f6' ? '#15181d' : '#ffffff'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = ink
    fitText(ctx, d.brand.toUpperCase(), S / 2, S * 0.095, S * 0.46, 84)
    // El modelo, siempre legible: color de texto de la cara con un contorno que lo separa del dibujo
    ctx.lineJoin = 'round'
    ctx.lineWidth = 14
    ctx.strokeStyle = d.base
    ctx.font = `italic 900 ${d.model.length <= 5 ? 120 : 84}px ${FONT}`
    let size = d.model.length <= 5 ? 120 : 84
    while (ctx.measureText(d.model).width > S * 0.6 && size > 8) {
      size -= 2
      ctx.font = `italic 900 ${size}px ${FONT}`
    }
    ctx.strokeText(d.model, S / 2, S * 0.635)
    ctx.fillStyle = ink
    ctx.fillText(d.model, S / 2, S * 0.635)
  })
}

/** Relieve de la cara: arena fina (acabado rugoso) o casi liso. */
function roughnessBump(rough: boolean) {
  return canvasTexture(
    512,
    (ctx, S) => {
      ctx.fillStyle = '#808080'
      ctx.fillRect(0, 0, S, S)
      const count = rough ? 26000 : 6000
      for (let i = 0; i < count; i++) {
        const v = Math.random() < 0.5 ? 255 : 0
        ctx.fillStyle = `rgba(${v},${v},${v},${rough ? 0.5 : 0.15})`
        const r = rough ? 1.6 : 1
        ctx.fillRect(Math.random() * S, Math.random() * S, r, r)
      }
    },
    false,
  )
}

/** UV planas (a la caja de la pala), con la cara de detrás en espejo para que se lea bien. */
function planarUv(geometry: THREE.BufferGeometry) {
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

function tube(points: THREE.Vector3[], radius: number, closed: boolean, segments = 240) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, closed), segments, radius, 12, closed)
}

/* ------------------------------------------------------------------ */
/* Pala completa                                                       */
/* ------------------------------------------------------------------ */

export function buildRealPaddle(d: PaddleDesign): THREE.Group {
  const group = new THREE.Group()
  const frameMaterial = new THREE.MeshPhysicalMaterial({ color: d.frame, roughness: 0.32, metalness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.15 })

  // Cuerpo con la cara diseñada (relieve rugoso o liso) y el canto del color del marco
  const body = paddleBodyGeometry(d.shape, d.holes)
  planarUv(body)
  const bump = roughnessBump(d.rough)
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping
  bump.repeat.set(3, 3)
  const face = new THREE.MeshPhysicalMaterial({
    map: faceTexture(d),
    bumpMap: bump,
    bumpScale: d.rough ? 3 : 0.8,
    roughness: d.rough ? 0.62 : 0.38,
    clearcoat: d.rough ? 0.25 : 0.9,
    clearcoatRoughness: d.rough ? 0.5 : 0.12,
  })
  const bodyMesh = new THREE.Mesh(body, [face, frameMaterial])
  bodyMesh.position.y = HANDLE_LENGTH
  group.add(bodyMesh)

  // Marco tubular redondeado en todo el canto y protector transparente-oscuro en la punta
  const outline = paddleOutlinePoints(d.shape)
  const rim = tube(outline.map((p) => new THREE.Vector3(p.x, p.y + HANDLE_LENGTH, 0)), 0.0188, true)
  group.add(new THREE.Mesh(rim, frameMaterial))
  const top = outline.filter((p) => p.y > PADDLE_HEAD_TOP * 0.72)
  const protector = tube(top.map((p) => new THREE.Vector3(p.x, p.y + HANDLE_LENGTH, 0)), 0.0203, false, 160)
  group.add(
    new THREE.Mesh(
      protector,
      new THREE.MeshPhysicalMaterial({ color: '#2b2e33', roughness: 0.2, transmission: 0, transparent: true, opacity: 0.85, clearcoat: 1 }),
    ),
  )

  // Empuñadura: núcleo, grip con overgrip en espiral, anillo de color, tapón con la inicial
  const gripMaterial = new THREE.MeshStandardMaterial({ color: d.grip, roughness: 0.9 })
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0195, HANDLE_LENGTH - 0.012, 32), gripMaterial)
  handle.position.y = (HANDLE_LENGTH - 0.012) / 2 + 0.012
  group.add(handle)
  const helix = new THREE.CatmullRomCurve3(
    Array.from({ length: 120 }, (_, i) => {
      const t = i / 119
      const angle = t * Math.PI * 2 * 8
      return new THREE.Vector3(Math.cos(angle) * 0.0196, 0.014 + t * 0.112, Math.sin(angle) * 0.0196)
    }),
  )
  group.add(new THREE.Mesh(new THREE.TubeGeometry(helix, 400, 0.0011, 5, false), new THREE.MeshStandardMaterial({ color: '#000', transparent: true, opacity: 0.25 })))
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.0205, 0.0205, 0.012, 32), new THREE.MeshStandardMaterial({ color: d.accent, roughness: 0.35, metalness: 0.3 }))
  ring.position.y = HANDLE_LENGTH - 0.004
  group.add(ring)
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0225, 0.021, 0.016, 32), frameMaterial)
  cap.position.y = 0.006
  group.add(cap)
  const capLogo = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.0165, 24), new THREE.MeshStandardMaterial({ color: d.accent, roughness: 0.4 }))
  capLogo.position.y = 0.006
  group.add(capLogo)

  // Correa de muñeca: cinta plana con su pasador
  const strap = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.002, 0),
    new THREE.Vector3(0.03, -0.04, 0.004),
    new THREE.Vector3(0.018, -0.09, 0.008),
    new THREE.Vector3(-0.018, -0.09, 0.008),
    new THREE.Vector3(-0.03, -0.04, 0.004),
    new THREE.Vector3(0, -0.002, 0),
  ])
  const strapMesh = new THREE.Mesh(new THREE.TubeGeometry(strap, 120, 0.0035, 6, false), new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.8 }))
  strapMesh.scale.z = 0.4
  group.add(strapMesh)
  const slider = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.008), new THREE.MeshStandardMaterial({ color: d.accent, roughness: 0.4 }))
  slider.position.y = -0.02
  group.add(slider)

  // Centrada en vertical (el visor la vuelve a encuadrar de todas formas)
  group.position.y = -(HANDLE_LENGTH + PADDLE_HEAD_TOP) / 2
  return group
}
