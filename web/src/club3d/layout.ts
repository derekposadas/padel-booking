// Distribución del club en el espacio 3D (en metros). Es una función pura para poder probarla
// sin WebGL: las pistas cubiertas van dentro de la nave industrial, una al lado de otra, y las
// exteriores en la explanada de la derecha, junto a la cafetería.
//
// Ejes: X a lo ancho del club, Z a lo largo de las pistas (de fondo a fondo) e Y hacia arriba.

/** Medidas reglamentarias de una pista de pádel. */
export const COURT = { width: 10, length: 20 } as const

/** Separación entre pistas y márgenes de la nave. */
const GAP = 3
const SIDE_MARGIN = 4
const END_MARGIN = 5
/** Pasillo entre la nave y la zona exterior. */
const PATH = 10
const CAFE = { width: 9, depth: 7 }

export interface Box {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export interface CourtSpot {
  id: number
  indoor: boolean
  x: number
  z: number
}

export interface ClubLayout {
  courts: CourtSpot[]
  hall: Box
  outdoor: Box | null
  cafe: { x: number; z: number; width: number; depth: number }
  bounds: Box
}

export function layoutClub(courts: { id: number; indoor: boolean }[]): ClubLayout {
  const indoor = courts.filter((c) => c.indoor)
  const outdoor = courts.filter((c) => !c.indoor)
  const pitch = COURT.width + GAP

  // La nave mide lo justo para sus pistas cubiertas (y nunca menos que una)
  const hallSlots = Math.max(indoor.length, 1)
  const hallWidth = hallSlots * COURT.width + (hallSlots - 1) * GAP + 2 * SIDE_MARGIN
  const hall: Box = {
    minX: -hallWidth / 2,
    maxX: hallWidth / 2,
    minZ: -(COURT.length / 2 + END_MARGIN),
    maxZ: COURT.length / 2 + END_MARGIN,
  }

  const spots: CourtSpot[] = indoor.map((c, i) => ({
    id: c.id,
    indoor: true,
    x: hall.minX + SIDE_MARGIN + COURT.width / 2 + i * pitch,
    z: 0,
  }))

  let outdoorBox: Box | null = null
  let cafeX = hall.maxX + PATH / 2 + CAFE.width / 2
  if (outdoor.length > 0) {
    const firstX = hall.maxX + PATH + COURT.width / 2
    outdoor.forEach((c, i) => spots.push({ id: c.id, indoor: false, x: firstX + i * pitch, z: 0 }))
    const lastX = firstX + (outdoor.length - 1) * pitch
    outdoorBox = {
      minX: hall.maxX + PATH - 3,
      maxX: lastX + COURT.width / 2 + 3,
      minZ: -(COURT.length / 2 + 3),
      maxZ: COURT.length / 2 + 3,
    }
    cafeX = outdoorBox.maxX + 3 + CAFE.width / 2
  }

  // La cafetería queda al final de la explanada, junto a la última pista exterior
  const cafe = { x: cafeX, z: COURT.length / 2 - CAFE.depth / 2, width: CAFE.width, depth: CAFE.depth }

  const bounds: Box = {
    minX: hall.minX,
    maxX: cafe.x + cafe.width / 2,
    minZ: hall.minZ,
    maxZ: hall.maxZ,
  }

  // Se devuelven en el orden de entrada, que es el orden en el que la API lista las pistas
  const order = new Map(courts.map((c, i) => [c.id, i]))
  spots.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))

  return { courts: spots, hall, outdoor: outdoorBox, cafe, bounds }
}

/** Centro de una caja. */
export function center(box: Box): { x: number; z: number } {
  return { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 }
}
