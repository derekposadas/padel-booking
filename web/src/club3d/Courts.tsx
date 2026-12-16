// Las pistas de pádel a escala real (10 × 20 m): césped, líneas, red, cristales, malla, postes,
// las cuatro puertas, pasamanos, bancos y suelo de caucho alrededor. Las piezas repetidas de
// todas las pistas se dibujan juntas (instancias), así cuatro pistas cuestan casi lo mismo que una.
import type { ThreeEvent } from '@react-three/fiber'
import { useMemo, useState } from 'react'
import { furniture } from './furniture'
import { unitBox, unitPlane } from './geometries'
import { Instances, type Placement } from './Instances'
import { COURT, type CourtSpot } from './layout'
import { COLORS, materials } from './materials'
import { signTexture } from './textures'

const HALF_W = COURT.width / 2
const HALF_L = COURT.length / 2
/** Distancia de la línea de saque a la red. */
const SERVICE = 6.95
const LINE = 0.05
const HALF_PI = Math.PI / 2

interface Panel {
  x: number
  y: number
  z: number
  width: number
  height: number
  /** Si el panel va a lo largo del lateral (gira 90°). */
  side: boolean
}

/** Cristales y malla de una pista (en coordenadas locales de la pista). */
function buildPanels() {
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
      // En z = ±2 están las puertas: allí van sus marcos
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

const PANELS = buildPanels()
const POSTS = buildPosts()
/** Las cuatro entradas de la pista: dos por lateral, a 2 m de la red. */
const DOORS = [-1, 1].flatMap((s) => [-2, 2].map((z) => ({ x: s * HALF_W, z, side: s })))
/** Tamaños distintos de panel de malla (cada uno necesita su textura repetida a escala). */
const MESH_SIZES = [...new Set(PANELS.mesh.map((p) => `${p.width}x${p.height}`))]

export interface CourtInfo extends CourtSpot {
  name: string
  freeSlots: number
}

export function Courts({
  courts,
  selectedId,
  onSelect,
}: {
  courts: CourtInfo[]
  selectedId: number | null
  onSelect: (id: number) => void
}) {
  const [hoveredId, setHoveredId] = useState<number | null>(null)

  // Piezas que no dependen de la selección
  const parts = useMemo(() => {
    const at = (c: CourtSpot, x: number, y: number, z: number): [number, number, number] => [c.x + x, y, c.z + z]
    const glass: Placement[] = []
    const mesh = new Map<string, Placement[]>(MESH_SIZES.map((k) => [k, []]))
    const lines: Placement[] = []
    const darkSteel: Placement[] = []
    const nets: Placement[] = []
    const benches: Placement[] = []
    const aprons: Placement[] = []
    for (const c of courts) {
      for (const p of PANELS.glass) {
        glass.push({ position: at(c, p.x, p.y, p.z), rotation: [0, p.side ? HALF_PI : 0, 0], scale: [p.width, p.height, 0.02] })
      }
      for (const p of PANELS.mesh) {
        mesh.get(`${p.width}x${p.height}`)!.push({ position: at(c, p.x, p.y, p.z), rotation: [0, p.side ? HALF_PI : 0, 0], scale: [p.width, p.height, 1] })
      }
      // Líneas: saque a 6,95 m de la red y línea central que asoma 20 cm
      for (const lz of [-SERVICE, SERVICE]) lines.push({ position: at(c, 0, 0.026, lz), scale: [COURT.width, 0.004, LINE] })
      lines.push({ position: at(c, 0, 0.026, 0), scale: [LINE, 0.004, 2 * (SERVICE + 0.2)] })
      // Cinta blanca de la red
      lines.push({ position: at(c, 0, 0.89, 0), scale: [COURT.width - 0.1, 0.05, 0.02] })
      nets.push({ position: at(c, 0, 0.46, 0), scale: [COURT.width - 0.1, 0.88, 1] })
      for (const s of [-1, 1]) {
        // Postes de la red, pasamanos de los laterales y bancos junto a la red
        darkSteel.push({ position: at(c, s * (HALF_W - 0.05), 0.46, 0), scale: [0.08, 0.92, 0.08] })
        darkSteel.push({ position: at(c, s * HALF_W, 3.02, 0), scale: [0.06, 0.05, COURT.length] })
        darkSteel.push({ position: at(c, 0, 4.02, s * HALF_L), scale: [COURT.width, 0.05, 0.06] })
        benches.push({ position: at(c, s * (HALF_W + 0.9), 0, 0), rotation: [0, HALF_PI, 0] })
      }
      // Dinteles de las cuatro puertas
      for (const d of DOORS) darkSteel.push({ position: at(c, d.x, 2.02, d.z), scale: [0.1, 0.06, 1.05] })
      aprons.push({ position: at(c, 0, 0.006, 0), scale: [COURT.width + 3.2, 0.01, COURT.length + 2] })
    }
    return { glass, mesh, lines, darkSteel, nets, benches, aprons }
  }, [courts])

  // Postes y felpudos: se pintan de lima en la pista elegida
  const highlighted = useMemo(() => {
    const posts: Placement[] = []
    const mats: Placement[] = []
    for (const c of courts) {
      const selected = c.id === selectedId
      for (const p of POSTS) {
        posts.push({ position: [c.x + p.x, p.height / 2, c.z + p.z], scale: [0.08, p.height, 0.08], color: selected ? COLORS.lime : COLORS.steel })
      }
      for (const d of DOORS) {
        mats.push({ position: [c.x + d.x + d.side * 0.7, 0.014, c.z + d.z], scale: [1.2, 0.008, 1], color: selected ? COLORS.lime : '#4a5361' })
      }
    }
    return { posts, mats }
  }, [courts, selectedId])

  return (
    <group>
      <Instances geometry={unitBox} material={materials.rubber()} items={parts.aprons} receiveShadow />
      <Instances geometry={unitBox} material={materials.line()} items={parts.lines} />
      <Instances geometry={unitPlane} material={materials.net()} items={parts.nets} castShadow />
      <Instances geometry={unitBox} material={materials.steel()} items={parts.darkSteel} castShadow />
      <Instances geometry={furniture.bench(2)} material={materials.steel()} items={parts.benches} castShadow />
      <Instances geometry={unitBox} material={materials.paint()} items={highlighted.posts} castShadow />
      <Instances geometry={unitBox} material={materials.tinted()} items={highlighted.mats} receiveShadow />
      {[...parts.mesh].map(([size, items]) => {
        const [w, h] = size.split('x').map(Number)
        return <Instances key={size} geometry={unitPlane} material={materials.mesh(w, h)} items={items} castShadow />
      })}
      {/* El cristal va el último: es transparente y debe dibujarse encima de lo demás */}
      <Instances geometry={unitBox} material={materials.glass()} items={parts.glass} />

      {courts.map((c) => (
        <CourtSurface
          key={c.id}
          court={c}
          selected={c.id === selectedId}
          hovered={c.id === hoveredId}
          onSelect={() => onSelect(c.id)}
          onHover={(on) => setHoveredId(on ? c.id : null)}
        />
      ))}
    </group>
  )
}

/** Césped (la parte que se pulsa), rótulo con el nombre y contorno de selección. */
function CourtSurface({
  court,
  selected,
  hovered,
  onSelect,
  onHover,
}: {
  court: CourtInfo
  selected: boolean
  hovered: boolean
  onSelect: () => void
  onHover: (on: boolean) => void
}) {
  const banner = useMemo(() => signTexture(court.name.toUpperCase(), { bg: '#111418', fg: '#ffffff' }), [court.name])
  const statusColor = court.freeSlots === 0 ? COLORS.full : COLORS.free

  return (
    <group position={[court.x, 0, court.z]}>
      <mesh
        rotation-x={-HALF_PI}
        position-y={0.02}
        receiveShadow
        material={materials.turf()}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation()
          onSelect()
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          onHover(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          onHover(false)
          document.body.style.cursor = ''
        }}
      >
        <planeGeometry args={[COURT.width, COURT.length]} />
      </mesh>

      {/* Rótulo con el nombre en los dos fondos */}
      {[-1, 1].map((end) => (
        <mesh key={end} position={[0, 3.5, end * (HALF_L + 0.06)]} rotation-y={end < 0 ? 0 : Math.PI}>
          <planeGeometry args={[4, 1]} />
          <meshBasicMaterial map={banner} toneMapped={false} />
        </mesh>
      ))}

      {(selected || hovered) && <Outline color={selected ? statusColor : '#ffffff'} strong={selected} />}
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
        <mesh key={i} rotation-x={-HALF_PI} position={[bx, 0.03, bz]}>
          <planeGeometry args={[bw, bl]} />
          <meshBasicMaterial color={color} transparent opacity={strong ? 0.95 : 0.45} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
