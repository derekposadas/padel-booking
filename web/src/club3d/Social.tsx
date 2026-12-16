// Zona social de la nave: recepción, vestuarios, cafetería y bancos de espera. Los muebles que se
// repiten (sillas, mesas, taburetes, botellas, taquillas) se dibujan como instancias. Los tabiques
// de los vestuarios y los cerramientos de la cafetería se pueden ocultar.
import { useMemo } from 'react'
import { furniture } from './furniture'
import { unitBox } from './geometries'
import { Instances, type Placement } from './Instances'
import type { Box, ClubLayout } from './layout'
import { COLORS, materials } from './materials'
import { Floor, Partition, Plant, Sign } from './pieces'

export function Social({ layout, showWalls }: { layout: ClubLayout; showWalls: boolean }) {
  return (
    <group>
      <Reception x={layout.reception.x} z={layout.reception.z} />
      <ChangingRooms box={layout.changing} showWalls={showWalls} />
      <Cafe box={layout.cafe} showWalls={showWalls} />
      <Waiting layout={layout} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Recepción                                                           */
/* ------------------------------------------------------------------ */

const PADDLE_COLORS = ['#d4f53c', '#2463c2', '#f87171', '#f4f6f8', '#d9a441']

function Reception({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <Sign text="RECEPCIÓN" position={[0.9, 3.1, 0]} width={3} height={0.55} />
      {/* Girado para que el mostrador mire al pasillo de la entrada (el personal queda detrás) */}
      <group rotation-y={-Math.PI / 2}>
        <mesh position={[0, 0.55, -0.9]} castShadow receiveShadow>
          <boxGeometry args={[4.6, 1.1, 0.7]} />
          <meshStandardMaterial color={COLORS.lime} roughness={0.45} />
        </mesh>
        <mesh position={[2, 0.55, 0.2]} castShadow>
          <boxGeometry args={[0.7, 1.1, 1.6]} />
          <meshStandardMaterial color={COLORS.lime} roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.13, -0.9]} material={materials.steel()}>
          <boxGeometry args={[4.8, 0.06, 0.9]} />
        </mesh>
        <mesh position={[2, 1.13, 0.2]} material={materials.steel()}>
          <boxGeometry args={[0.9, 0.06, 1.8]} />
        </mesh>
        <mesh position={[-0.8, 1.42, -0.75]} rotation-x={-0.2}>
          <boxGeometry args={[0.6, 0.38, 0.04]} />
          <meshStandardMaterial color="#111418" emissive="#2463c2" emissiveIntensity={0.6} />
        </mesh>
        {[-0.8, 0.9].map((sx) => (
          <mesh key={sx} geometry={furniture.stool()} position={[sx, 0, 0.1]} material={materials.steel()} castShadow />
        ))}
        {/* Expositor de palas detrás del mostrador */}
        <mesh position={[0, 1.4, 1.95]} receiveShadow>
          <boxGeometry args={[4, 2.2, 0.15]} />
          <meshStandardMaterial color="#2b3038" roughness={0.7} />
        </mesh>
        {PADDLE_COLORS.map((color, i) => (
          <group key={i} position={[-1.5 + i * 0.75, 1.5, 1.85]} rotation-x={Math.PI / 2}>
            <mesh>
              <cylinderGeometry args={[0.24, 0.24, 0.04, 20]} />
              <meshStandardMaterial color={color} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.38]}>
              <boxGeometry args={[0.06, 0.04, 0.32]} />
              <meshStandardMaterial color="#111418" />
            </mesh>
          </group>
        ))}
        <Plant x={-2.8} z={-0.9} />
      </group>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Vestuarios                                                          */
/* ------------------------------------------------------------------ */

function ChangingRooms({ box, showWalls }: { box: Box; showWalls: boolean }) {
  const midX = (box.minX + box.maxX) / 2
  const doorWidth = 1.2
  const rooms = [
    { name: 'VESTUARIO · HOMBRES', from: box.minX, to: midX },
    { name: 'VESTUARIO · MUJERES', from: midX, to: box.maxX },
  ]

  const furnitureItems = useMemo(() => {
    const lockers: Placement[] = []
    const benches: Placement[] = []
    const trays: Placement[] = []
    const showerHeads: Placement[] = []
    for (const room of rooms) {
      const doorX = (room.from + room.to) / 2
      lockers.push({ position: [doorX, 0, box.maxZ - 0.6], rotation: [0, Math.PI, 0] })
      benches.push({ position: [doorX, 0, (box.minZ + box.maxZ) / 2 + 0.6] })
      for (const sx of [room.from + 1.1, room.to - 1.1]) {
        trays.push({ position: [sx, 0.03, box.minZ + 1.4], scale: [1.4, 0.06, 1.4] })
        showerHeads.push({ position: [sx, 2.1, box.minZ + 0.8], scale: [0.25, 0.05, 0.25] })
      }
    }
    return { lockers, benches, trays, showerHeads }
    // rooms se deriva de box
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box.minX, box.maxX, box.minZ, box.maxZ])

  const lockerCount = Math.max(4, Math.floor((midX - box.minX - 1.4) / 0.4))

  return (
    <group>
      <Floor box={box} color="#a9bccb" y={0.006} roughness={0.35} />
      <Instances geometry={furniture.lockers(lockerCount)} material={materials.tinted()} items={furnitureItems.lockers.map((l) => ({ ...l, color: '#2463c2' }))} castShadow />
      <Instances geometry={furniture.bench(midX - box.minX - 2)} material={materials.wood()} items={furnitureItems.benches} castShadow />
      <Instances geometry={unitBox} material={materials.plaster()} items={furnitureItems.trays} receiveShadow />
      <Instances geometry={unitBox} material={materials.steel()} items={furnitureItems.showerHeads} />
      {rooms.map((room) => (
        <Sign key={room.name} text={room.name} position={[(room.from + room.to) / 2, 3.4, box.minZ]} width={3.6} height={0.5} bg="#1c2027" />
      ))}
      {showWalls && (
        <group>
          {/* Tabiques sin techo, con el hueco de la puerta en el frente */}
          <Partition from={[box.minX, box.minZ]} to={[box.minX, box.maxZ]} />
          <Partition from={[midX, box.minZ]} to={[midX, box.maxZ]} />
          <Partition from={[box.maxX, box.minZ]} to={[box.maxX, box.maxZ]} />
          {rooms.map((room) => {
            const doorX = (room.from + room.to) / 2
            return (
              <group key={room.name}>
                <Partition from={[room.from, box.minZ]} to={[doorX - doorWidth / 2, box.minZ]} />
                <Partition from={[doorX + doorWidth / 2, box.minZ]} to={[room.to, box.minZ]} />
              </group>
            )
          })}
        </group>
      )}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Cafetería                                                           */
/* ------------------------------------------------------------------ */

const CHAIRS = [
  { dx: 0, dz: -0.62, r: 0 },
  { dx: 0, dz: 0.62, r: Math.PI },
  { dx: -0.62, dz: 0, r: Math.PI / 2 },
  { dx: 0.62, dz: 0, r: -Math.PI / 2 },
]
const BOTTLE_COLORS = ['#2f7d4f', '#a33b2a', '#d9a441', '#e9e4dc']
const CAFE_WALL_HEIGHT = 3

function Cafe({ box, showWalls }: { box: Box; showWalls: boolean }) {
  const width = box.maxX - box.minX
  const counterZ = box.maxZ - 2.4
  const counterLength = Math.min(10, width - 4)
  const counterX = (box.minX + box.maxX) / 2 + 1
  const midX = (box.minX + box.maxX) / 2
  const doorZ = box.minZ + 2.5

  // Mesas en cuadrícula entre la cristalera (con vistas a las pistas) y la barra
  const items = useMemo(() => {
    const tops: Placement[] = []
    const bases: Placement[] = []
    const frames: Placement[] = []
    const seats: Placement[] = []
    let i = 0
    for (let z = box.minZ + 1.8; z <= counterZ - 3; z += 3) {
      for (let x = box.minX + 1.8; x <= box.maxX - 1.6; x += 3.2) {
        tops.push({ position: [x, 0, z] })
        bases.push({ position: [x, 0, z] })
        for (const c of CHAIRS) {
          // Cada silla mira hacia su mesa: el respaldo queda hacia fuera
          frames.push({ position: [x + c.dx, 0, z + c.dz], rotation: [0, c.r, 0] })
          seats.push({ position: [x + c.dx, 0, z + c.dz], rotation: [0, c.r, 0], color: i % 3 === 0 ? COLORS.lime : '#2b3038' })
        }
        i++
      }
    }
    const stools: Placement[] = Array.from({ length: Math.floor(counterLength / 1.1) }, (_, k) => ({
      position: [counterX - counterLength / 2 + 0.7 + k * 1.1, 0, counterZ - 0.85],
    }))
    const bottles: Placement[] = [1.3, 1.9, 2.5].flatMap((y, row) =>
      Array.from({ length: 12 }, (_, k) => ({
        position: [counterX - counterLength / 2 + 0.6 + (k * (counterLength - 1.2)) / 11, y + 0.14, counterZ + 1.75] as [number, number, number],
        scale: [0.1, 0.28, 0.1] as [number, number, number],
        color: BOTTLE_COLORS[(k + row) % BOTTLE_COLORS.length],
      })),
    )
    return { tops, bases, frames, seats, stools, bottles }
  }, [box.minX, box.maxX, box.minZ, counterZ, counterLength, counterX])

  return (
    <group>
      <Floor box={box} color={COLORS.wood} y={0.006} roughness={0.45} />

      <Instances geometry={furniture.tableTop()} material={materials.plaster()} items={items.tops} castShadow />
      <Instances geometry={furniture.tableBase()} material={materials.steel()} items={items.bases} />
      <Instances geometry={furniture.chairFrame()} material={materials.steel()} items={items.frames} />
      <Instances geometry={furniture.chairSeat()} material={materials.tinted()} items={items.seats} castShadow />
      <Instances geometry={furniture.stool()} material={materials.steel()} items={items.stools} castShadow />
      <Instances geometry={furniture.bottle()} material={materials.tinted()} items={items.bottles} />

      {/* Barra con frente iluminado, cafetera, estanterías y nevera */}
      <group position={[counterX, 0, counterZ]}>
        <mesh position-y={0.55} castShadow receiveShadow>
          <boxGeometry args={[counterLength, 1.1, 0.8]} />
          <meshStandardMaterial color="#2b3038" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.55, -0.41]}>
          <boxGeometry args={[counterLength, 0.08, 0.02]} />
          <meshStandardMaterial color={COLORS.lime} emissive={COLORS.lime} emissiveIntensity={1.2} toneMapped={false} />
        </mesh>
        <mesh position-y={1.13} material={materials.wood()}>
          <boxGeometry args={[counterLength + 0.2, 0.06, 1]} />
        </mesh>
        <mesh position={[counterLength / 2 - 0.8, 1.42, 0.1]} castShadow>
          <boxGeometry args={[0.7, 0.5, 0.45]} />
          <meshStandardMaterial color="#c9ced4" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.6, 1.95]}>
          <boxGeometry args={[counterLength, 3.2, 0.3]} />
          <meshStandardMaterial color="#3a3026" roughness={0.7} />
        </mesh>
        <mesh position={[-counterLength / 2 - 0.9, 1, 1.6]} castShadow>
          <boxGeometry args={[1.2, 2, 0.8]} />
          <meshStandardMaterial color="#e9eef2" metalness={0.5} roughness={0.25} />
        </mesh>
        <Sign text="CAFETERÍA" position={[0, 3.4, 0.4]} width={4.4} height={0.8} bg="#1c2027" fg={COLORS.lime} />
      </group>

      <Plant x={box.minX + 0.6} z={box.maxZ - 0.6} />
      <Plant x={box.maxX - 0.6} z={box.minZ + 0.6} />
      <Plant x={box.minX + 0.6} z={box.minZ + 0.6} />

      {showWalls ? (
        <group>
          {/* Cristalera hacia las pistas, con puerta en el centro */}
          {[
            [box.minX, midX - 0.9],
            [midX + 0.9, box.maxX],
          ].map(([from, to]) => (
            <group key={from}>
              <mesh position={[(from + to) / 2, CAFE_WALL_HEIGHT / 2, box.minZ]} material={materials.glass()}>
                <boxGeometry args={[to - from, CAFE_WALL_HEIGHT, 0.03]} />
              </mesh>
              {/* Montantes cada 1,5 m */}
              {Array.from({ length: Math.floor((to - from) / 1.5) + 1 }, (_, k) => (
                <mesh key={k} position={[from + k * 1.5, CAFE_WALL_HEIGHT / 2, box.minZ]} material={materials.steel()}>
                  <boxGeometry args={[0.06, CAFE_WALL_HEIGHT, 0.08]} />
                </mesh>
              ))}
            </group>
          ))}
          <mesh position={[(box.minX + box.maxX) / 2, CAFE_WALL_HEIGHT, box.minZ]} material={materials.steel()}>
            <boxGeometry args={[width, 0.08, 0.1]} />
          </mesh>
          {/* Tabique del lado de la entrada, con puerta junto a la cristalera */}
          <Partition from={[box.minX, doorZ + 0.8]} to={[box.minX, box.maxZ]} height={CAFE_WALL_HEIGHT} />
          <Partition from={[box.minX, box.minZ]} to={[box.minX, doorZ - 0.8]} height={CAFE_WALL_HEIGHT} />
        </group>
      ) : (
        // Sin cerramientos queda una barandilla baja para que no parezca que falta algo
        <mesh position={[(box.minX + box.maxX) / 2, 1.1, box.minZ]} material={materials.steel()}>
          <boxGeometry args={[width, 0.05, 0.08]} />
        </mesh>
      )}
    </group>
  )
}

/** Bancos de espera frente a las pistas, entre los vestuarios y la recepción. */
function Waiting({ layout }: { layout: ClubLayout }) {
  const items = useMemo(() => {
    const z = layout.social.minZ + 1.2
    const list: Placement[] = []
    for (let x = layout.changing.minX + 2.75; x <= layout.reception.x - 4.25; x += 3.2) list.push({ position: [x, 0, z] })
    return list
  }, [layout.social.minZ, layout.changing.minX, layout.reception.x])
  return <Instances geometry={furniture.bench(2.5)} material={materials.wood()} items={items} castShadow />
}
