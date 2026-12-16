// Dibuja muchas copias de una misma pieza (postes, sillas, cristales…) en una sola llamada a la
// tarjeta gráfica. Es la optimización que más se nota: la nave tiene cientos de piezas repetidas.
import { useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'

export interface Placement {
  position: [number, number, number]
  rotation?: [number, number, number]
  scale?: [number, number, number]
  /** Color de esta copia (multiplica el color del material). */
  color?: string
}

interface InstancesProps {
  geometry: THREE.BufferGeometry
  material: THREE.Material
  items: Placement[]
  castShadow?: boolean
  receiveShadow?: boolean
}

const matrix = new THREE.Matrix4()
const position = new THREE.Vector3()
const quaternion = new THREE.Quaternion()
const euler = new THREE.Euler()
const scale = new THREE.Vector3()
const color = new THREE.Color()

export function Instances({ geometry, material, items, castShadow, receiveShadow }: InstancesProps) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const invalidate = useThree((state) => state.invalidate)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    items.forEach((item, i) => {
      position.set(...item.position)
      quaternion.setFromEuler(euler.set(...(item.rotation ?? [0, 0, 0])))
      scale.set(...(item.scale ?? [1, 1, 1]))
      mesh.setMatrixAt(i, matrix.compose(position, quaternion, scale))
      if (item.color) mesh.setColorAt(i, color.set(item.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    // Sin esto three.js usaría la caja de una sola pieza y recortaría copias visibles
    mesh.computeBoundingSphere()
    mesh.computeBoundingBox()
    invalidate()
  }, [items, invalidate])

  if (items.length === 0) return null
  return (
    <instancedMesh
      // Si cambia el número de copias hay que crear el objeto de nuevo
      key={items.length}
      ref={ref}
      args={[geometry, material, items.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  )
}
