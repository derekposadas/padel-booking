// La nave industrial y su entorno: solera, cerramientos de chapa, pórticos de acero,
// iluminación LED, la explanada de las pistas exteriores y la cafetería.
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { COURT, type ClubLayout } from './layout'
import { materials } from './materials'
import { signTexture } from './textures'

/** Altura de los aleros y de la cumbrera de la nave. */
const EAVE = 9
const RIDGE = 11.5

export function ClubGrounds({ layout }: { layout: ClubLayout }) {
  return (
    <group>
      <Ground layout={layout} />
      <Hall layout={layout} />
      {layout.outdoor && <OutdoorArea layout={layout} />}
      <Cafe {...layout.cafe} />
      <Trees layout={layout} />
    </group>
  )
}

/** Peana circular de césped, como la base de una maqueta. */
function Ground({ layout }: { layout: ClubLayout }) {
  const { bounds } = layout
  const radius = Math.hypot(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ) / 2 + 14
  const cx = (bounds.minX + bounds.maxX) / 2
  const cz = (bounds.minZ + bounds.maxZ) / 2
  return (
    <group position={[cx, 0, cz]}>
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

function Hall({ layout }: { layout: ClubLayout }) {
  const { hall } = layout
  const width = hall.maxX - hall.minX
  const depth = hall.maxZ - hall.minZ
  const cx = (hall.minX + hall.maxX) / 2

  const walls = useMemo<Wall[]>(() => {
    const plane = new THREE.PlaneGeometry(width, EAVE)
    const gable = gableShape(depth)
    // Cada muro tiene su propio material porque se vuelve translúcido por separado
    const side = () => materials.cladding(width, EAVE).clone()
    const end = () => {
      const m = materials.cladding(1, 1).clone()
      m.map = m.map!.clone()
      m.map.repeat.set(1, 1 / EAVE)
      m.map.needsUpdate = true
      return m
    }
    return [
      { key: 'back', geometry: plane, position: [cx, EAVE / 2, hall.minZ], rotationY: 0, normal: new THREE.Vector3(0, 0, -1), material: side() },
      { key: 'front', geometry: plane, position: [cx, EAVE / 2, hall.maxZ], rotationY: 0, normal: new THREE.Vector3(0, 0, 1), material: side() },
      { key: 'left', geometry: gable, position: [hall.minX, 0, 0], rotationY: Math.PI / 2, normal: new THREE.Vector3(-1, 0, 0), material: end() },
      { key: 'right', geometry: gable, position: [hall.maxX, 0, 0], rotationY: Math.PI / 2, normal: new THREE.Vector3(1, 0, 0), material: end() },
    ]
  }, [width, depth, cx, hall.minZ, hall.maxZ, hall.minX, hall.maxX])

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

  const frames = useMemo(() => {
    const bays = Math.max(2, Math.round(width / 6))
    return Array.from({ length: bays + 1 }, (_, i) => hall.minX + (i * width) / bays)
  }, [width, hall.minX])

  const halfDepth = depth / 2
  const rafterLength = Math.hypot(halfDepth, RIDGE - EAVE)
  const rafterAngle = Math.atan2(RIDGE - EAVE, halfDepth)
  const purlins = [0.15, 0.4, 0.65, 0.9].flatMap((t) => [-1, 1].map((s) => ({ z: s * halfDepth * (1 - t), y: EAVE + (RIDGE - EAVE) * t })))
  const indoorCourts = layout.courts.filter((c) => c.indoor)
  const sign = signTexture('PADEL BOOKING · CLUB', { bg: '#0d0f12', fg: '#d4f53c', width: 2048, height: 256 })
  const signWidth = Math.min(width * 0.7, 30)

  return (
    <group>
      {/* Solera de hormigón pulido */}
      <mesh rotation-x={-Math.PI / 2} position={[cx, 0.005, 0]} receiveShadow material={materials.concrete(width, depth)}>
        <planeGeometry args={[width, depth]} />
      </mesh>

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

      {/* Pórticos de acero: pilares y jácenas hasta la cumbrera */}
      {frames.map((fx) => (
        <group key={fx} position-x={fx}>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[0, EAVE / 2, s * (halfDepth - 0.25)]} material={materials.structure()} castShadow>
                <boxGeometry args={[0.35, EAVE, 0.5]} />
              </mesh>
              <mesh
                position={[0, (EAVE + RIDGE) / 2, (s * halfDepth) / 2]}
                rotation-x={s * rafterAngle}
                material={materials.structure()}
                castShadow
              >
                <boxGeometry args={[0.3, 0.55, rafterLength]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Correas de la cubierta y vigas de borde */}
      {[...purlins, { z: halfDepth, y: EAVE }, { z: -halfDepth, y: EAVE }, { z: 0, y: RIDGE }].map((p, i) => (
        <mesh key={i} position={[cx, p.y + 0.3, p.z]} material={materials.structure()}>
          <boxGeometry args={[width, 0.18, 0.12]} />
        </mesh>
      ))}

      {/* Luminarias LED colgadas sobre cada pista cubierta */}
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

      {/* Banquillos entre pistas y recepción junto a la entrada */}
      {indoorCourts.slice(1).map((c) => (
        <group key={c.id} position-x={c.x - COURT.width / 2 - 1.5}>
          {[-4, 4].map((bz) => (
            <mesh key={bz} position={[0, 0.25, bz]} material={materials.steel()} castShadow>
              <boxGeometry args={[0.45, 0.5, 2.2]} />
            </mesh>
          ))}
        </group>
      ))}
      <group position={[hall.minX + 4, 0, hall.maxZ - 2.2]}>
        <mesh position-y={0.55} castShadow>
          <boxGeometry args={[4.5, 1.1, 0.9]} />
          <meshStandardMaterial color="#d4f53c" roughness={0.5} />
        </mesh>
        <mesh position-y={1.12} material={materials.steel()}>
          <boxGeometry args={[4.7, 0.06, 1.1]} />
        </mesh>
      </group>

      {/* Rótulo del club en la pared del fondo */}
      <mesh position={[cx, EAVE - 2.2, hall.minZ + 0.08]}>
        <planeGeometry args={[signWidth, signWidth / 8]} />
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
    </group>
  )
}

function OutdoorArea({ layout }: { layout: ClubLayout }) {
  const box = layout.outdoor!
  const width = box.maxX - box.minX
  const depth = box.maxZ - box.minZ
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[(box.minX + box.maxX) / 2, 0.004, (box.minZ + box.maxZ) / 2]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#6d7279" roughness={0.9} />
      </mesh>
      {/* Camino desde la nave */}
      <mesh rotation-x={-Math.PI / 2} position={[(layout.hall.maxX + box.minX) / 2, 0.003, layout.hall.maxZ - 3]} receiveShadow>
        <planeGeometry args={[box.minX - layout.hall.maxX, 3]} />
        <meshStandardMaterial color="#8a8f95" roughness={0.9} />
      </mesh>
    </group>
  )
}

function Cafe({ x, z, width, depth }: ClubLayout['cafe']) {
  const sign = signTexture('CAFETERÍA', { bg: '#1c2027', fg: '#ffffff', width: 1024, height: 192 })
  const height = 3.6
  return (
    <group position={[x, 0, z]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.004} receiveShadow>
        <planeGeometry args={[width + 4, depth + 6]} />
        <meshStandardMaterial color="#a68a6a" roughness={0.85} />
      </mesh>
      {/* Edificio con fachada de cristal hacia la terraza */}
      <mesh position={[0, height / 2, -1]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth - 2]} />
        <meshStandardMaterial color="#e9e4dc" roughness={0.8} />
      </mesh>
      <mesh position={[0, height / 2, depth / 2 - 1.99]} material={materials.glass()}>
        <boxGeometry args={[width - 1, height - 0.8, 0.05]} />
      </mesh>
      <mesh position={[0, height + 0.1, 0]} castShadow>
        <boxGeometry args={[width + 1.2, 0.25, depth + 0.5]} />
        <meshStandardMaterial color="#2b3038" roughness={0.6} />
      </mesh>
      <mesh position={[0, height - 0.45, depth / 2 - 1.95]}>
        <planeGeometry args={[width * 0.75, (width * 0.75) / 5.3]} />
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
      {/* Terraza */}
      {[-3, 0, 3].map((tx) => (
        <group key={tx} position={[tx, 0, depth / 2 + 1.2]}>
          <mesh position-y={0.37} castShadow>
            <cylinderGeometry args={[0.45, 0.45, 0.04, 20]} />
            <meshStandardMaterial color="#f4f1ec" />
          </mesh>
          <mesh position-y={1.2} material={materials.steel()}>
            <cylinderGeometry args={[0.03, 0.03, 2.4, 8]} />
          </mesh>
          <mesh position-y={2.35} castShadow>
            <coneGeometry args={[1.3, 0.5, 8]} />
            <meshStandardMaterial color={tx === 0 ? '#d4f53c' : '#f4f1ec'} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Trees({ layout }: { layout: ClubLayout }) {
  const { bounds } = layout
  const positions = useMemo(() => {
    const list: [number, number, number][] = []
    for (let x = bounds.minX - 6; x <= bounds.maxX + 6; x += 9) {
      list.push([x + ((x * 7) % 3), bounds.minZ - 7, 0.8 + ((x * 13) % 5) / 10])
    }
    list.push([bounds.minX - 8, 0, 1], [bounds.minX - 9, 10, 0.85], [bounds.maxX + 7, -6, 1.1], [bounds.maxX + 8, 8, 0.9])
    return list
  }, [bounds])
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
