// Materiales compartidos de la escena, con sombreado físico (PBR): reflejan el mapa de entorno
// de la nave, así el cristal, el metal y el suelo pulido se ven reales sin luces extra.
// Se crean bajo demanda (las texturas necesitan un canvas) y se reutilizan en toda la escena.
import * as THREE from 'three'
import { concreteTexture, corrugatedTexture, meshTexture, netTexture, turfTexture } from './textures'

const cache = new Map<string, THREE.Material>()

function cached<T extends THREE.Material>(key: string, make: () => T): T {
  let material = cache.get(key)
  if (!material) {
    material = make()
    cache.set(key, material)
  }
  return material as T
}

function repeated(texture: THREE.Texture, x: number, y: number) {
  const copy = texture.clone()
  copy.repeat.set(x, y)
  copy.needsUpdate = true
  return copy
}

export const COLORS = {
  turf: '#2463c2',
  line: '#f4f6f8',
  steel: '#1d2128',
  structure: '#59626f',
  free: '#d4f53c',
  full: '#f87171',
  wood: '#b08960',
  lime: '#d4f53c',
}

export const materials = {
  /** Césped artificial: la propia textura hace de relieve para que la luz rasante lo note. */
  turf: () =>
    cached('turf', () => {
      const map = turfTexture(COLORS.turf)
      return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: 0.92 })
    }),
  line: () => cached('line', () => new THREE.MeshStandardMaterial({ color: COLORS.line, roughness: 0.6 })),
  /** Vidrio templado: casi transparente, con reflejos nítidos del entorno. */
  glass: () =>
    cached(
      'glass',
      () =>
        new THREE.MeshPhysicalMaterial({
          color: '#e3f3f7',
          transparent: true,
          opacity: 0.16,
          roughness: 0.04,
          metalness: 0,
          clearcoat: 1,
          clearcoatRoughness: 0.03,
          envMapIntensity: 1.6,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
    ),
  steel: () =>
    cached('steel', () => new THREE.MeshStandardMaterial({ color: COLORS.steel, roughness: 0.35, metalness: 0.75 })),
  /** Metal lacado blanco: el color real lo pone cada instancia (postes normales o resaltados). */
  paint: () => cached('paint', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, metalness: 0.6 })),
  structure: () =>
    cached('structure', () => new THREE.MeshStandardMaterial({ color: COLORS.structure, roughness: 0.45, metalness: 0.7 })),
  /** Malla metálica de un panel de ancho × alto metros (cuadrícula de 20 cm). */
  mesh: (width: number, height: number) =>
    cached(
      `mesh-${width}x${height}`,
      () =>
        new THREE.MeshStandardMaterial({
          map: repeated(meshTexture(), width / 0.2, height / 0.2),
          color: '#2a2f37',
          transparent: true,
          alphaTest: 0.35,
          side: THREE.DoubleSide,
          metalness: 0.6,
          roughness: 0.45,
        }),
    ),
  net: () =>
    cached(
      'net',
      () => new THREE.MeshStandardMaterial({ map: netTexture(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }),
    ),
  /** Hormigón pulido con barniz: refleja las luces como el suelo de una nave de verdad. */
  concrete: (width: number, depth: number) =>
    cached(
      `concrete-${width}x${depth}`,
      () =>
        new THREE.MeshPhysicalMaterial({
          map: repeated(concreteTexture(), width / 6, depth / 6),
          roughness: 0.38,
          metalness: 0,
          clearcoat: 0.45,
          clearcoatRoughness: 0.25,
        }),
    ),
  /** Chapa grecada; el muro que la usa decide cuánto se repite. */
  cladding: (repeatX: number, repeatY = 1) =>
    cached(
      `cladding-${repeatX}x${repeatY}`,
      () =>
        new THREE.MeshStandardMaterial({
          map: repeated(corrugatedTexture(), repeatX, repeatY),
          color: '#c6ccd3',
          roughness: 0.42,
          metalness: 0.55,
          side: THREE.DoubleSide,
        }),
    ),
  /** Panel de luz LED (emite luz propia, no le afecta la iluminación). */
  led: () =>
    cached('led', () => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff7e6', emissiveIntensity: 3 })),
  /** Lucernario del techo: deja pasar luz de día. */
  skylight: () =>
    cached(
      'skylight',
      () =>
        new THREE.MeshStandardMaterial({
          color: '#eaf4ff',
          emissive: '#dcebff',
          emissiveIntensity: 1.4,
          side: THREE.DoubleSide,
        }),
    ),
  plaster: () => cached('plaster', () => new THREE.MeshStandardMaterial({ color: '#ece9e3', roughness: 0.85 })),
  wood: () => cached('wood', () => new THREE.MeshStandardMaterial({ color: COLORS.wood, roughness: 0.55 })),
  /** Material blanco mate: el color lo pone cada instancia (sillas, botellas…). */
  tinted: () => cached('tinted', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 })),
  /** Cara de las palas del expositor (el color lo pone cada copia) y su marco. */
  paddleFace: () =>
    cached('paddle-face', () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 })),
  carPaint: () => cached('car-paint', () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.1 })),
  carGlass: () => cached('car-glass', () => new THREE.MeshStandardMaterial({ color: '#1a2330', roughness: 0.1, metalness: 0.7 })),
  tyre: () => cached('tyre', () => new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.9 })),
  bark: () => cached('bark', () => new THREE.MeshStandardMaterial({ color: '#5a4632', roughness: 1 })),
  leaves: () => cached('leaves', () => new THREE.MeshStandardMaterial({ color: '#3b6b3f', roughness: 0.9, flatShading: true })),
  chrome: () => cached('chrome', () => new THREE.MeshStandardMaterial({ color: '#e6e9ed', roughness: 0.12, metalness: 1 })),
  rubber: () => cached('rubber', () => new THREE.MeshStandardMaterial({ color: '#2c333d', roughness: 0.95 })),
}
