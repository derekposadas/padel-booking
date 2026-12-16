// Distribución del club en el espacio 3D (en metros). Es una función pura para poder probarla
// sin WebGL. Todo el club cabe en una sola nave industrial:
//
//   fondo de la nave
//   ┌───────────────────────────────────────────────┐
//   │  [Pista 1]  [Pista 2]  [Pista 3]  [Pista 4]   │  zona de pistas (filas de hasta 4)
//   │ ───────────── pasillo ─────────────────────── │
//   │  vestuarios   recepción  ▒▒  cafetería        │  zona social
//   └──────────────────────[entrada]────────────────┘
//                  plaza y aparcamiento
//
// Ejes: X a lo ancho del club, Z de fondo (−) a entrada (+) e Y hacia arriba. Si el club marcara
// alguna pista como exterior, se coloca fuera, al lado de la nave.

/** Medidas reglamentarias de una pista de pádel. */
export const COURT = { width: 10, length: 20 } as const

const COLUMNS = 4
const GAP_X = 3
const GAP_Z = 5
const SIDE_MARGIN = 4
const BACK_MARGIN = 4
/** Pasillo entre las pistas y la zona social. */
export const WALKWAY = 4
/** Fondo de la zona social (vestuarios, recepción, cafetería). */
export const SOCIAL_DEPTH = 14
/** Ancho mínimo de la nave para que quepa la zona social. */
const MIN_HALL_WIDTH = 46
const ENTRANCE_WIDTH = 6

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
  /** Franja delantera de la nave con los servicios del club. */
  social: Box
  changing: Box
  reception: { x: number; z: number }
  cafe: Box
  entrance: { x: number; width: number }
  /** Plaza y aparcamiento delante de la entrada. */
  parking: Box
  outdoor: Box | null
  bounds: Box
}

function rowsOf<T>(items: T[], size: number): T[][] {
  const rows: T[][] = []
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size))
  return rows
}

export function layoutClub(courts: { id: number; indoor: boolean }[]): ClubLayout {
  const indoor = courts.filter((c) => c.indoor)
  const outdoor = courts.filter((c) => !c.indoor)
  const pitchX = COURT.width + GAP_X
  const pitchZ = COURT.length + GAP_Z

  const columns = Math.min(Math.max(indoor.length, 1), COLUMNS)
  const rows = rowsOf(indoor, COLUMNS)
  const rowCount = Math.max(rows.length, 1)
  const courtsWidth = columns * COURT.width + (columns - 1) * GAP_X
  const hallWidth = Math.max(courtsWidth + 2 * SIDE_MARGIN, MIN_HALL_WIDTH)

  // La fila más cercana a la entrada tiene su centro en z = 0; las demás van hacia el fondo
  const frontRowZ = 0
  const courtsMaxZ = frontRowZ + COURT.length / 2
  const courtsMinZ = frontRowZ - (rowCount - 1) * pitchZ - COURT.length / 2
  const hall: Box = {
    minX: -hallWidth / 2,
    maxX: hallWidth / 2,
    minZ: courtsMinZ - BACK_MARGIN,
    maxZ: courtsMaxZ + WALKWAY + SOCIAL_DEPTH,
  }

  const spots: CourtSpot[] = []
  rows.forEach((row, r) => {
    // Cada fila se centra en la nave (la última puede tener menos pistas)
    const rowWidth = row.length * COURT.width + (row.length - 1) * GAP_X
    row.forEach((c, i) => {
      spots.push({ id: c.id, indoor: true, x: -rowWidth / 2 + COURT.width / 2 + i * pitchX, z: frontRowZ - r * pitchZ })
    })
  })

  const social: Box = { minX: hall.minX, maxX: hall.maxX, minZ: courtsMaxZ + WALKWAY, maxZ: hall.maxZ }
  const entrance = { x: 0, width: ENTRANCE_WIDTH }
  const changing: Box = { minX: hall.minX + 1, maxX: hall.minX + 13, minZ: hall.maxZ - 8, maxZ: hall.maxZ - 0.3 }
  const reception = { x: -ENTRANCE_WIDTH / 2 - 4.5, z: hall.maxZ - 5 }
  const cafe: Box = { minX: ENTRANCE_WIDTH / 2 + 3, maxX: hall.maxX - 1, minZ: social.minZ + 1, maxZ: hall.maxZ - 0.3 }
  const parking: Box = { minX: hall.minX, maxX: hall.maxX, minZ: hall.maxZ + 1, maxZ: hall.maxZ + 15 }

  let outdoorBox: Box | null = null
  if (outdoor.length > 0) {
    const firstX = hall.maxX + 10 + COURT.width / 2
    outdoor.forEach((c, i) => spots.push({ id: c.id, indoor: false, x: firstX + i * pitchX, z: 0 }))
    outdoorBox = {
      minX: hall.maxX + 7,
      maxX: firstX + (outdoor.length - 1) * pitchX + COURT.width / 2 + 3,
      minZ: -COURT.length / 2 - 3,
      maxZ: COURT.length / 2 + 3,
    }
  }

  const bounds: Box = {
    minX: hall.minX,
    maxX: outdoorBox ? outdoorBox.maxX : hall.maxX,
    minZ: hall.minZ,
    maxZ: parking.maxZ,
  }

  // Se devuelven en el orden de entrada, que es el orden en el que la API lista las pistas
  const order = new Map(courts.map((c, i) => [c.id, i]))
  spots.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))

  return { courts: spots, hall, social, changing, reception, cafe, entrance, parking, outdoor: outdoorBox, bounds }
}

/** Centro de una caja. */
export function center(box: Box): { x: number; z: number } {
  return { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 }
}
