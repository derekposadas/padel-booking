// Escena 3D del club. Se carga bajo demanda (React.lazy) para que three.js solo se
// descargue en la página de reservas.
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { type RefObject, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ClubGrounds } from './ClubGrounds'
import { center, type ClubLayout, type CourtSpot, layoutClub } from './layout'
import { PadelCourt } from './PadelCourt'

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
}

/** Altura (m) a la que flota la etiqueta de cada pista. */
const LABEL_HEIGHT = 6.2

export default function ClubScene({ courts, selectedId, onSelect, overviewKey }: ClubSceneProps) {
  const layout = useMemo(() => layoutClub(courts), [courts])
  const byId = useMemo(() => new Map(courts.map((c) => [c.id, c])), [courts])
  const labels = useRef(new Map<number, HTMLButtonElement>())
  const initial = overviewView(layout, 1.6)

  return (
    <>
      <Canvas
        shadows="percentage"
        dpr={[1, 2]}
        camera={{ fov: 40, near: 0.5, far: 1500, position: initial.position.toArray() }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
        }}
        aria-hidden="true"
      >
        <Lights layout={layout} />
        <ClubGrounds layout={layout} />
        {layout.courts.map((spot) => {
          const court = byId.get(spot.id)!
          return (
            <PadelCourt
              key={spot.id}
              name={court.name}
              x={spot.x}
              z={spot.z}
              indoor={spot.indoor}
              freeSlots={court.freeSlots}
              selected={spot.id === selectedId}
              onSelect={() => onSelect(spot.id)}
            />
          )
        })}
        <CameraRig layout={layout} selectedId={selectedId} overviewKey={overviewKey} />
        <LabelTracker spots={layout.courts} labels={labels} />
      </Canvas>

      {/* Etiquetas flotantes: botones normales que siguen a cada pista en pantalla */}
      <div className="club-labels">
        {layout.courts.map((spot) => {
          const court = byId.get(spot.id)!
          const full = court.freeSlots === 0
          return (
            <button
              key={spot.id}
              ref={(el) => {
                if (el) labels.current.set(spot.id, el)
                else labels.current.delete(spot.id)
              }}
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
      </div>
    </>
  )
}

/** Coloca cada etiqueta sobre su pista en cada fotograma. */
function LabelTracker({ spots, labels }: { spots: CourtSpot[]; labels: RefObject<Map<number, HTMLButtonElement>> }) {
  const point = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    for (const spot of spots) {
      const el = labels.current.get(spot.id)
      if (!el) continue
      point.set(spot.x, LABEL_HEIGHT, spot.z).project(camera)
      const visible = point.z < 1 && Math.abs(point.x) < 1.1 && Math.abs(point.y) < 1.1
      el.style.visibility = visible ? 'visible' : 'hidden'
      if (!visible) continue
      const x = ((point.x + 1) / 2) * size.width
      const y = ((1 - point.y) / 2) * size.height
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
    }
  })
  return null
}

function Lights({ layout }: { layout: ClubLayout }) {
  const { bounds } = layout
  const c = center(bounds)
  const span = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ)
  return (
    <>
      <hemisphereLight args={['#dfe9ff', '#4a5040', 1.1]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[c.x - span * 0.3, 60, c.z + span * 0.5]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-span * 0.75}
        shadow-camera-right={span * 0.75}
        shadow-camera-top={span * 0.75}
        shadow-camera-bottom={-span * 0.75}
        shadow-camera-near={1}
        shadow-camera-far={200}
      >
        <object3D attach="target" position={[c.x, 0, c.z]} />
      </directionalLight>
    </>
  )
}

interface View {
  position: THREE.Vector3
  target: THREE.Vector3
}

const FOV = 40
/** Dirección desde la que se mira el club: de frente, desde arriba y un poco de lado. */
const OVERVIEW_DIR = new THREE.Vector3(-0.08, 0.74, 0.66).normalize()

/** Vista general: la distancia justa para que todo el club quepa en pantalla. */
function overviewView(layout: ClubLayout, aspect: number): View {
  // Se encuadra la nave (con un poco de margen hacia la entrada); el aparcamiento queda en el borde
  const area = layout.outdoor ? { ...layout.bounds, maxZ: layout.hall.maxZ } : layout.hall
  const c = center(area)
  const width = area.maxX - area.minX + 4
  const depth = area.maxZ - area.minZ + 6
  const vertical = THREE.MathUtils.degToRad(FOV) / 2
  const horizontal = Math.atan(Math.tan(vertical) * aspect)
  const distance = Math.min(260, Math.max(width / 2 / Math.tan(horizontal), (depth * 0.9) / 2 / Math.tan(vertical)) + depth * 0.15)
  const target = new THREE.Vector3(c.x, 0, c.z + 2)
  return { target, position: target.clone().addScaledVector(OVERVIEW_DIR, distance) }
}

/**
 * Vista de una pista: desde el fondo y por debajo de la cubierta de la nave, como la cámara
 * de una retransmisión. En pantallas verticales se aleja para que quepa a lo ancho.
 */
function courtView(x: number, z: number, aspect: number): View {
  const target = new THREE.Vector3(x, 0.8, z - 1)
  const back = aspect < 1 ? 36 : 25
  return { target, position: new THREE.Vector3(x, 8.2, z + back) }
}

/** Mueve la cámara con suavidad hacia la pista elegida o hacia la vista general. */
function CameraRig({ layout, selectedId, overviewKey }: { layout: ClubLayout; selectedId: number | null; overviewKey: number }) {
  const goal = useRef<View | null>(null)
  const { camera, gl, size } = useThree()
  const aspect = size.width / Math.max(size.height, 1)

  // Controles de órbita de three.js: arrastrar para girar, rueda o pellizco para acercar
  const controls = useMemo(() => {
    const ctl = new OrbitControls(camera)
    ctl.enableDamping = true
    ctl.dampingFactor = 0.08
    ctl.minDistance = 8
    ctl.maxDistance = 280
    ctl.maxPolarAngle = Math.PI / 2.15
    // La rueda acerca hacia donde apunta el ratón (más natural para mirar un rincón del club)
    ctl.zoomToCursor = true
    ctl.target.copy(center3(layout))
    return ctl
    // Se crean una sola vez; después el objetivo lo mueve la animación o el propio jugador
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera])

  useEffect(() => {
    const spot = layout.courts.find((c) => c.id === selectedId)
    goal.current = spot ? courtView(spot.x, spot.z, aspect) : overviewView(layout, aspect)
  }, [layout, selectedId, overviewKey, aspect])

  // Si el jugador arrastra, la animación se detiene y manda él
  useEffect(() => {
    controls.connect(gl.domElement)
    const stop = () => (goal.current = null)
    controls.addEventListener('start', stop)
    return () => {
      controls.removeEventListener('start', stop)
      controls.disconnect()
    }
  }, [controls, gl])

  useFrame((_, delta) => {
    const view = goal.current
    if (view) {
      const t = 1 - Math.exp(-delta * 3.5)
      camera.position.lerp(view.position, t)
      controls.target.lerp(view.target, t)
      if (camera.position.distanceTo(view.position) < 0.05 && controls.target.distanceTo(view.target) < 0.05) {
        goal.current = null
      }
    }
    controls.update(delta)
  })

  return null
}

function center3(layout: ClubLayout) {
  const c = center(layout.bounds)
  return new THREE.Vector3(c.x, 0, c.z)
}
