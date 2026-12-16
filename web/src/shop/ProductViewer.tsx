// Visor 3D de un producto: gira solo y se puede girar a mano (arrastrar) y acercar (rueda o
// pellizco). Se carga bajo demanda junto con three.js.
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { disposeModel, framedProductModel, type ModelSpec } from './productModels'

export default function ProductViewer({ spec, label }: { spec: ModelSpec; label: string }) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ fov: 30, near: 0.01, far: 20, position: [0.25, 0.12, 1.25] }}
      gl={{ antialias: true, alpha: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
      }}
      aria-label={label}
    >
      <Studio />
      <ProductObject spec={spec} />
      <Turntable />
    </Canvas>
  )
}

/** Iluminación de estudio: mapa de entorno, luz principal y contraluz. */
function Studio() {
  const get = useThree((state) => state.get)
  useLayoutEffect(() => {
    const { gl, scene, invalidate } = get()
    const pmrem = new THREE.PMREMGenerator(gl)
    const room = new RoomEnvironment()
    const texture = pmrem.fromScene(room, 0.02).texture
    scene.environment = texture
    invalidate()
    return () => {
      scene.environment = null
      texture.dispose()
      room.dispose()
      pmrem.dispose()
    }
  }, [get])
  return (
    <>
      <directionalLight position={[1.5, 2, 2]} intensity={1.6} />
      <directionalLight position={[-2, 1, -1.5]} intensity={0.8} color="#cfe0ff" />
    </>
  )
}

function ProductObject({ spec }: { spec: ModelSpec }) {
  const object = useMemo(() => framedProductModel(spec), [spec])
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    invalidate()
    return () => disposeModel(object)
  }, [object, invalidate])
  return <primitive object={object} />
}

/** Gira el producto solo; al arrastrar manda el jugador y a los 3 s vuelve a girar. */
function Turntable() {
  const controls = useRef<OrbitControls | null>(null)
  const get = useThree((state) => state.get)

  useEffect(() => {
    const { camera, gl, invalidate } = get()
    const ctl = new OrbitControls(camera, gl.domElement)
    ctl.enableDamping = true
    ctl.enablePan = false
    ctl.minDistance = 0.45
    ctl.maxDistance = 2.2
    ctl.autoRotate = true
    ctl.autoRotateSpeed = 2.4
    let resume: ReturnType<typeof setTimeout> | undefined
    const start = () => {
      ctl.autoRotate = false
      clearTimeout(resume)
    }
    const end = () => {
      resume = setTimeout(() => {
        ctl.autoRotate = true
        invalidate()
      }, 3000)
    }
    const redraw = () => invalidate()
    ctl.addEventListener('start', start)
    ctl.addEventListener('end', end)
    ctl.addEventListener('change', redraw)
    controls.current = ctl
    return () => {
      clearTimeout(resume)
      ctl.removeEventListener('start', start)
      ctl.removeEventListener('end', end)
      ctl.removeEventListener('change', redraw)
      ctl.dispose()
      controls.current = null
    }
  }, [get])

  useFrame(({ invalidate }, delta) => {
    const ctl = controls.current
    if (!ctl) return
    const moved = ctl.update(delta)
    // Mientras gira solo (o le queda inercia) se pide el siguiente fotograma
    if (ctl.autoRotate || moved) invalidate()
  })
  return null
}
