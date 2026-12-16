// Materiales compartidos de la escena. Se crean bajo demanda (necesitan un canvas para las
// texturas) y se reutilizan entre todas las pistas.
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

export const COLORS = {
  turfIndoor: '#2463c2',
  turfOutdoor: '#1f8a5f',
  line: '#f4f6f8',
  steel: '#1d2128',
  structure: '#4a5361',
  free: '#d4f53c',
  full: '#f87171',
}

export const materials = {
  turf: (indoor: boolean) =>
    cached(`turf-${indoor}`, () => {
      const color = indoor ? COLORS.turfIndoor : COLORS.turfOutdoor
      return new THREE.MeshStandardMaterial({ map: turfTexture(color), roughness: 0.95 })
    }),
  line: () => cached('line', () => new THREE.MeshStandardMaterial({ color: COLORS.line, roughness: 0.7 })),
  glass: () =>
    cached(
      'glass',
      () =>
        new THREE.MeshStandardMaterial({
          color: '#d8eef6',
          transparent: true,
          opacity: 0.17,
          roughness: 0.05,
          metalness: 0.1,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
    ),
  steel: () => cached('steel', () => new THREE.MeshStandardMaterial({ color: COLORS.steel, roughness: 0.5, metalness: 0.6 })),
  structure: () =>
    cached('structure', () => new THREE.MeshStandardMaterial({ color: COLORS.structure, roughness: 0.6, metalness: 0.5 })),
  /** Malla metálica de un panel de ancho × alto metros (cuadrícula de 20 cm). */
  mesh: (width: number, height: number) =>
    cached(`mesh-${width}x${height}`, () => {
      const map = meshTexture().clone()
      map.repeat.set(width / 0.2, height / 0.2)
      map.needsUpdate = true
      return new THREE.MeshStandardMaterial({
        map,
        color: '#2a2f37',
        transparent: true,
        alphaTest: 0.35,
        side: THREE.DoubleSide,
        metalness: 0.5,
        roughness: 0.6,
      })
    }),
  net: () =>
    cached(
      'net',
      () =>
        new THREE.MeshStandardMaterial({
          map: netTexture(),
          transparent: true,
          alphaTest: 0.3,
          side: THREE.DoubleSide,
        }),
    ),
  concrete: (width: number, depth: number) =>
    cached(`concrete-${width}x${depth}`, () => {
      const map = concreteTexture().clone()
      map.repeat.set(width / 6, depth / 6)
      map.needsUpdate = true
      return new THREE.MeshStandardMaterial({ map, roughness: 0.55, metalness: 0.05 })
    }),
  cladding: (width: number, height: number) =>
    cached(`cladding-${width}x${height}`, () => {
      const map = corrugatedTexture().clone()
      map.repeat.set(width / 1, 1)
      map.needsUpdate = true
      return new THREE.MeshStandardMaterial({
        map,
        color: '#b9c2cc',
        roughness: 0.45,
        metalness: 0.35,
        transparent: true,
        side: THREE.DoubleSide,
      })
    }),
  led: () =>
    cached(
      'led',
      () => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fffbe8', emissiveIntensity: 2.2 }),
    ),
}
