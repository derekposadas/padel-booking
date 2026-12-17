// Tienda de palas y accesorios dentro de la nave: escaparate de cristal hacia el pasillo, pared
// expositora con palas (los mismos modelos que se venden), góndolas con botes de pelotas y
// paleteros, mostrador con caja y rótulo.
import { useMemo } from 'react'
import { paddleHeadGeometry } from '../shop/productModels'
import { furniture } from './furniture'
import { unitBox } from './geometries'
import { Instances, type Placement } from './Instances'
import type { Box } from './layout'
import { COLORS, materials } from './materials'
import { Floor, Partition, Plant, Sign } from './pieces'

const WALL_HEIGHT = 3
const PADDLE_COLORS = ['#2463c2', '#d4f53c', '#e5484d', '#f4f6f8', '#15181d', '#d9a441']
/** Las palas del expositor son algo más grandes que las reales para que se distingan de lejos. */
const DISPLAY_SCALE = 1.6
const VARIANTS = ['ROUND', 'TEARDROP', 'DIAMOND'] as const

export function Shop3D({ box, showWalls }: { box: Box; showWalls: boolean }) {
  const width = box.maxX - box.minX
  const midX = (box.minX + box.maxX) / 2
  const backZ = box.maxZ - 0.25

  // Una geometría por forma de pala; cada copia lleva su color
  const heads = useMemo(() => VARIANTS.map((v) => paddleHeadGeometry(v)), [])

  const display = useMemo(() => {
    const byVariant: Placement[][] = VARIANTS.map(() => [])
    const handles: Placement[] = []
    const columns = Math.max(3, Math.floor((width - 2) / 0.65))
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < columns; col++) {
        const x = box.minX + 1 + col * ((width - 2) / (columns - 1))
        const y = 1.0 + row * 0.95
        const v = (col + row) % VARIANTS.length
        byVariant[v].push({
          position: [x, y, backZ - 0.06],
          rotation: [0, Math.PI, 0],
          scale: [DISPLAY_SCALE, DISPLAY_SCALE, DISPLAY_SCALE],
          color: PADDLE_COLORS[(col * 2 + row) % PADDLE_COLORS.length],
        })
        // El cuerpo empieza en el arranque del mango: el mango va justo debajo
        handles.push({ position: [x, y - 0.11, backZ - 0.06], scale: [0.05, 0.22, 0.05] })
      }
    }
    return { byVariant, handles }
  }, [box.minX, width, backZ])

  // Góndolas en el centro: dos baldas con botes de pelotas y paleteros
  const gondola = useMemo(() => {
    const shelves: Placement[] = []
    const tubes: Placement[] = []
    const bags: Placement[] = []
    const gz = (box.minZ + box.maxZ) / 2 + 0.5
    for (const gx of [midX - 1.6, midX + 1.6]) {
      shelves.push({ position: [gx, 0.45, gz], scale: [2.4, 0.9, 0.7] })
      shelves.push({ position: [gx, 1.2, gz], scale: [2.4, 0.04, 0.6] })
      for (let i = 0; i < 8; i++) {
        tubes.push({ position: [gx - 1 + (i % 8) * 0.28, 1.33, gz - 0.12], scale: [0.08, 0.22, 0.08], color: '#e4f04a' })
      }
      for (let i = 0; i < 3; i++) {
        bags.push({ position: [gx - 0.8 + i * 0.8, 1.42, gz + 0.12], scale: [0.62, 0.4, 0.22], color: i === 1 ? COLORS.lime : '#15181d' })
      }
    }
    return { shelves, tubes, bags }
  }, [box.minZ, box.maxZ, midX])

  return (
    <group>
      <Floor box={box} color="#e7e4de" y={0.006} roughness={0.3} />

      {/* Pared expositora con las palas */}
      <mesh position={[midX, 1.6, backZ]} receiveShadow>
        <boxGeometry args={[width - 0.4, 3.2, 0.12]} />
        <meshStandardMaterial color="#1c2027" roughness={0.6} />
      </mesh>
      {heads.map((geometry, v) => (
        <Instances key={v} geometry={geometry} material={materials.paddleFace()} items={display.byVariant[v]} />
      ))}
      <Instances geometry={unitBox} material={materials.steel()} items={display.handles} />

      <Instances geometry={unitBox} material={materials.plaster()} items={gondola.shelves} castShadow receiveShadow />
      <Instances geometry={furniture.bottle()} material={materials.tinted()} items={gondola.tubes} />
      <Instances geometry={unitBox} material={materials.tinted()} items={gondola.bags} castShadow />

      {/* Mostrador con caja registradora */}
      <group position={[box.minX + 1.6, 0, box.minZ + 2.4]}>
        <mesh position-y={0.55} castShadow receiveShadow>
          <boxGeometry args={[2.4, 1.1, 0.8]} />
          <meshStandardMaterial color={COLORS.lime} roughness={0.45} />
        </mesh>
        <mesh position-y={1.13} material={materials.steel()}>
          <boxGeometry args={[2.6, 0.06, 1]} />
        </mesh>
        <mesh position={[0.5, 1.3, 0]}>
          <boxGeometry args={[0.4, 0.28, 0.35]} />
          <meshStandardMaterial color="#111418" emissive="#2463c2" emissiveIntensity={0.4} />
        </mesh>
      </group>
      <Plant x={box.maxX - 0.6} z={box.minZ + 0.6} />
      <Sign text="TIENDA · PALAS Y ACCESORIOS" position={[midX, 3.35, box.minZ]} width={Math.min(width - 1, 5)} height={0.45} bg="#1c2027" fg={COLORS.lime} />

      {showWalls && (
        <group>
          {/* Escaparate de cristal hacia el pasillo, con la puerta en el centro */}
          {[
            [box.minX, midX - 0.9],
            [midX + 0.9, box.maxX],
          ].map(([from, to]) => (
            <mesh key={from} position={[(from + to) / 2, WALL_HEIGHT / 2, box.minZ]} material={materials.glass()}>
              <boxGeometry args={[to - from, WALL_HEIGHT, 0.03]} />
            </mesh>
          ))}
          <mesh position={[midX, WALL_HEIGHT, box.minZ]} material={materials.steel()}>
            <boxGeometry args={[width, 0.08, 0.1]} />
          </mesh>
          {/* Tabique que la separa de la cafetería */}
          <Partition from={[box.minX, box.minZ]} to={[box.minX, box.maxZ]} height={WALL_HEIGHT} />
        </group>
      )}
    </group>
  )
}
