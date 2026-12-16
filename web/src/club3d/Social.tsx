// Zona social de la nave: recepción, vestuarios, cafetería y bancos de espera. Los muebles que se
// repiten (sillas, mesas, taburetes, botellas, taquillas) se dibujan como instancias. Los tabiques
// de los vestuarios y los cerramientos de la cafetería se pueden ocultar.
import { useMemo } from 'react'
import { furniture } from './furniture'
import { Instances, type Placement } from './Instances'
import type { Box, ClubLayout } from './layout'
import { COLORS, materials } from './materials'
import { Floor, Partition, Plant, Sign } from './pieces'
import { restroomTexture, tileTexture } from './textures'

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
    { name: 'hombres', kind: 'men' as const, from: box.minX, to: midX },
    { name: 'mujeres', kind: 'women' as const, from: midX, to: box.maxX },
  ]

  const furnitureItems = useMemo(() => {
    const lockers: Placement[] = []
    const benches: Placement[] = []
    const showers: { x: number; side: number }[] = []
    for (const room of rooms) {
      const doorX = (room.from + room.to) / 2
      // Taquillas a los lados de la puerta (contra el frente) y duchas al fondo, que es lo que se
      // ve desde el pasillo por encima de los tabiques
      for (const lx of [room.from + 1.6, room.to - 1.6]) lockers.push({ position: [lx, 0, box.minZ + 0.4] })
      benches.push({ position: [doorX, 0, (box.minZ + box.maxZ) / 2 - 0.4] })
      // La ducha está girada media vuelta: el lado local +x queda hacia room.from
      showers.push({ x: room.from + 1.05, side: -1 }, { x: room.to - 1.05, side: 1 })
    }
    return { lockers, benches, showers }
    // rooms se deriva de box
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box.minX, box.maxX, box.minZ, box.maxZ])

  const lockerCount = Math.max(3, Math.floor((midX - box.minX - 2.4) / 2 / 0.4))

  return (
    <group>
      <Floor box={box} color="#a9bccb" y={0.006} roughness={0.35} />
      <Instances geometry={furniture.lockers(lockerCount)} material={materials.tinted()} items={furnitureItems.lockers.map((l) => ({ ...l, color: '#2463c2' }))} castShadow />
      <Instances geometry={furniture.bench(midX - box.minX - 2)} material={materials.wood()} items={furnitureItems.benches} castShadow />
      {furnitureItems.showers.map((s) => (
        <Shower key={s.x} x={s.x} z={box.maxZ} side={s.side} />
      ))}
      {rooms.map((room) => (
        <RestroomSign key={room.name} kind={room.kind} position={[(room.from + room.to) / 2, 3.55, box.minZ]} />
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

/** Placa con el pictograma de hombre o de mujer, visible por las dos caras. */
function RestroomSign({ kind, position }: { kind: 'men' | 'women'; position: [number, number, number] }) {
  const texture = restroomTexture(kind)
  return (
    <group position={position}>
      {[0, Math.PI].map((r) => (
        <mesh key={r} rotation-y={r} position-z={r ? -0.02 : 0.02}>
          <planeGeometry args={[0.9, 0.9]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      ))}
      <mesh>
        <boxGeometry args={[0.94, 0.94, 0.03]} />
        <meshStandardMaterial color="#d9dde3" roughness={0.6} />
      </mesh>
    </group>
  )
}

const SHOWER_WIDTH = 1.1
const SHOWER_DEPTH = 1.1

/**
 * Ducha: pared alicatada, plato con desagüe, columna cromada con rociador de lluvia y grifo,
 * repisa y mampara de cristal. Va pegada al fondo del vestuario (z), mirando hacia dentro (−z).
 */
function Shower({ x, z, side }: { x: number; z: number; side: number }) {
  const tiles = useMemo(() => {
    const map = tileTexture().clone()
    map.repeat.set(SHOWER_WIDTH / 0.15, 2.2 / 0.15)
    map.needsUpdate = true
    return map
  }, [])
  const chrome = materials.chrome()
  // Girada media vuelta: su "delante" (+z local) mira hacia la puerta del vestuario
  return (
    <group position={[x, 0, z - 0.08]} rotation-y={Math.PI}>
      {/* Pared alicatada */}
      <mesh position={[0, 1.1, 0.01]} receiveShadow>
        <planeGeometry args={[SHOWER_WIDTH, 2.2]} />
        <meshStandardMaterial map={tiles} roughness={0.25} />
      </mesh>
      {/* Plato con desagüe */}
      <mesh position={[0, 0.04, SHOWER_DEPTH / 2]} receiveShadow>
        <boxGeometry args={[SHOWER_WIDTH, 0.08, SHOWER_DEPTH]} />
        <meshStandardMaterial color="#f7f8fa" roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.082, SHOWER_DEPTH / 2]} rotation-x={-Math.PI / 2} material={chrome}>
        <circleGeometry args={[0.05, 20]} />
      </mesh>
      {/* Columna, brazo y rociador de lluvia */}
      <mesh position={[0, 1.15, 0.05]} material={chrome}>
        <cylinderGeometry args={[0.014, 0.014, 2.1, 12]} />
      </mesh>
      <mesh position={[0, 2.2, 0.2]} rotation-x={Math.PI / 2} material={chrome}>
        <cylinderGeometry args={[0.012, 0.012, 0.32, 10]} />
      </mesh>
      <mesh position={[0, 2.17, 0.36]} material={chrome}>
        <cylinderGeometry args={[0.13, 0.13, 0.025, 28]} />
      </mesh>
      {/* Grifo mezclador y repisa */}
      <mesh position={[0, 1.05, 0.08]} material={chrome}>
        <boxGeometry args={[0.22, 0.06, 0.07]} />
      </mesh>
      <mesh position={[0.09, 1.1, 0.12]} rotation-x={0.4} material={chrome}>
        <boxGeometry args={[0.02, 0.02, 0.1]} />
      </mesh>
      <mesh position={[-0.35, 1.35, 0.07]} material={chrome}>
        <boxGeometry args={[0.3, 0.02, 0.12]} />
      </mesh>
      {/* Mampara de cristal en el lado de la puerta */}
      <mesh position={[(side * SHOWER_WIDTH) / 2, 1.05, SHOWER_DEPTH / 2]} rotation-y={Math.PI / 2} material={materials.glass()}>
        <boxGeometry args={[SHOWER_DEPTH, 1.9, 0.02]} />
      </mesh>
      <mesh position={[(side * SHOWER_WIDTH) / 2, 2.0, SHOWER_DEPTH / 2]} material={chrome}>
        <boxGeometry args={[0.03, 0.03, SHOWER_DEPTH]} />
      </mesh>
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
