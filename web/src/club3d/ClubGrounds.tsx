// La nave industrial y todo lo que hay dentro y alrededor: estructura de acero, cerramientos
// de chapa, entrada con puertas de cristal, recepción, vestuarios, cafetería con vistas a las
// pistas, y fuera la plaza de acceso y el aparcamiento.
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { furniture } from './furniture'
import { type Box, center, type ClubLayout } from './layout'
import { materials } from './materials'
import { signTexture } from './textures'

/** Altura de los aleros y de la cumbrera de la nave. */
const EAVE = 9
const RIDGE = 11.5
/** Altura de la puerta de entrada. */
const DOOR_HEIGHT = 3.2

const WOOD = '#b08960'
const LIME = '#d4f53c'

export function ClubGrounds({ layout }: { layout: ClubLayout }) {
  return (
    <group>
      <Ground layout={layout} />
      <HallShell layout={layout} />
      <Entrance layout={layout} />
      <Reception layout={layout} />
      <ChangingRooms box={layout.changing} />
      <Cafe box={layout.cafe} />
      <Waiting layout={layout} />
      <Parking box={layout.parking} entranceX={layout.entrance.x} />
      {layout.outdoor && <Floor box={layout.outdoor} color="#6d7279" y={0.004} roughness={0.9} />}
      <Trees layout={layout} />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Piezas reutilizables                                                */
/* ------------------------------------------------------------------ */

/** Rótulo visible por las dos caras (uno de una sola cara se vería al revés por detrás). */
function Sign({
  text,
  position,
  width,
  height,
  bg = '#111418',
  fg = '#ffffff',
}: {
  text: string
  position: [number, number, number]
  width: number
  height: number
  bg?: string
  fg?: string
}) {
  const texture = signTexture(text, { bg, fg, width: 1024, height: Math.max(64, Math.round((1024 * height) / width)) })
  return (
    <group position={position}>
      {[0, Math.PI].map((r) => (
        <mesh key={r} rotation-y={r} position-z={r ? -0.01 : 0.01}>
          <planeGeometry args={[width, height]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function Floor({ box, color, y = 0.008, roughness = 0.8 }: { box: Box; color: string; y?: number; roughness?: number }) {
  const c = center(box)
  return (
    <mesh rotation-x={-Math.PI / 2} position={[c.x, y, c.z]} receiveShadow>
      <planeGeometry args={[box.maxX - box.minX, box.maxZ - box.minZ]} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  )
}

/** Tabique entre dos puntos del suelo. */
function Partition({ from, to, height = 3 }: { from: [number, number]; to: [number, number]; height?: number }) {
  const dx = to[0] - from[0]
  const dz = to[1] - from[1]
  return (
    <mesh
      position={[(from[0] + to[0]) / 2, height / 2, (from[1] + to[1]) / 2]}
      rotation-y={-Math.atan2(dz, dx)}
      castShadow
      receiveShadow
    >
      <boxGeometry args={[Math.hypot(dx, dz), height, 0.12]} />
      <meshStandardMaterial color="#e8e6e1" roughness={0.9} />
    </mesh>
  )
}

function Plant({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={furniture.pot()} castShadow>
        <meshStandardMaterial color="#e9e4dc" roughness={0.7} />
      </mesh>
      <mesh geometry={furniture.plant()} castShadow>
        <meshStandardMaterial color="#3f7a45" roughness={0.9} flatShading />
      </mesh>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Terreno y nave                                                      */
/* ------------------------------------------------------------------ */

/** Peana circular de césped, como la base de una maqueta. */
function Ground({ layout }: { layout: ClubLayout }) {
  const { bounds } = layout
  const radius = Math.hypot(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ) / 2 + 12
  const c = center(bounds)
  return (
    <group position={[c.x, 0, c.z]}>
      <mesh position-y={-0.8} receiveShadow>
        <cylinderGeometry args={[radius, radius + 0.6, 1.56, 96]} />
        <meshStandardMaterial color="#4f5d40" roughness={1} />
      </mesh>
      <mesh position-y={-1.7}>
        <cylinderGeometry args={[radius + 0.6, radius + 0.2, 0.3, 96]} />
        <meshStandardMaterial color="#2a2f37" roughness={0.8} />
      </mesh>
    </group>
  )
}

interface Wall {
  key: string
  geometry: THREE.BufferGeometry
  position: [number, number, number]
  rotationY: number
  /** Hacia dónde mira la cara exterior del muro. */
  normal: THREE.Vector3
  material: THREE.MeshStandardMaterial
}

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

/** Chapa con la textura repetida cada metro (cada muro con su material: se aclara por separado). */
function cladding(repeatX: number, repeatY = 1) {
  const m = materials.cladding(1, 1).clone()
  m.map = m.map!.clone()
  m.map.repeat.set(repeatX, repeatY)
  m.map.needsUpdate = true
  return m
}

function HallShell({ layout }: { layout: ClubLayout }) {
  const { hall, entrance, social } = layout
  const width = hall.maxX - hall.minX
  const depth = hall.maxZ - hall.minZ
  const cx = (hall.minX + hall.maxX) / 2
  const cz = (hall.minZ + hall.maxZ) / 2
  const halfDepth = depth / 2

  const walls = useMemo<Wall[]>(() => {
    const front = new THREE.Vector3(0, 0, 1)
    // La fachada se parte en tres trozos para dejar el hueco de la puerta
    const doorLeft = entrance.x - entrance.width / 2
    const doorRight = entrance.x + entrance.width / 2
    const leftWidth = doorLeft - hall.minX
    const rightWidth = hall.maxX - doorRight
    const gable = gableShape(depth)
    const plane = (w: number, h: number) => new THREE.PlaneGeometry(w, h)
    return [
      { key: 'back', geometry: plane(width, EAVE), position: [cx, EAVE / 2, hall.minZ], rotationY: 0, normal: new THREE.Vector3(0, 0, -1), material: cladding(width) },
      { key: 'front-left', geometry: plane(leftWidth, EAVE), position: [hall.minX + leftWidth / 2, EAVE / 2, hall.maxZ], rotationY: 0, normal: front, material: cladding(leftWidth) },
      { key: 'front-right', geometry: plane(rightWidth, EAVE), position: [doorRight + rightWidth / 2, EAVE / 2, hall.maxZ], rotationY: 0, normal: front, material: cladding(rightWidth) },
      { key: 'front-top', geometry: plane(entrance.width, EAVE - DOOR_HEIGHT), position: [entrance.x, (EAVE + DOOR_HEIGHT) / 2, hall.maxZ], rotationY: 0, normal: front, material: cladding(entrance.width) },
      { key: 'left', geometry: gable, position: [hall.minX, 0, cz], rotationY: Math.PI / 2, normal: new THREE.Vector3(-1, 0, 0), material: cladding(1, 1 / EAVE) },
      { key: 'right', geometry: gable, position: [hall.maxX, 0, cz], rotationY: Math.PI / 2, normal: new THREE.Vector3(1, 0, 0), material: cladding(1, 1 / EAVE) },
    ]
  }, [width, depth, cx, cz, hall.minZ, hall.maxZ, hall.minX, hall.maxX, entrance.x, entrance.width])

  // Efecto "maqueta": los muros que quedan entre la cámara y el interior se vuelven translúcidos
  const wallGroup = useRef<THREE.Group>(null)
  const toCamera = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera }, delta) => {
    for (const child of wallGroup.current?.children ?? []) {
      const mesh = child as THREE.Mesh
      toCamera.set(camera.position.x - mesh.position.x, 0, camera.position.z - mesh.position.z)
      const outside = toCamera.dot(mesh.userData.normal as THREE.Vector3) > 0
      const target = outside ? 0.1 : 1
      const m = mesh.material as THREE.MeshStandardMaterial
      m.opacity += (target - m.opacity) * Math.min(1, delta * 8)
      m.depthWrite = m.opacity > 0.95
    }
  })

  // Vista general (cámara alta) o desde dentro de la nave: se ve la cubierta; de cerca, no
  const roof = useRef<THREE.Group>(null)
  useFrame(({ camera }) => {
    if (roof.current) roof.current.visible = camera.position.y > 42 || camera.position.y < EAVE
  })

  const frames = useMemo(() => {
    const bays = Math.max(2, Math.round(width / 6.5))
    return Array.from({ length: bays + 1 }, (_, i) => hall.minX + (i * width) / bays)
  }, [width, hall.minX])

  const rafterLength = Math.hypot(halfDepth, RIDGE - EAVE)
  const rafterAngle = Math.atan2(RIDGE - EAVE, halfDepth)
  const purlins = [0.15, 0.4, 0.65, 0.9].flatMap((t) =>
    [-1, 1].map((s) => ({ z: cz + s * halfDepth * (1 - t), y: EAVE + (RIDGE - EAVE) * t })),
  )
  const indoorCourts = layout.courts.filter((c) => c.indoor)
  const signWidth = Math.min(width * 0.6, 30)
  const courtsDepth = social.minZ - hall.minZ

  return (
    <group>
      {/* Solera de hormigón en la zona de pistas y suelo claro en la zona social */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[cx, 0.005, hall.minZ + courtsDepth / 2]}
        receiveShadow
        material={materials.concrete(width, courtsDepth)}
      >
        <planeGeometry args={[width, courtsDepth]} />
      </mesh>
      <Floor box={social} color="#cfcac2" y={0.005} roughness={0.6} />
      {/* Franja lima que separa el pasillo de las pistas de la zona social */}
      <Floor box={{ minX: hall.minX + 0.5, maxX: hall.maxX - 0.5, minZ: social.minZ - 0.12, maxZ: social.minZ }} color={LIME} y={0.01} />

      <group ref={wallGroup}>
        {walls.map((w) => (
          <mesh
            key={w.key}
            geometry={w.geometry}
            position={w.position}
            rotation-y={w.rotationY}
            material={w.material}
            userData={{ normal: w.normal }}
            receiveShadow
          />
        ))}
      </group>

      {/* Pilares de los pórticos de acero */}
      {frames.map((fx) =>
        [-1, 1].map((s) => (
          <mesh key={`${fx}${s}`} position={[fx, EAVE / 2, cz + s * (halfDepth - 0.25)]} material={materials.structure()} castShadow>
            <boxGeometry args={[0.35, EAVE, 0.5]} />
          </mesh>
        )),
      )}

      {/* Cubierta: jácenas y correas. Se ocultan al acercarse para no tapar el interior */}
      <group ref={roof}>
        {frames.map((fx) =>
          [-1, 1].map((s) => (
            <mesh
              key={`${fx}${s}`}
              position={[fx, (EAVE + RIDGE) / 2, cz + (s * halfDepth) / 2]}
              rotation-x={s * rafterAngle}
              material={materials.structure()}
              castShadow
            >
              <boxGeometry args={[0.3, 0.55, rafterLength]} />
            </mesh>
          )),
        )}
        {/* Correas y vigas de borde */}
        {[...purlins, { z: hall.maxZ, y: EAVE }, { z: hall.minZ, y: EAVE }, { z: cz, y: RIDGE }].map((p, i) => (
          <mesh key={i} position={[cx, p.y + 0.3, p.z]} material={materials.structure()}>
            <boxGeometry args={[width, 0.18, 0.12]} />
          </mesh>
        ))}
      </group>

      {/* Luminarias LED colgadas sobre cada pista y luz cálida en la zona social */}
      {indoorCourts.map((c) => (
        <group key={c.id} position={[c.x, 0, c.z]}>
          {[-6, 0, 6].flatMap((lz) =>
            [-2.6, 2.6].map((lx) => (
              <group key={`${lz}${lx}`} position={[lx, 8, lz]}>
                <mesh material={materials.led()}>
                  <boxGeometry args={[0.45, 0.08, 1.8]} />
                </mesh>
                <mesh position-y={1.1} material={materials.steel()}>
                  <boxGeometry args={[0.02, 2.2, 0.02]} />
                </mesh>
              </group>
            )),
          )}
          <pointLight position={[0, 7.4, 0]} intensity={160} distance={26} decay={2} color="#fff6e0" />
        </group>
      ))}
      {[layout.changing, layout.cafe].map((b, i) => {
        const c = center(b)
        return <pointLight key={i} position={[c.x, 6, c.z]} intensity={140} distance={24} decay={2} color="#ffe7c4" />
      })}

      <Sign
        text="PADEL BOOKING · CLUB"
        position={[cx, EAVE - 2.2, hall.minZ + 0.1]}
        width={signWidth}
        height={signWidth / 8}
        bg="#0d0f12"
        fg={LIME}
      />
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Entrada y recepción                                                 */
/* ------------------------------------------------------------------ */

function Entrance({ layout }: { layout: ClubLayout }) {
  const { hall, entrance } = layout
  const z = hall.maxZ
  const half = entrance.width / 2
  return (
    <group>
      {/* Puertas correderas de cristal, entreabiertas */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[entrance.x + s * (half - 1.1), DOOR_HEIGHT / 2, z + s * 0.06]} material={materials.glass()}>
          <boxGeometry args={[1.6, DOOR_HEIGHT - 0.1, 0.04]} />
        </mesh>
      ))}
      {[-half, half].map((x) => (
        <mesh key={x} position={[entrance.x + x, DOOR_HEIGHT / 2, z]} material={materials.steel()}>
          <boxGeometry args={[0.12, DOOR_HEIGHT, 0.2]} />
        </mesh>
      ))}
      <mesh position={[entrance.x, DOOR_HEIGHT, z]} material={materials.steel()}>
        <boxGeometry args={[entrance.width + 0.12, 0.14, 0.22]} />
      </mesh>

      {/* Marquesina con luz y rótulo exterior */}
      <mesh position={[entrance.x, DOOR_HEIGHT + 0.5, z + 1.6]} castShadow>
        <boxGeometry args={[entrance.width + 3, 0.22, 3.2]} />
        <meshStandardMaterial color="#1c2027" roughness={0.6} />
      </mesh>
      <mesh position={[entrance.x, DOOR_HEIGHT + 0.37, z + 3.1]} material={materials.led()}>
        <boxGeometry args={[entrance.width + 2.4, 0.04, 0.1]} />
      </mesh>
      <Sign
        text="PADEL BOOKING CLUB"
        position={[entrance.x, DOOR_HEIGHT + 1.7, z + 0.08]}
        width={11}
        height={1.4}
        bg="#0d0f12"
        fg={LIME}
      />

      {/* Felpudos dentro y fuera, y rótulo de entrada / salida */}
      <Floor box={{ minX: entrance.x - half, maxX: entrance.x + half, minZ: z - 2.2, maxZ: z }} color="#2b3038" y={0.012} roughness={1} />
      <Floor box={{ minX: entrance.x - half - 1, maxX: entrance.x + half + 1, minZ: z, maxZ: z + 3.2 }} color="#2b3038" y={0.012} roughness={1} />
      <Sign text="ENTRADA · SALIDA" position={[entrance.x, DOOR_HEIGHT + 0.45, z - 0.3]} width={4.2} height={0.6} bg="#1c7c3c" />
    </group>
  )
}

const PADDLE_COLORS = ['#d4f53c', '#2463c2', '#f87171', '#f4f6f8', '#d9a441']

function Reception({ layout }: { layout: ClubLayout }) {
  const { x, z } = layout.reception
  // Girado para que el mostrador mire al pasillo de la entrada (el personal queda detrás)
  return (
    <group position={[x, 0, z]}>
      <Sign text="RECEPCIÓN" position={[0.9, 3.1, 0]} width={3} height={0.55} />
      <group rotation-y={-Math.PI / 2}>
      {/* Mostrador en L con frente lima */}
      <mesh position={[0, 0.55, -0.9]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 1.1, 0.7]} />
        <meshStandardMaterial color={LIME} roughness={0.5} />
      </mesh>
      <mesh position={[2, 0.55, 0.2]} castShadow>
        <boxGeometry args={[0.7, 1.1, 1.6]} />
        <meshStandardMaterial color={LIME} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.13, -0.9]} material={materials.steel()}>
        <boxGeometry args={[4.8, 0.06, 0.9]} />
      </mesh>
      <mesh position={[2, 1.13, 0.2]} material={materials.steel()}>
        <boxGeometry args={[0.9, 0.06, 1.8]} />
      </mesh>
      {/* Pantalla, datáfono y taburetes del personal */}
      <mesh position={[-0.8, 1.42, -0.75]} rotation-x={-0.2}>
        <boxGeometry args={[0.6, 0.38, 0.04]} />
        <meshStandardMaterial color="#111418" emissive="#2463c2" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0.9, 1.2, -0.95]}>
        <boxGeometry args={[0.12, 0.08, 0.2]} />
        <meshStandardMaterial color="#111418" />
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
        <group key={color + i} position={[-1.5 + i * 0.75, 1.5, 1.85]} rotation-x={Math.PI / 2}>
          <mesh>
            <cylinderGeometry args={[0.24, 0.24, 0.04, 20]} />
            <meshStandardMaterial color={color} />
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

function ChangingRooms({ box }: { box: Box }) {
  const midX = (box.minX + box.maxX) / 2
  const doorWidth = 1.2
  const rooms = [
    { name: 'VESTUARIO · HOMBRES', from: box.minX, to: midX },
    { name: 'VESTUARIO · MUJERES', from: midX, to: box.maxX },
  ]
  return (
    <group>
      <Floor box={box} color="#9fb3c2" y={0.01} roughness={0.5} />
      {/* Tabiques sin techo, para que se vea el interior desde arriba */}
      <Partition from={[box.minX, box.minZ]} to={[box.minX, box.maxZ]} />
      <Partition from={[midX, box.minZ]} to={[midX, box.maxZ]} />
      <Partition from={[box.maxX, box.minZ]} to={[box.maxX, box.maxZ]} />
      {rooms.map((room) => {
        const doorX = (room.from + room.to) / 2
        const width = room.to - room.from
        const lockerCount = Math.max(4, Math.floor((width - 1.4) / 0.4))
        return (
          <group key={room.name}>
            {/* Frente con el hueco de la puerta */}
            <Partition from={[room.from, box.minZ]} to={[doorX - doorWidth / 2, box.minZ]} />
            <Partition from={[doorX + doorWidth / 2, box.minZ]} to={[room.to, box.minZ]} />
            {/* Rótulo encima del tabique para que se lea desde los dos lados */}
            <Sign text={room.name} position={[doorX, 3.4, box.minZ]} width={3.6} height={0.5} bg="#1c2027" />
            {/* Taquillas contra la fachada, banco en medio y plato de ducha */}
            <mesh geometry={furniture.lockers(lockerCount)} position={[doorX, 0, box.maxZ - 0.6]} rotation-y={Math.PI} castShadow>
              <meshStandardMaterial color="#2463c2" roughness={0.5} metalness={0.3} />
            </mesh>
            <mesh geometry={furniture.bench(width - 2)} position={[doorX, 0, (box.minZ + box.maxZ) / 2 + 0.6]} castShadow>
              <meshStandardMaterial color={WOOD} roughness={0.7} />
            </mesh>
            {[room.from + 1.1, room.to - 1.1].map((sx) => (
              <group key={sx} position={[sx, 0, box.minZ + 1.4]}>
                <mesh position-y={0.03} receiveShadow>
                  <boxGeometry args={[1.4, 0.06, 1.4]} />
                  <meshStandardMaterial color="#e8eef2" roughness={0.3} />
                </mesh>
                <mesh position={[0, 2.1, -0.6]} material={materials.steel()}>
                  <cylinderGeometry args={[0.12, 0.12, 0.05, 12]} />
                </mesh>
              </group>
            ))}
          </group>
        )
      })}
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

function Cafe({ box }: { box: Box }) {
  const width = box.maxX - box.minX
  const counterZ = box.maxZ - 2.4
  const counterLength = Math.min(10, width - 4)
  const counterX = (box.minX + box.maxX) / 2 + 1
  const midX = (box.minX + box.maxX) / 2

  // Mesas en cuadrícula entre la barandilla (con vistas a las pistas) y la barra
  const tables = useMemo(() => {
    const list: { x: number; z: number }[] = []
    for (let z = box.minZ + 1.8; z <= counterZ - 3; z += 3) {
      for (let x = box.minX + 1.8; x <= box.maxX - 1.6; x += 3.2) list.push({ x, z })
    }
    return list
  }, [box.minX, box.maxX, box.minZ, counterZ])

  const bottles = useMemo(
    () =>
      [1.3, 1.9, 2.5].flatMap((y, row) =>
        Array.from({ length: 12 }, (_, i) => ({
          key: `${row}-${i}`,
          x: -counterLength / 2 + 0.6 + (i * (counterLength - 1.2)) / 11,
          y: y + 0.14,
          color: BOTTLE_COLORS[(i + row) % BOTTLE_COLORS.length],
        })),
      ),
    [counterLength],
  )

  return (
    <group>
      <Floor box={box} color={WOOD} y={0.01} roughness={0.7} />

      {/* Barandilla de cristal frente a las pistas, con paso en el centro */}
      {[
        [box.minX, midX - 1],
        [midX + 1, box.maxX],
      ].map(([from, to]) => (
        <group key={from}>
          <mesh position={[(from + to) / 2, 0.55, box.minZ]} material={materials.glass()}>
            <boxGeometry args={[to - from, 1.1, 0.03]} />
          </mesh>
          <mesh position={[(from + to) / 2, 1.12, box.minZ]} material={materials.steel()}>
            <boxGeometry args={[to - from, 0.05, 0.08]} />
          </mesh>
        </group>
      ))}

      {/* Mesas redondas con cuatro sillas mirando a la mesa */}
      {tables.map((t, i) => (
        <group key={`${t.x}${t.z}`} position={[t.x, 0, t.z]}>
          <mesh geometry={furniture.tableTop()} castShadow>
            <meshStandardMaterial color="#f4f1ec" roughness={0.4} />
          </mesh>
          <mesh geometry={furniture.tableBase()} material={materials.steel()} />
          {CHAIRS.map((c) => (
            <group key={c.r} position={[c.dx, 0, c.dz]} rotation-y={c.r}>
              <mesh geometry={furniture.chairFrame()} material={materials.steel()} />
              <mesh geometry={furniture.chairSeat()} castShadow>
                <meshStandardMaterial color={i % 3 === 0 ? LIME : '#2b3038'} roughness={0.6} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Barra con taburetes, cafetera, nevera y estanterías con botellas */}
      <group position={[counterX, 0, counterZ]}>
        <mesh position-y={0.55} castShadow receiveShadow>
          <boxGeometry args={[counterLength, 1.1, 0.8]} />
          <meshStandardMaterial color="#2b3038" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.55, -0.41]}>
          <boxGeometry args={[counterLength, 0.08, 0.02]} />
          <meshStandardMaterial color={LIME} emissive={LIME} emissiveIntensity={0.6} toneMapped={false} />
        </mesh>
        <mesh position-y={1.13}>
          <boxGeometry args={[counterLength + 0.2, 0.06, 1]} />
          <meshStandardMaterial color={WOOD} roughness={0.5} />
        </mesh>
        {Array.from({ length: Math.floor(counterLength / 1.1) }, (_, i) => (
          <mesh
            key={i}
            geometry={furniture.stool()}
            position={[-counterLength / 2 + 0.7 + i * 1.1, 0, -0.85]}
            material={materials.steel()}
            castShadow
          />
        ))}
        <mesh position={[counterLength / 2 - 0.8, 1.42, 0.1]} castShadow>
          <boxGeometry args={[0.7, 0.5, 0.45]} />
          <meshStandardMaterial color="#c9ced4" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.6, 1.95]}>
          <boxGeometry args={[counterLength, 3.2, 0.3]} />
          <meshStandardMaterial color="#3a3026" roughness={0.8} />
        </mesh>
        {bottles.map((b) => (
          <mesh key={b.key} position={[b.x, b.y, 1.75]}>
            <cylinderGeometry args={[0.05, 0.05, 0.28, 8]} />
            <meshStandardMaterial color={b.color} roughness={0.3} />
          </mesh>
        ))}
        <mesh position={[-counterLength / 2 - 0.9, 1, 1.6]} castShadow>
          <boxGeometry args={[1.2, 2, 0.8]} />
          <meshStandardMaterial color="#e9eef2" metalness={0.4} roughness={0.3} />
        </mesh>
        <Sign text="CAFETERÍA" position={[0, 3.4, 0.4]} width={4.4} height={0.8} bg="#1c2027" fg={LIME} />
      </group>

      <Plant x={box.minX + 0.6} z={box.maxZ - 0.6} />
      <Plant x={box.maxX - 0.6} z={box.minZ + 0.6} />
      <Plant x={box.minX + 0.6} z={box.minZ + 0.6} />
    </group>
  )
}

/** Bancos de espera frente a las pistas, entre los vestuarios y la recepción. */
function Waiting({ layout }: { layout: ClubLayout }) {
  const z = layout.social.minZ + 1.2
  const from = layout.changing.minX + 1.5
  const to = layout.reception.x - 3
  const benches: number[] = []
  for (let x = from + 1.25; x <= to - 1.25; x += 3.2) benches.push(x)
  return (
    <group>
      {benches.map((x) => (
        <mesh key={x} geometry={furniture.bench(2.5)} position={[x, 0, z]} castShadow>
          <meshStandardMaterial color={WOOD} roughness={0.7} />
        </mesh>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* Exterior                                                            */
/* ------------------------------------------------------------------ */

const CAR_COLORS = ['#c0392b', '#f4f6f8', '#2463c2', '#2b3038', '#d9a441', '#9aa3ad']
const SPACE_WIDTH = 2.6

function Parking({ box, entranceX }: { box: Box; entranceX: number }) {
  const plazaDepth = 5
  const lotMinZ = box.minZ + plazaDepth
  const rowZ = lotMinZ + 3
  const spaces = useMemo(() => {
    const list: number[] = []
    for (let x = box.minX + 2; x <= box.maxX - 2; x += SPACE_WIDTH) {
      // Se deja libre el paso peatonal frente a la entrada
      if (Math.abs(x - entranceX) > 5) list.push(x)
    }
    return list
  }, [box.minX, box.maxX, entranceX])
  return (
    <group>
      <Floor box={{ ...box, maxZ: lotMinZ }} color="#9a9a94" y={0.004} roughness={0.9} />
      <Floor box={{ ...box, minZ: lotMinZ }} color="#3a3d42" y={0.004} roughness={0.95} />
      {/* Paso de cebra hasta la entrada */}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[entranceX - 2.5 + i, 0.01, lotMinZ + 3]}>
          <planeGeometry args={[0.5, 5]} />
          <meshBasicMaterial color="#e9e9e4" />
        </mesh>
      ))}
      {spaces.map((x) => (
        <mesh key={x} rotation-x={-Math.PI / 2} position={[x - SPACE_WIDTH / 2, 0.01, rowZ]}>
          <planeGeometry args={[0.1, 5]} />
          <meshBasicMaterial color="#e9e9e4" />
        </mesh>
      ))}
      {spaces.map((x, i) =>
        i % 3 === 1 ? null : (
          <group key={`car${x}`} position={[x, 0, rowZ]} rotation-y={i % 2 ? Math.PI / 2 : -Math.PI / 2}>
            <mesh geometry={furniture.carBody()} castShadow>
              <meshStandardMaterial color={CAR_COLORS[i % CAR_COLORS.length]} metalness={0.4} roughness={0.35} />
            </mesh>
            <mesh geometry={furniture.carGlass()}>
              <meshStandardMaterial color="#1a2330" metalness={0.6} roughness={0.15} />
            </mesh>
            <mesh geometry={furniture.carWheels()}>
              <meshStandardMaterial color="#111" roughness={0.9} />
            </mesh>
          </group>
        ),
      )}
      {/* Aparcabicis junto a la entrada */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[entranceX + 5 + i * 0.7, 0, box.minZ + 2]} rotation-y={Math.PI / 2} material={materials.steel()}>
          <torusGeometry args={[0.4, 0.03, 6, 16, Math.PI]} />
        </mesh>
      ))}
    </group>
  )
}

function Trees({ layout }: { layout: ClubLayout }) {
  const { hall, parking } = layout
  const positions = useMemo(() => {
    const list: [number, number, number][] = []
    for (let x = hall.minX - 4; x <= hall.maxX + 4; x += 8) {
      list.push([x + ((x * 7) % 3), hall.minZ - 6, 0.8 + (Math.abs(x * 13) % 5) / 10])
    }
    for (let z = hall.minZ + 4; z <= parking.maxZ; z += 9) {
      list.push([hall.minX - 6, z, 0.9 + (Math.abs(z) % 3) / 10], [hall.maxX + 6, z + 3, 0.85 + (Math.abs(z) % 4) / 10])
    }
    return list
  }, [hall.minX, hall.maxX, hall.minZ, parking.maxZ])
  return (
    <group>
      {positions.map(([tx, tz, s], i) => (
        <group key={i} position={[tx, 0, tz]} scale={s}>
          <mesh position-y={1.2} castShadow>
            <cylinderGeometry args={[0.18, 0.25, 2.4, 6]} />
            <meshStandardMaterial color="#5a4632" />
          </mesh>
          <mesh position-y={4} castShadow>
            <coneGeometry args={[2.2, 5, 7]} />
            <meshStandardMaterial color="#2f5d35" roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  )
}
