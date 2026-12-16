// Zonas de la nave que se pueden pulsar (recepción, vestuarios, cafetería y tienda). Cada una
// tiene un volumen invisible que recoge los clics (así se puede pulsar el mostrador, una mesa o
// el suelo) y un contorno lima cuando está elegida o se pasa el ratón por encima.
import type { ThreeEvent } from '@react-three/fiber'
import { useState } from 'react'
import { type Box, center, type ClubLayout, ZONES, type ZoneId, zoneBox } from './layout'
import { COLORS } from './materials'

const VOLUME_HEIGHT = 3.2

export function Zones({
  layout,
  selected,
  onSelect,
}: {
  layout: ClubLayout
  selected: ZoneId | null
  onSelect: (zone: ZoneId) => void
}) {
  const [hovered, setHovered] = useState<ZoneId | null>(null)
  return (
    <group>
      {ZONES.map(({ id }) => {
        const box = zoneBox(layout, id)
        const c = center(box)
        return (
          <group key={id}>
            <mesh
              position={[c.x, VOLUME_HEIGHT / 2, c.z]}
              onClick={(e: ThreeEvent<MouseEvent>) => {
                e.stopPropagation()
                onSelect(id)
              }}
              onPointerOver={(e: ThreeEvent<PointerEvent>) => {
                e.stopPropagation()
                setHovered(id)
                document.body.style.cursor = 'pointer'
              }}
              onPointerOut={() => {
                setHovered(null)
                document.body.style.cursor = ''
              }}
            >
              <boxGeometry args={[box.maxX - box.minX, VOLUME_HEIGHT, box.maxZ - box.minZ]} />
              {/* Invisible pero presente para recibir los clics */}
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            {(selected === id || hovered === id) && <ZoneOutline box={box} strong={selected === id} />}
          </group>
        )
      })}
    </group>
  )
}

function ZoneOutline({ box, strong }: { box: Box; strong: boolean }) {
  const w = box.maxX - box.minX
  const l = box.maxZ - box.minZ
  const c = center(box)
  const t = 0.18
  const bars: [number, number, number, number][] = [
    [c.x, box.minZ, w, t],
    [c.x, box.maxZ, w, t],
    [box.minX, c.z, t, l],
    [box.maxX, c.z, t, l],
  ]
  return (
    <group>
      {bars.map(([x, z, bw, bl], i) => (
        <mesh key={i} rotation-x={-Math.PI / 2} position={[x, 0.03, z]}>
          <planeGeometry args={[bw, bl]} />
          <meshBasicMaterial color={strong ? COLORS.lime : '#ffffff'} transparent opacity={strong ? 0.95 : 0.5} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}
