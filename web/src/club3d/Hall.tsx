// La nave industrial por dentro: solera de hormigón pulido, cerramientos de chapa, cubierta con
// lucernarios, pórticos de acero, luminarias LED sobre cada pista y la entrada con puertas de
// cristal. Los cerramientos se pueden ocultar (los de las pistas siempre se ven).
import { useMemo } from 'react'
import * as THREE from 'three'
import { unitBox } from './geometries'
import { Instances, type Placement } from './Instances'
import { type ClubLayout, EAVE, RIDGE } from './layout'
import { COLORS, materials } from './materials'
import { Floor, Sign } from './pieces'

/** Altura de la puerta de entrada. */
const DOOR_HEIGHT = 3.2

function gableShape(depth: number) {
  const shape = new THREE.Shape()
  shape.moveTo(-depth / 2, 0)
  shape.lineTo(depth / 2, 0)
  shape.lineTo(depth / 2, EAVE)
  shape.lineTo(0, RIDGE)
  shape.lineTo(-depth / 2, EAVE)
  shape.closePath()
  return new THREE.ShapeGeometry(shape)
}

export function Hall({ layout, showWalls }: { layout: ClubLayout; showWalls: boolean }) {
  const { hall, courtArea, social } = layout
  const width = hall.maxX - hall.minX
  const depth = hall.maxZ - hall.minZ
  const cx = (hall.minX + hall.maxX) / 2
  const cz = (hall.minZ + hall.maxZ) / 2
  const halfDepth = depth / 2
  const rafterLength = Math.hypot(halfDepth, RIDGE - EAVE)
  const slope = Math.atan2(RIDGE - EAVE, halfDepth)

  const structure = useMemo(() => {
    const bays = Math.max(2, Math.round(width / 6.5))
    const frames = Array.from({ length: bays + 1 }, (_, i) => hall.minX + (i * width) / bays)
    const items: Placement[] = []
    for (const fx of frames) {
      for (const s of [-1, 1]) {
        // Pilar y jácena de cada pórtico
        items.push({ position: [fx, EAVE / 2, cz + s * (halfDepth - 0.25)], scale: [0.35, EAVE, 0.5] })
        items.push({
          position: [fx, (EAVE + RIDGE) / 2, cz + (s * halfDepth) / 2],
          rotation: [s * slope, 0, 0],
          scale: [0.3, 0.55, rafterLength],
        })
      }
    }
    // Correas de la cubierta y vigas de borde a lo largo de la nave
    for (const t of [0.15, 0.4, 0.65, 0.9]) {
      for (const s of [-1, 1]) {
        items.push({ position: [cx, EAVE + (RIDGE - EAVE) * t + 0.3, cz + s * halfDepth * (1 - t)], scale: [width, 0.18, 0.12] })
      }
    }
    for (const z of [hall.minZ, hall.maxZ]) items.push({ position: [cx, EAVE + 0.3, z], scale: [width, 0.25, 0.15] })
    items.push({ position: [cx, RIDGE + 0.3, cz], scale: [width, 0.25, 0.15] })
    return items
  }, [width, hall.minX, hall.minZ, hall.maxZ, cx, cz, halfDepth, slope, rafterLength])

  // Luminarias LED colgadas: seis por pista y unas cuantas sobre la zona social
  const lamps = useMemo(() => {
    const panels: Placement[] = []
    const cables: Placement[] = []
    const add = (x: number, z: number, length = 1.8) => {
      panels.push({ position: [x, 7.6, z], scale: [0.45, 0.08, length] })
      cables.push({ position: [x, 8.3, z], scale: [0.02, 1.4, 0.02] })
    }
    for (const c of layout.courts) for (const lz of [-6, 0, 6]) for (const lx of [-2.6, 2.6]) add(c.x + lx, c.z + lz)
    for (let x = hall.minX + 5; x <= hall.maxX - 5; x += 7) for (const z of [social.minZ + 3, social.maxZ - 4]) add(x, z, 1.2)
    return { panels, cables }
  }, [layout.courts, hall.minX, hall.maxX, social.minZ, social.maxZ])

  return (
    <group>
      {/* Suelo: hormigón pulido en la zona de pistas y gres claro en la zona social */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[cx, 0.002, (courtArea.minZ + courtArea.maxZ) / 2]}
        receiveShadow
        material={materials.concrete(width, courtArea.maxZ - courtArea.minZ)}
      >
        <planeGeometry args={[width, courtArea.maxZ - courtArea.minZ]} />
      </mesh>
      <Floor box={social} color="#d6d2ca" y={0.002} roughness={0.5} />
      {/* Franja lima que separa el pasillo de las pistas de la zona social */}
      <Floor box={{ minX: hall.minX + 0.5, maxX: hall.maxX - 0.5, minZ: social.minZ - 0.12, maxZ: social.minZ }} color={COLORS.lime} y={0.006} />

      <Roof layout={layout} rafterLength={rafterLength} slope={slope} />
      <Instances geometry={unitBox} material={materials.structure()} items={structure} castShadow />
      <Instances geometry={unitBox} material={materials.led()} items={lamps.panels} />
      <Instances geometry={unitBox} material={materials.steel()} items={lamps.cables} />

      {showWalls ? (
        <Walls layout={layout} />
      ) : (
        // Sin cerramientos se ve el solar alrededor de la nave
        <mesh rotation-x={-Math.PI / 2} position={[cx, -0.01, cz]} receiveShadow>
          <planeGeometry args={[width + 60, depth + 60]} />
          <meshStandardMaterial color="#3d4237" roughness={1} />
        </mesh>
      )}
    </group>
  )
}

/** Cubierta a dos aguas vista desde dentro, con franjas de lucernario. */
function Roof({ layout, rafterLength, slope }: { layout: ClubLayout; rafterLength: number; slope: number }) {
  const { hall } = layout
  const width = hall.maxX - hall.minX
  const cz = (hall.minZ + hall.maxZ) / 2
  const halfDepth = (hall.maxZ - hall.minZ) / 2
  const midY = (EAVE + RIDGE) / 2 + 0.6
  return (
    <group>
      {[-1, 1].map((s) => {
        // Cada faldón: plano inclinado desde el alero (z = ±halfDepth) hasta la cumbrera
        const rotation = s * (-Math.PI / 2 + slope)
        return (
          <group key={s} position={[(hall.minX + hall.maxX) / 2, midY, cz + (s * halfDepth) / 2]} rotation-x={rotation}>
            <mesh material={materials.cladding(width, 1)} receiveShadow>
              <planeGeometry args={[width, rafterLength]} />
            </mesh>
            {[-0.25, 0.2].map((t) => (
              <mesh key={t} position={[0, t * rafterLength, -0.05 * s]} material={materials.skylight()}>
                <planeGeometry args={[width - 3, 1.6]} />
              </mesh>
            ))}
          </group>
        )
      })}
    </group>
  )
}

/** Cerramientos de chapa con el hueco de la entrada, puertas de cristal y rótulos. */
function Walls({ layout }: { layout: ClubLayout }) {
  const { hall, entrance } = layout
  const width = hall.maxX - hall.minX
  const depth = hall.maxZ - hall.minZ
  const cx = (hall.minX + hall.maxX) / 2
  const cz = (hall.minZ + hall.maxZ) / 2
  const doorLeft = entrance.x - entrance.width / 2
  const doorRight = entrance.x + entrance.width / 2
  const leftWidth = doorLeft - hall.minX
  const rightWidth = hall.maxX - doorRight
  const half = entrance.width / 2
  const gable = useMemo(() => gableShape(depth), [depth])
  const signWidth = Math.min(width * 0.6, 30)

  return (
    <group>
      <mesh position={[cx, EAVE / 2, hall.minZ]} material={materials.cladding(width)} receiveShadow>
        <planeGeometry args={[width, EAVE]} />
      </mesh>
      <mesh position={[hall.minX + leftWidth / 2, EAVE / 2, hall.maxZ]} material={materials.cladding(leftWidth)} receiveShadow>
        <planeGeometry args={[leftWidth, EAVE]} />
      </mesh>
      <mesh position={[doorRight + rightWidth / 2, EAVE / 2, hall.maxZ]} material={materials.cladding(rightWidth)} receiveShadow>
        <planeGeometry args={[rightWidth, EAVE]} />
      </mesh>
      <mesh position={[entrance.x, (EAVE + DOOR_HEIGHT) / 2, hall.maxZ]} material={materials.cladding(entrance.width)}>
        <planeGeometry args={[entrance.width, EAVE - DOOR_HEIGHT]} />
      </mesh>
      {[hall.minX, hall.maxX].map((x) => (
        <mesh key={x} geometry={gable} position={[x, 0, cz]} rotation-y={Math.PI / 2} material={materials.cladding(1, 1 / EAVE)} receiveShadow />
      ))}

      {/* Zócalo de hormigón a lo largo de todo el perímetro */}
      {[
        { p: [cx, 0.4, hall.minZ + 0.05], s: [width, 0.8, 0.1] },
        { p: [hall.minX + 0.05, 0.4, cz], s: [0.1, 0.8, depth] },
        { p: [hall.maxX - 0.05, 0.4, cz], s: [0.1, 0.8, depth] },
      ].map(({ p, s }, i) => (
        <mesh key={i} position={p as [number, number, number]}>
          <boxGeometry args={s as [number, number, number]} />
          <meshStandardMaterial color="#8d9196" roughness={0.9} />
        </mesh>
      ))}

      {/* Puertas correderas de cristal, entreabiertas, con su marco */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[entrance.x + s * (half - 1.1), DOOR_HEIGHT / 2, hall.maxZ + s * 0.06]} material={materials.glass()}>
          <boxGeometry args={[1.6, DOOR_HEIGHT - 0.1, 0.04]} />
        </mesh>
      ))}
      {[-half, half].map((x) => (
        <mesh key={x} position={[entrance.x + x, DOOR_HEIGHT / 2, hall.maxZ]} material={materials.steel()}>
          <boxGeometry args={[0.12, DOOR_HEIGHT, 0.2]} />
        </mesh>
      ))}
      <mesh position={[entrance.x, DOOR_HEIGHT, hall.maxZ]} material={materials.steel()}>
        <boxGeometry args={[entrance.width + 0.12, 0.14, 0.22]} />
      </mesh>
      {/* Luz exterior que entra por la puerta */}
      <mesh position={[entrance.x, DOOR_HEIGHT / 2, hall.maxZ + 0.3]}>
        <planeGeometry args={[entrance.width, DOOR_HEIGHT]} />
        <meshBasicMaterial color="#e8f1fb" side={THREE.DoubleSide} />
      </mesh>

      <Floor
        box={{ minX: entrance.x - half, maxX: entrance.x + half, minZ: hall.maxZ - 2.2, maxZ: hall.maxZ }}
        color="#2b3038"
        y={0.008}
        roughness={1}
      />
      <Sign text="ENTRADA · SALIDA" position={[entrance.x, DOOR_HEIGHT + 0.45, hall.maxZ - 0.3]} width={4.2} height={0.6} bg="#1c7c3c" />
      <Sign
        text="PADEL BOOKING · CLUB"
        position={[cx, EAVE - 2.2, hall.minZ + 0.12]}
        width={signWidth}
        height={signWidth / 8}
        bg="#0d0f12"
        fg={COLORS.lime}
      />
    </group>
  )
}

