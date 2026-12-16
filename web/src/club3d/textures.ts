// Texturas generadas con un <canvas>: así el club no descarga imágenes ni modelos externos
// y todo pesa unos pocos kilobytes. Se crean una sola vez y se comparten entre pistas.
import * as THREE from 'three'

const cache = new Map<string, THREE.Texture>()

function cached(key: string, make: () => THREE.Texture): THREE.Texture {
  let texture = cache.get(key)
  if (!texture) {
    texture = make()
    cache.set(key, texture)
  }
  return texture
}

function canvas(width: number, height: number) {
  const el = document.createElement('canvas')
  el.width = width
  el.height = height
  const ctx = el.getContext('2d')!
  return { el, ctx }
}

function toTexture(el: HTMLCanvasElement, repeat: [number, number] = [1, 1], color = true) {
  const texture = new THREE.CanvasTexture(el)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(...repeat)
  texture.anisotropy = 8
  if (color) texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** Ruido aleatorio pero estable (siempre la misma textura). */
function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

/** Césped artificial: fibras de un tono con pequeñas variaciones. */
export function turfTexture(base: string) {
  return cached(`turf-${base}`, () => {
    const { el, ctx } = canvas(256, 256)
    ctx.fillStyle = base
    ctx.fillRect(0, 0, 256, 256)
    const rnd = random(7)
    for (let i = 0; i < 9000; i++) {
      const shade = rnd() < 0.5 ? 255 : 0
      ctx.fillStyle = `rgba(${shade},${shade},${shade},${0.03 + rnd() * 0.05})`
      ctx.fillRect(rnd() * 256, rnd() * 256, 1, 2 + rnd() * 3)
    }
    return toTexture(el, [3, 6])
  })
}

/** Malla metálica electrosoldada (cuadrícula con fondo transparente). */
export function meshTexture() {
  return cached('mesh', () => {
    const { el, ctx } = canvas(64, 64)
    ctx.strokeStyle = 'rgba(20,22,26,0.95)'
    ctx.lineWidth = 5
    ctx.strokeRect(0, 0, 64, 64)
    return toTexture(el)
  })
}

/** Red de la pista. */
export function netTexture() {
  return cached('net', () => {
    const { el, ctx } = canvas(32, 32)
    ctx.strokeStyle = 'rgba(15,15,18,0.9)'
    ctx.lineWidth = 3
    ctx.strokeRect(0, 0, 32, 32)
    return toTexture(el, [100, 9])
  })
}

/** Chapa grecada de la nave. */
export function corrugatedTexture() {
  return cached('corrugated', () => {
    const { el, ctx } = canvas(128, 16)
    const gradient = ctx.createLinearGradient(0, 0, 128, 0)
    gradient.addColorStop(0, '#c9ced4')
    gradient.addColorStop(0.18, '#f3f5f7')
    gradient.addColorStop(0.32, '#aeb5bd')
    gradient.addColorStop(0.5, '#dfe3e7')
    gradient.addColorStop(0.68, '#aeb5bd')
    gradient.addColorStop(0.82, '#f3f5f7')
    gradient.addColorStop(1, '#c9ced4')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 128, 16)
    return toTexture(el)
  })
}

/** Solera de hormigón pulido con juntas de dilatación cada 6 m. */
export function concreteTexture() {
  return cached('concrete', () => {
    const { el, ctx } = canvas(512, 512)
    ctx.fillStyle = '#7d8187'
    ctx.fillRect(0, 0, 512, 512)
    const rnd = random(11)
    for (let i = 0; i < 260; i++) {
      const r = 10 + rnd() * 60
      const shade = rnd() < 0.5 ? 255 : 0
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
      g.addColorStop(0, `rgba(${shade},${shade},${shade},0.05)`)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.save()
      ctx.translate(rnd() * 512, rnd() * 512)
      ctx.fillStyle = g
      ctx.fillRect(-r, -r, r * 2, r * 2)
      ctx.restore()
    }
    ctx.strokeStyle = 'rgba(40,42,46,0.55)'
    ctx.lineWidth = 2
    ctx.strokeRect(0, 0, 512, 512)
    return toTexture(el)
  })
}

/** Rótulo con texto (cartel del club, números de pista…). */
export function signTexture(text: string, options: { bg: string; fg: string; width?: number; height?: number }) {
  const { bg, fg, width = 1024, height = 256 } = options
  return cached(`sign-${text}-${bg}-${fg}-${width}x${height}`, () => {
    const { el, ctx } = canvas(width, height)
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = fg
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    let size = height * 0.62
    ctx.font = `800 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`
    while (ctx.measureText(text).width > width * 0.86 && size > 10) {
      size -= 4
      ctx.font = `800 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`
    }
    ctx.fillText(text, width / 2, height / 2 + size * 0.04)
    const texture = toTexture(el)
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping
    return texture
  })
}

/** Pictograma de vestuario: figura de hombre (azul) o de mujer (rosa) sobre placa blanca. */
export function restroomTexture(kind: 'men' | 'women') {
  return cached(`restroom-${kind}`, () => {
    const S = 512
    const { el, ctx } = canvas(S, S)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.roundRect(8, 8, S - 16, S - 16, 60)
    ctx.fill()
    ctx.strokeStyle = '#d9dde3'
    ctx.lineWidth = 10
    ctx.stroke()
    const color = kind === 'men' ? '#1f6fe0' : '#e0479a'
    ctx.fillStyle = color
    const cx = S / 2
    // Cabeza
    ctx.beginPath()
    ctx.arc(cx, 118, 46, 0, Math.PI * 2)
    ctx.fill()
    if (kind === 'men') {
      // Tronco con brazos y dos piernas
      ctx.beginPath()
      ctx.roundRect(cx - 78, 180, 156, 150, 34)
      ctx.fill()
      ctx.fillRect(cx - 62, 300, 52, 150)
      ctx.fillRect(cx + 10, 300, 52, 150)
    } else {
      // Vestido en trapecio con brazos, y piernas
      ctx.beginPath()
      ctx.moveTo(cx - 52, 180)
      ctx.lineTo(cx + 52, 180)
      ctx.lineTo(cx + 104, 360)
      ctx.lineTo(cx - 104, 360)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.roundRect(cx - 62, 172, 124, 60, 28)
      ctx.fill()
      ctx.fillRect(cx - 50, 350, 38, 100)
      ctx.fillRect(cx + 12, 350, 38, 100)
    }
    return toTexture(el)
  })
}

/** Azulejo blanco de 15 × 15 cm con junta gris (para las duchas). */
export function tileTexture() {
  return cached('tile', () => {
    const { el, ctx } = canvas(128, 128)
    ctx.fillStyle = '#f3f5f7'
    ctx.fillRect(0, 0, 128, 128)
    ctx.strokeStyle = '#c5ccd4'
    ctx.lineWidth = 4
    ctx.strokeRect(0, 0, 128, 128)
    return toTexture(el)
  })
}
