// Pista de pádel modelada a escala real (10 × 20 m): césped, líneas, red, cristales,
// malla metálica, postes y, en las exteriores, torres de iluminación.
import type { ThreeEvent } from '@react-three/fiber'
import { useMemo, useState } from 'react'
import { furniture } from './furniture'
import { COURT } from './layout'
import { COLORS, materials } from './materials'
import { signTexture } from './textures'

const HALF_W = COURT.width / 2
const HALF_L = COURT.length / 2
/** Distancia de la línea de saque a la red. */
const SERVICE = 6.95
const LINE = 0.05

interface Panel {
  x: number
  y: number
  z: number
  width: number
  height: number
  /** Si el panel va a lo largo del lateral (gira 90°). */
  side: boolean
}

/** Cristales y malla de una pista (todo en coordenadas locales de la pista). */
function buildWalls() {
  const glass: Panel[] = []
  const mesh: Panel[] = []
  for (const end of [-1, 1]) {
    // Fondos: 3 m de cristal y 1 m de malla encima
    glass.push({ x: 0, y: 1.5, z: end * HALF_L, width: COURT.width, height: 3, side: false })
    mesh.push({ x: 0, y: 3.5, z: end * HALF_L, width: COURT.width, height: 1, side: false })
    for (const s of [-1, 1]) {
      const x = s * HALF_W
      // Laterales: 2 m de cristal a 3 m de alto y otros 2 m escalonados a 2 m con malla encima
      glass.push({ x, y: 1.5, z: end * (HALF_L - 1), width: 2, height: 3, side: true })
      glass.push({ x, y: 1, z: end * (HALF_L - 3), width: 2, height: 2, side: true })
      mesh.push({ x, y: 2.5, z: end * (HALF_L - 3), width: 2, height: 1, side: true })
    }
  }
  // Tramo central de los laterales: malla de 3 m con dos puertas por lado junto a la red
  for (const s of [-1, 1]) {
    const x = s * HALF_W
    for (const [from, to] of [
      [-6, -2.5],
      [-1.5, 1.5],
      [2.5, 6],
    ]) {
      mesh.push({ x, y: 1.5, z: (from + to) / 2, width: to - from, height: 3, side: true })
    }
    for (const z of [-2, 2]) mesh.push({ x, y: 2.5, z, width: 1, height: 1, side: true })
  }
  return { glass, mesh }
}

function buildPosts() {
  const posts: { x: number; z: number; height: number }[] = []
  for (const s of [-1, 1]) {
    for (let z = -HALF_L; z <= HALF_L; z += 2) {
      // En z = ±2 están las puertas: allí van los marcos (ver DOORS)
      if (Math.abs(z) === 2) continue
      posts.push({ x: s * HALF_W, z, height: Math.abs(z) === HALF_L ? 4 : 3 })
    }
    for (const z of [-2.5, -1.5, 1.5, 2.5]) posts.push({ x: s * HALF_W, z, height: 3 })
  }
  for (const end of [-1, 1]) {
    for (const x of [-3, -1, 1, 3]) posts.push({ x, z: end * HALF_L, height: 4 })
  }
  return posts
}

const WALLS = buildWalls()
const POSTS = buildPosts()
/** Las cuatro entradas de la pista: dos por lateral, a 2 m de la red. */
const DOORS = [-1, 1].flatMap((s) => [-2, 2].map((z) => ({ x: s * HALF_W, z, side: s })))

export interface PadelCourtProps {
  name: string
  x: number
  z: number
  indoor: boolean
  freeSlots: number
  selected: boolean
  onSelect: () => void
}

export function PadelCourt({ name, x, z, indoor, freeSlots, selected, onSelect }: PadelCourtProps) {
  const [hovered, setHovered] = useState(false)
  const full = freeSlots === 0
  const banner = useMemo(() => signTexture(name.toUpperCase(), { bg: '#111418', fg: '#ffffff' }), [name])
  const statusColor = full ? COLORS.full : COLORS.free

  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelect()
  }
  const over = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation()
    setHovered(true)
    document.body.style.cursor = 'pointer'
  }
  const out = () => {
    setHovered(false)
    document.body.style.cursor = ''
  }

  return (
    <group position={[x, 0, z]}>
      {/* Se selecciona pulsando el césped (o la etiqueta flotante) */}
      <mesh
        rotation-x={-Math.PI / 2}
        position-y={0.02}
        receiveShadow
        material={materials.turf(indoor)}
        onClick={select}
        onPointerOver={over}
        onPointerOut={out}
      >
        <planeGeometry args={[COURT.width, COURT.length]} />
      </mesh>

      {/* Líneas: saque a 6,95 m de la red y línea central que asoma 20 cm */}
      {[-SERVICE, SERVICE].map((lz) => (
        <mesh key={lz} rotation-x={-Math.PI / 2} position={[0, 0.03, lz]} material={materials.line()}>
          <planeGeometry args={[COURT.width, LINE]} />
        </mesh>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.03, 0]} material={materials.line()}>
        <planeGeometry args={[LINE, 2 * (SERVICE + 0.2)]} />
      </mesh>

      {/* Red: 88 cm en el centro, 92 cm en los postes */}
      <mesh position={[0, 0.46, 0]} material={materials.net()} castShadow>
        <planeGeometry args={[COURT.width - 0.1, 0.88]} />
      </mesh>
      <mesh position={[0, 0.89, 0]} material={materials.line()}>
        <boxGeometry args={[COURT.width - 0.1, 0.05, 0.02]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (HALF_W - 0.05), 0.46, 0]} material={materials.steel()} castShadow>
          <boxGeometry args={[0.08, 0.92, 0.08]} />
        </mesh>
      ))}

      {WALLS.glass.map((p, i) => (
        <mesh key={`g${i}`} position={[p.x, p.y, p.z]} rotation-y={p.side ? Math.PI / 2 : 0} material={materials.glass()}>
          <boxGeometry args={[p.width, p.height, 0.02]} />
        </mesh>
      ))}
      {WALLS.mesh.map((p, i) => (
        <mesh
          key={`m${i}`}
          position={[p.x, p.y, p.z]}
          rotation-y={p.side ? Math.PI / 2 : 0}
          material={materials.mesh(p.width, p.height)}
          castShadow
        >
          <planeGeometry args={[p.width, p.height]} />
        </mesh>
      ))}
      {POSTS.map((p, i) => (
        <mesh
          key={`p${i}`}
          position={[p.x, p.height / 2, p.z]}
          castShadow
          material={selected ? undefined : materials.steel()}
        >
          <boxGeometry args={[0.08, p.height, 0.08]} />
          {selected && <meshStandardMaterial color={COLORS.free} emissive={COLORS.free} emissiveIntensity={0.35} />}
        </mesh>
      ))}

      {/* Rótulo con el nombre sobre el cristal del fondo */}
      <mesh position={[0, 3.5, -HALF_L - 0.06]}>
        <planeGeometry args={[4, 1]} />
        <meshBasicMaterial map={banner} toneMapped={false} />
      </mesh>

      {/* Contorno en el suelo: verde lima si está seleccionada, blanco al pasar por encima */}
      {(selected || hovered) && <Outline color={selected ? statusColor : '#ffffff'} strong={selected} />}

      <CourtDetails selected={selected} />

      {!indoor && <LightTowers />}

    </group>
  )
}

function Outline({ color, strong }: { color: string; strong: boolean }) {
  const pad = 0.6
  const w = COURT.width + pad * 2
  const l = COURT.length + pad * 2
  const t = 0.3
  const bars: [number, number, number, number][] = [
    [0, -l / 2, w, t],
    [0, l / 2, w, t],
    [-w / 2, 0, t, l],
    [w / 2, 0, t, l],
  ]
  return (
    <group>
      {bars.map(([bx, bz, bw, bl], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[bx, 0.04, bz]}>
          <planeGeometry args={[bw, bl]} />
          <meshBasicMaterial color={color} transparent opacity={strong ? 0.95 : 0.45} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

/** Cuatro torres de luz en las pistas exteriores. */
function LightTowers() {
  return (
    <group>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`} position={[sx * (HALF_W + 0.6), 0, sz * 6]}>
            <mesh position-y={3.5} material={materials.steel()} castShadow>
              <cylinderGeometry args={[0.07, 0.1, 7, 8]} />
            </mesh>
            <mesh position={[-sx * 0.45, 7, 0]} rotation-z={sx * 0.35} material={materials.led()}>
              <boxGeometry args={[0.9, 0.12, 0.5]} />
            </mesh>
          </group>
        )),
      )}
    </group>
  )
}

/**
 * Detalles alrededor de la pista: suelo de caucho, marcos de las puertas con su felpudo,
 * pasamanos sobre la malla y un banco a cada lado de la red para dejar las palas.
 */
function CourtDetails({ selected }: { selected: boolean }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.012} receiveShadow>
        <planeGeometry args={[COURT.width + 3.2, COURT.length + 2]} />
        <meshStandardMaterial color="#2c333d" roughness={0.95} />
      </mesh>

      {DOORS.map((d) => (
        <group key={`${d.x}${d.z}`} position={[d.x, 0, d.z]}>
          {/* Dintel del marco de la puerta */}
          <mesh position-y={2.02} material={materials.steel()}>
            <boxGeometry args={[0.1, 0.06, 1.05]} />
          </mesh>
          {/* Felpudo de caucho en la entrada (lima en la pista elegida) */}
          <mesh rotation-x={-Math.PI / 2} position={[d.side * 0.7, 0.016, 0]}>
            <planeGeometry args={[1.2, 1]} />
            <meshStandardMaterial color={selected ? COLORS.free : '#4a5361'} roughness={1} />
          </mesh>
        </group>
      ))}

      {/* Pasamanos: remate superior de laterales (3 m) y fondos (4 m) */}
      {[-1, 1].map((s) => (
        <mesh key={`rs${s}`} position={[s * HALF_W, 3.02, 0]} material={materials.steel()}>
          <boxGeometry args={[0.06, 0.05, COURT.length]} />
        </mesh>
      ))}
      {[-1, 1].map((end) => (
        <mesh key={`rb${end}`} position={[0, 4.02, end * HALF_L]} material={materials.steel()}>
          <boxGeometry args={[COURT.width, 0.05, 0.06]} />
        </mesh>
      ))}

      {/* Bancos junto a la red, por fuera de la malla */}
      {[-1, 1].map((s) => (
        <mesh
          key={`b${s}`}
          geometry={furniture.bench(2)}
          position={[s * (HALF_W + 0.9), 0, 0]}
          rotation-y={Math.PI / 2}
          material={materials.steel()}
          castShadow
        />
      ))}
    </group>
  )
}
