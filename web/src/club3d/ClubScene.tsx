// Escena 3D del club, vista desde dentro de la nave. Se carga bajo demanda (React.lazy) para que
// three.js solo se descargue en la página de reservas.
//
// Rendimiento: solo se dibuja un fotograma cuando algo cambia (frameloop "demand"), las sombras se
// calculan una vez (la nave no se mueve) y las piezas repetidas van en instancias.
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { type CourtInfo, Courts } from './Courts'
import { Hall } from './Hall'
import { Exterior } from './Exterior'
import { cameraBounds, center, clampToBounds, type ClubLayout, layoutClub, ZONES, type ZoneId, zoneBox } from './layout'
import { Shop3D } from './Shop3D'
import { Social } from './Social'
import { Zones } from './Zones'

export interface SceneCourt {
  id: number
  name: string
  indoor: boolean
  freeSlots: number
}

export interface ClubSceneProps {
  courts: SceneCourt[]
  selectedId: number | null
  onSelect: (id: number) => void
  /** Cambia de valor cada vez que hay que volver a la vista general. */
  overviewKey: number
  /** Muestra los cerramientos de la nave, la cafetería, la tienda y los vestuarios. */
  showWalls: boolean
  /** Zona de la nave elegida (cafetería, recepción, vestuarios o tienda). */
  selectedZone: ZoneId | null
  onSelectZone: (zone: ZoneId) => void
}

/** Altura (m) a la que flota la etiqueta de cada pista y la de cada zona. */
const LABEL_HEIGHT = 5.4
const ZONE_LABEL_HEIGHT = 3.9

/** Punto de la escena con una etiqueta HTML encima (pista o zona). */
interface Marker {
  key: string
  x: number
  y: number
  z: number
}

export default function ClubScene({
  courts,
  selectedId,
  onSelect,
  overviewKey,
  showWalls,
  selectedZone,
  onSelectZone,
}: ClubSceneProps) {
  const layout = useMemo(() => layoutClub(courts), [courts])
  const byId = useMemo(() => new Map(courts.map((c) => [c.id, c])), [courts])
  const courtInfo = useMemo<CourtInfo[]>(
    () => layout.courts.map((spot) => ({ ...spot, name: byId.get(spot.id)!.name, freeSlots: byId.get(spot.id)!.freeSlots })),
    [layout, byId],
  )
  const labels = useRef(new Map<string, HTMLButtonElement>())
  const markers = useMemo<Marker[]>(
    () => [
      ...layout.courts.map((c) => ({ key: `court-${c.id}`, x: c.x, y: LABEL_HEIGHT, z: c.z })),
      ...ZONES.map(({ id }) => {
        const c = center(zoneBox(layout, id))
        return { key: `zone-${id}`, x: c.x, y: ZONE_LABEL_HEIGHT, z: c.z }
      }),
    ],
    [layout],
  )
  const labelRef = (key: string) => (el: HTMLButtonElement | null) => {
    if (el) labels.current.set(key, el)
    else labels.current.delete(key)
  }
  const initial = overviewView(layout, 1.5)

  return (
    <>
      <Canvas
        frameloop="demand"
        shadows="percentage"
        dpr={[1, 1.75]}
        camera={{ fov: 60, near: 0.1, far: 300, position: initial.position.toArray() }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.1
          // La nave no se mueve: las sombras se calculan solo cuando cambia algo (ver ShadowBaker)
          gl.shadowMap.autoUpdate = false
        }}
        aria-hidden="true"
      >
        <Environment />
        <Lights layout={layout} />
        <Hall layout={layout} showWalls={showWalls} />
        <Social layout={layout} showWalls={showWalls} />
        <Shop3D box={layout.shop} showWalls={showWalls} />
        {!showWalls && <Exterior layout={layout} />}
        <Courts courts={courtInfo} selectedId={selectedId} onSelect={onSelect} />
        <Zones layout={layout} selected={selectedZone} onSelect={onSelectZone} />
        <ShadowBaker deps={[layout, showWalls]} />
        <CameraRig layout={layout} selectedId={selectedId} selectedZone={selectedZone} overviewKey={overviewKey} />
        <LabelTracker markers={markers} labels={labels} />
      </Canvas>

      {/* Etiquetas flotantes: botones normales que siguen a cada pista en pantalla */}
      <div className="club-labels">
        {layout.courts.map((spot) => {
          const court = byId.get(spot.id)!
          const full = court.freeSlots === 0
          return (
            <button
              key={spot.id}
              ref={labelRef(`court-${spot.id}`)}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className={`club-label ${spot.id === selectedId ? 'is-selected' : ''} ${full ? 'is-full' : ''}`}
              onClick={() => onSelect(spot.id)}
            >
              <strong>{court.name}</strong>
              <span>{full ? 'Completa' : `${court.freeSlots} ${court.freeSlots === 1 ? 'libre' : 'libres'}`}</span>
            </button>
          )
        })}
        {ZONES.map((zone) => (
          <button
            key={zone.id}
            ref={labelRef(`zone-${zone.id}`)}
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            className={`club-label club-label-zone ${zone.id === selectedZone ? 'is-selected' : ''}`}
            onClick={() => onSelectZone(zone.id)}
          >
            <strong>{zone.name}</strong>
          </button>
        ))}
      </div>
    </>
  )
}

/**
 * Mapa de entorno generado en el momento (una "habitación" iluminada, sin descargar nada): da
 * reflejos realistas al cristal, al metal y al suelo pulido, y una luz ambiente suave.
 */
function Environment() {
  const get = useThree((state) => state.get)
  useLayoutEffect(() => {
    const { gl, scene, invalidate } = get()
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const texture = pmrem.fromScene(room, 0.04).texture
    scene.environment = texture
    scene.environmentIntensity = 0.55
    invalidate()
    return () => {
      scene.environment = null
      texture.dispose()
      room.dispose()
      pmrem.dispose()
    }
  }, [get])
  return null
}

function Lights({ layout }: { layout: ClubLayout }) {
  const { hall } = layout
  const c = center(hall)
  const half = Math.max(hall.maxX - hall.minX, hall.maxZ - hall.minZ) / 2 + 2
  return (
    <>
      <hemisphereLight args={['#f3f6ff', '#5c564d', 0.7]} />
      {/* Luz cenital que entra por los lucernarios: es la que proyecta las sombras */}
      <directionalLight
        position={[c.x + 12, 40, c.z + 8]}
        intensity={1.6}
        color="#fffaf0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={half}
        shadow-camera-bottom={-half}
        shadow-camera-near={5}
        shadow-camera-far={80}
      >
        <object3D attach="target" position={[c.x, 0, c.z]} />
      </directionalLight>
      {/* Un punto de luz bajo cada grupo de luminarias (sin sombras: son baratos) */}
      {layout.courts.map((spot) => (
        <pointLight key={spot.id} position={[spot.x, 7, spot.z]} intensity={180} distance={24} decay={2} color="#fff4e0" />
      ))}
      {[layout.changing, layout.cafe, layout.shop].map((b, i) => {
        const bc = center(b)
        return <pointLight key={i} position={[bc.x, 6, bc.z]} intensity={150} distance={22} decay={2} color="#ffe8c8" />
      })}
    </>
  )
}

/** Recalcula las sombras (una sola vez) cuando cambia lo que hay en la nave. */
function ShadowBaker({ deps }: { deps: unknown[] }) {
  const get = useThree((state) => state.get)
  useEffect(() => {
    const { gl, invalidate } = get()
    gl.shadowMap.needsUpdate = true
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [get, ...deps])
  return null
}

/** Coloca cada etiqueta sobre su pista en cada fotograma. */
function LabelTracker({ markers, labels }: { markers: Marker[]; labels: RefObject<Map<string, HTMLButtonElement>> }) {
  const point = useMemo(() => new THREE.Vector3(), [])
  const toCourt = useMemo(() => new THREE.Vector3(), [])
  const forward = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    camera.getWorldDirection(forward)
    // Primero las etiquetas más cercanas: si dos se pisan, la de más lejos se aparta hacia
    // arriba (que es donde está su pista, más al fondo)
    const ordered = [...markers].sort(
      (a, b) =>
        camera.position.distanceToSquared(toCourt.set(a.x, a.y, a.z)) -
        camera.position.distanceToSquared(toCourt.set(b.x, b.y, b.z)),
    )
    const placed: { x: number; y: number }[] = []
    for (const marker of ordered) {
      const el = labels.current.get(marker.key)
      if (!el) continue
      point.set(marker.x, marker.y, marker.z)
      // Desde dentro de la nave una pista puede quedar detrás de la cámara
      const inFront = toCourt.subVectors(point, camera.position).dot(forward) > 0.5
      point.project(camera)
      // Las pistas que se salen un poco por los lados dejan la etiqueta pegada al borde, para
      // que siempre se puedan pulsar desde la vista general
      const visible = inFront && Math.abs(point.y) < 1.05 && Math.abs(point.x) < 1.6
      el.style.visibility = visible ? 'visible' : 'hidden'
      if (!visible) continue
      const margin = Math.min(64, size.width / 6)
      const x = THREE.MathUtils.clamp(((point.x + 1) / 2) * size.width, margin, size.width - margin)
      let y = ((1 - point.y) / 2) * size.height
      while (placed.some((p) => Math.abs(p.x - x) < el.offsetWidth + 6 && Math.abs(p.y - y) < el.offsetHeight + 4)) {
        y -= el.offsetHeight + 6
      }
      placed.push({ x, y })
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
    }
  })
  return null
}

interface View {
  position: THREE.Vector3
  target: THREE.Vector3
}

/**
 * Vista general: desde la entrada, a la altura de las luminarias, mirando a las pistas. Es como
 * entrar en el club y verlo todo desde encima de la cafetería.
 */
function overviewView(layout: ClubLayout, aspect: number): View {
  const { hall, courtArea } = layout
  const bounds = cameraBounds(layout)
  const target = new THREE.Vector3(0, 0, (courtArea.minZ + courtArea.maxZ) / 2 - 2)
  // En pantallas verticales la cámara se coloca más alta para abarcar las pistas
  const position = new THREE.Vector3(0, aspect < 1 ? bounds.max.y : 7.6, hall.maxZ - 1.2)
  return { target, position: clampToBounds(position, bounds) }
}

/**
 * Vista de una pista: desde el pasillo, detrás de su fondo, como la cámara de una retransmisión
 * (sin meterse en la cafetería ni en los vestuarios).
 */
function courtView(layout: ClubLayout, x: number, z: number, aspect: number): View {
  const target = new THREE.Vector3(x, 0.6, z - 1.5)
  const position = new THREE.Vector3(x, aspect < 1 ? 7.6 : 5.8, Math.min(z + 13, layout.social.minZ - 0.5))
  return { target, position: clampToBounds(position, cameraBounds(layout)) }
}

/**
 * Vista de una zona: desde el pasillo (o desde la entrada, en la recepción), un poco elevada para
 * ver por encima de los tabiques, que no tienen techo.
 */
function zoneView(layout: ClubLayout, zone: ZoneId, aspect: number): View {
  const box = zoneBox(layout, zone)
  const c = center(box)
  const target = new THREE.Vector3(c.x, 0.8, c.z)
  const back = aspect < 1 ? 2.5 : 0
  const position =
    zone === 'reception'
      ? new THREE.Vector3(c.x + 7, 4.2, c.z - 6 - back)
      : new THREE.Vector3(c.x, zone === 'changing' ? 7.5 : 5.8, layout.social.minZ - 2.5 - back)
  return { target, position: clampToBounds(position, cameraBounds(layout)) }
}

/** Mueve la cámara con suavidad y la mantiene siempre dentro de la nave. */
function CameraRig({
  layout,
  selectedId,
  selectedZone,
  overviewKey,
}: {
  layout: ClubLayout
  selectedId: number | null
  selectedZone: ZoneId | null
  overviewKey: number
}) {
  const goal = useRef<View | null>(null)
  const controls = useRef<OrbitControls | null>(null)
  const get = useThree((state) => state.get)
  const aspect = useThree((state) => state.size.width / Math.max(state.size.height, 1))
  const bounds = useMemo(() => cameraBounds(layout), [layout])

  // Controles de órbita de three.js, conectados al lienzo. Si el jugador arrastra, la animación
  // se detiene y manda él.
  useEffect(() => {
    const { camera, gl, invalidate } = get()
    const ctl = new OrbitControls(camera, gl.domElement)
    ctl.enableDamping = true
    ctl.dampingFactor = 0.09
    ctl.minDistance = 2.5
    ctl.maxDistance = 45
    ctl.minPolarAngle = 0.15
    // Se puede mirar casi en horizontal, como una persona dentro de la nave
    ctl.maxPolarAngle = Math.PI / 2 - 0.04
    ctl.zoomToCursor = true
    ctl.screenSpacePanning = false
    ctl.target.copy(overviewView(layout, 1.5).target)
    const stop = () => (goal.current = null)
    const redraw = () => invalidate()
    ctl.addEventListener('start', stop)
    ctl.addEventListener('change', redraw)
    controls.current = ctl
    return () => {
      ctl.removeEventListener('start', stop)
      ctl.removeEventListener('change', redraw)
      ctl.dispose()
      controls.current = null
    }
    // Se crean una sola vez; después el objetivo lo mueve la animación o el propio jugador
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [get])

  // Más campo de visión en pantallas verticales (desde dentro se ve menos a lo ancho)
  useEffect(() => {
    const { camera, invalidate } = get()
    const perspective = camera as THREE.PerspectiveCamera
    perspective.fov = aspect < 1 ? 80 : 66
    perspective.updateProjectionMatrix()
    invalidate()
  }, [get, aspect])

  useEffect(() => {
    const spot = layout.courts.find((c) => c.id === selectedId)
    goal.current = spot
      ? courtView(layout, spot.x, spot.z, aspect)
      : selectedZone
        ? zoneView(layout, selectedZone, aspect)
        : overviewView(layout, aspect)
    get().invalidate()
  }, [layout, selectedId, selectedZone, overviewKey, aspect, get])

  useFrame(({ camera, invalidate }, delta) => {
    const ctl = controls.current
    if (!ctl) return
    const view = goal.current
    if (view) {
      const t = 1 - Math.exp(-Math.min(delta, 0.05) * 4)
      camera.position.lerp(view.position, t)
      ctl.target.lerp(view.target, t)
      if (camera.position.distanceTo(view.position) < 0.02 && ctl.target.distanceTo(view.target) < 0.02) {
        goal.current = null
      }
    }
    const moving = ctl.update(delta)
    // Nunca fuera de la nave: ni la cámara ni el punto al que mira
    clampToBounds(camera.position, bounds)
    ctl.target.x = THREE.MathUtils.clamp(ctl.target.x, bounds.min.x, bounds.max.x)
    ctl.target.z = THREE.MathUtils.clamp(ctl.target.z, bounds.min.z, bounds.max.z)
    ctl.target.y = THREE.MathUtils.clamp(ctl.target.y, 0, 3)
    camera.lookAt(ctl.target)
    // Mientras se anima o la inercia sigue moviendo la cámara, se pide otro fotograma
    if (goal.current || moving) invalidate()
  })

  return null
}
