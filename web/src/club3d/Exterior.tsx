// Lo que hay fuera de la nave: plaza de acceso, aparcamiento con coches, carretera, aceras,
// farolas, árboles, seto y el tótem del club. Solo se dibuja con las paredes ocultas (la cámara
// sigue dentro de la nave), así que no cuesta nada mientras las paredes están puestas.
import { useMemo } from 'react'
import { furniture } from './furniture'
import { unitBox } from './geometries'
import { Instances, type Placement } from './Instances'
import type { Box, ClubLayout } from './layout'
import { COLORS, materials } from './materials'
import { Floor, Sign } from './pieces'

const CAR_COLORS = ['#c0392b', '#f4f6f8', '#2463c2', '#2b3038', '#d9a441', '#9aa3ad', '#1f8a5f']
const SPACE = 2.6
const PLAZA_DEPTH = 5

export function Exterior({ layout }: { layout: ClubLayout }) {
  const { hall, parking, entrance } = layout
  const cx = (hall.minX + hall.maxX) / 2
  const lotMinZ = parking.minZ + PLAZA_DEPTH
  const roadZ = parking.maxZ + 4.5

  const items = useMemo(() => {
    // Plazas de aparcamiento a los dos lados del paso de peatones
    const stripes: Placement[] = []
    const bodies: Placement[] = []
    const glass: Placement[] = []
    const wheels: Placement[] = []
    const rows = [lotMinZ + 3, lotMinZ + 9.5]
    let n = 0
    for (const rowZ of rows) {
      for (let x = parking.minX + 2; x <= parking.maxX - 2; x += SPACE) {
        if (Math.abs(x - entrance.x) < 5) continue
        stripes.push({ position: [x - SPACE / 2, 0.012, rowZ], scale: [0.1, 0.004, 5] })
        n++
        // Algunas plazas libres para que parezca un día normal
        if (n % 3 === 0) continue
        const rotation: [number, number, number] = [0, n % 2 ? Math.PI / 2 : -Math.PI / 2, 0]
        bodies.push({ position: [x, 0, rowZ], rotation, color: CAR_COLORS[n % CAR_COLORS.length] })
        glass.push({ position: [x, 0, rowZ], rotation })
        wheels.push({ position: [x, 0, rowZ], rotation })
      }
    }
    // Paso de cebra de la entrada a la carretera
    const zebra: Placement[] = []
    for (let i = 0; i < 6; i++) zebra.push({ position: [entrance.x - 2.5 + i, 0.012, (lotMinZ + parking.maxZ) / 2], scale: [0.5, 0.004, parking.maxZ - lotMinZ] })
    // Línea discontinua de la carretera
    const lane: Placement[] = []
    for (let x = hall.minX - 30; x <= hall.maxX + 30; x += 6) lane.push({ position: [x, 0.012, roadZ], scale: [3, 0.004, 0.15] })

    // Farolas a lo largo de la acera y del aparcamiento
    const lamps: Placement[] = []
    for (let x = hall.minX; x <= hall.maxX; x += 14) lamps.push({ position: [x, 0, parking.maxZ + 1], rotation: [0, -Math.PI / 2, 0] })

    // Árboles alrededor de la parcela
    const trees: Placement[] = []
    const add = (x: number, z: number, s: number) => trees.push({ position: [x, 0, z], scale: [s, s, s] })
    for (let x = hall.minX - 4; x <= hall.maxX + 4; x += 8) add(x + ((x * 7) % 3), hall.minZ - 7, 0.85 + (Math.abs(x * 13) % 5) / 12)
    for (let z = hall.minZ; z <= parking.maxZ; z += 8) {
      add(hall.minX - 7, z, 0.9 + (Math.abs(z) % 3) / 10)
      add(hall.maxX + 7, z + 3, 0.85 + (Math.abs(z) % 4) / 10)
    }
    // Seto bajo entre la plaza y el aparcamiento
    const hedges: Placement[] = [
      { position: [(parking.minX + entrance.x - 5) / 2, 0.45, lotMinZ - 0.4], scale: [entrance.x - 5 - parking.minX, 0.9, 0.8] },
      { position: [(parking.maxX + entrance.x + 5) / 2, 0.45, lotMinZ - 0.4], scale: [parking.maxX - entrance.x - 5, 0.9, 0.8] },
    ]
    return { stripes, bodies, glass, wheels, zebra, lane, lamps, trees, hedges }
  }, [hall, parking, entrance, lotMinZ, roadZ])

  const asphalt: Box = { ...parking, minZ: lotMinZ }

  return (
    <group>
      {/* Terreno, plaza, aparcamiento, acera y carretera */}
      <mesh rotation-x={-Math.PI / 2} position={[cx, -0.02, (hall.minZ + parking.maxZ) / 2]} receiveShadow>
        <planeGeometry args={[hall.maxX - hall.minX + 90, parking.maxZ - hall.minZ + 70]} />
        <meshStandardMaterial color="#4c5a3e" roughness={1} />
      </mesh>
      <Floor box={{ ...parking, maxZ: lotMinZ }} color="#b9b6ae" y={-0.004} roughness={0.85} />
      <Floor box={asphalt} color="#3a3d42" y={-0.004} roughness={0.95} />
      <Floor box={{ minX: hall.minX - 40, maxX: hall.maxX + 40, minZ: parking.maxZ, maxZ: parking.maxZ + 2 }} color="#a9a69e" y={-0.004} />
      <Floor box={{ minX: hall.minX - 40, maxX: hall.maxX + 40, minZ: parking.maxZ + 2, maxZ: parking.maxZ + 7 }} color="#2e3135" y={-0.006} />

      <Instances geometry={unitBox} material={materials.line()} items={[...items.stripes, ...items.zebra, ...items.lane]} />
      <Instances geometry={furniture.carBody()} material={materials.carPaint()} items={items.bodies} />
      <Instances geometry={furniture.carGlass()} material={materials.carGlass()} items={items.glass} />
      <Instances geometry={furniture.carWheels()} material={materials.tyre()} items={items.wheels} />
      <Instances geometry={furniture.lampPost()} material={materials.steel()} items={items.lamps} />
      <Instances geometry={furniture.lampHead()} material={materials.led()} items={items.lamps} />
      <Instances geometry={furniture.treeTrunk()} material={materials.bark()} items={items.trees} />
      <Instances geometry={furniture.treeCrown()} material={materials.leaves()} items={items.trees} />
      <Instances geometry={unitBox} material={materials.leaves()} items={items.hedges} />

      {/* Tótem con el nombre del club junto a la plaza */}
      <group position={[entrance.x - 8, 0, parking.minZ + 2]}>
        <mesh position-y={1.6}>
          <boxGeometry args={[1.2, 3.2, 0.4]} />
          <meshStandardMaterial color="#1c2027" roughness={0.5} />
        </mesh>
        <Sign text="PADEL" position={[0, 2.4, 0.22]} width={1} height={0.4} bg="#1c2027" fg={COLORS.lime} />
        <Sign text="BOOKING" position={[0, 1.9, 0.22]} width={1} height={0.4} bg="#1c2027" />
      </group>

      {/* Marquesina de la entrada, por fuera */}
      <mesh position={[entrance.x, 3.7, hall.maxZ + 1.6]} castShadow>
        <boxGeometry args={[entrance.width + 3, 0.22, 3.2]} />
        <meshStandardMaterial color="#1c2027" roughness={0.6} />
      </mesh>
      <Sign
        text="PADEL BOOKING CLUB"
        position={[entrance.x, 5, hall.maxZ + 0.1]}
        width={11}
        height={1.4}
        bg="#0d0f12"
        fg={COLORS.lime}
      />
    </group>
  )
}
