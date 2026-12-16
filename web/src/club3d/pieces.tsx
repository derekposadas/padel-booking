// Piezas pequeñas reutilizables de la escena: rótulos, suelos, tabiques y plantas.
import { furniture } from './furniture'
import type { Box } from './layout'
import { center } from './layout'
import { materials } from './materials'
import { signTexture } from './textures'

/** Rótulo visible por las dos caras (uno de una sola cara se vería al revés por detrás). */
export function Sign({
  text,
  position,
  width,
  height,
  bg = '#111418',
  fg = '#ffffff',
  rotationY = 0,
}: {
  text: string
  position: [number, number, number]
  width: number
  height: number
  bg?: string
  fg?: string
  rotationY?: number
}) {
  const texture = signTexture(text, { bg, fg, width: 1024, height: Math.max(64, Math.round((1024 * height) / width)) })
  return (
    <group position={position} rotation-y={rotationY}>
      {[0, Math.PI].map((r) => (
        <mesh key={r} rotation-y={r} position-z={r ? -0.01 : 0.01}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

export function Floor({ box, color, y = 0.008, roughness = 0.8 }: { box: Box; color: string; y?: number; roughness?: number }) {
  const c = center(box)
  return (
    <mesh rotation-x={-Math.PI / 2} position={[c.x, y, c.z]} receiveShadow>
      <planeGeometry args={[box.maxX - box.minX, box.maxZ - box.minZ]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  )
}

/** Tabique entre dos puntos del suelo. */
export function Partition({ from, to, height = 3 }: { from: [number, number]; to: [number, number]; height?: number }) {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  return (
    <mesh
      position={[(from[0] + to[0]) / 2, height / 2, (from[1] + to[1]) / 2]}
      rotation-y={-Math.atan2(dz, dx)}
      material={materials.plaster()}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[Math.hypot(dx, dz), height, 0.12]} />
    </mesh>
  )
}

export function Plant({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={furniture.pot()} castShadow>
        <meshStandardMaterial color="#e9e4dc" roughness={0.6} />
      </mesh>
      <mesh geometry={furniture.plant()} castShadow>
        <meshStandardMaterial color="#3f7a45" roughness={0.8} flatShading />
      </mesh>
    </group>
  )
}
