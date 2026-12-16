// Distribución del club en el espacio 3D (en metros). Es una función pura para poder probarla
// sin WebGL. Todo el club cabe en una sola nave industrial, y la cámara nunca sale de ella:
//
//   fondo de la nave
//   ┌───────────────────────────────────────────────┐
//   │  [Pista 1]  [Pista 2]  [Pista 3]  [Pista 4]   │  zona de pistas (filas de hasta 4)
//   │ ───────────── pasillo ─────────────────────── │
//   │  vestuarios   recepción  ▒▒  cafetería tienda │  zona social
//   └──────────────────────[entrada]────────────────┘
//                  plaza y aparcamiento (se ven al ocultar las paredes)
//
// Ejes: X a lo ancho de la nave, Z de fondo (−) a entrada (+) e Y hacia arriba.

/** Medidas reglamentarias de una pista de pádel. */
export const COURT = { width: 10, length: 20 } as const

/** Altura de los aleros y de la cumbrera de la nave. */
export const EAVE = 9
export const RIDGE = 11.5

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
  x: number
  z: number
}

export interface ClubLayout {
  courts: CourtSpot[]
  hall: Box
  /** Zona de pistas (de la pared del fondo al pasillo). */
  courtArea: Box
  /** Franja delantera de la nave con los servicios del club. */
  social: Box
  changing: Box
  reception: { x: number; z: number }
  cafe: Box
  shop: Box
  entrance: { x: number; width: number }
  /** Plaza de acceso y aparcamiento delante de la entrada (fuera de la nave). */
  parking: Box
}

/** Zonas de la nave que se pueden pulsar en la maqueta. */
export type ZoneId = 'cafe' | 'reception' | 'changing' | 'shop'

export const ZONES: { id: ZoneId; name: string }[] = [
  { id: 'reception', name: 'Recepción' },
  { id: 'changing', name: 'Vestuarios' },
  { id: 'cafe', name: 'Cafetería' },
  { id: 'shop', name: 'Tienda' },
]

/** Caja que ocupa cada zona (para pulsarla y para encuadrarla con la cámara). */
export function zoneBox(layout: ClubLayout, zone: ZoneId): Box {
  switch (zone) {
    case 'cafe':
      return layout.cafe
    case 'shop':
      return layout.shop
    case 'changing':
      return layout.changing
    case 'reception': {
      const { x, z } = layout.reception
      return { minX: x - 2.2, maxX: x + 2.2, minZ: z - 3, maxZ: z + 3 }
    }
  }
}

function rowsOf<T>(items: T[], size: number): T[][] {
  const rows: T[][] = []
  for (let i = 0; i < items.length; i += size) rows.push(items.slice(i, i + size))
  return rows
}

/**
 * Coloca las pistas en filas de hasta cuatro. Todas van dentro de la nave: el club entero está
 * bajo techo (el campo "cubierta" de cada pista se sigue mostrando en la ficha, pero no cambia
 * dónde se dibuja).
 */
export function layoutClub(courts: { id: number }[]): ClubLayout {
  const pitchX = COURT.width + GAP_X
  const pitchZ = COURT.length + GAP_Z

  const columns = Math.min(Math.max(courts.length, 1), COLUMNS)
  const rows = rowsOf(courts, COLUMNS)
  const rowCount = Math.max(rows.length, 1)
  const courtsWidth = columns * COURT.width + (columns - 1) * GAP_X
  const hallWidth = Math.max(courtsWidth + 2 * SIDE_MARGIN, MIN_HALL_WIDTH)

  // La fila más cercana a la entrada tiene su centro en z = 0; las demás van hacia el fondo
  const courtsMaxZ = COURT.length / 2
  const courtsMinZ = -(rowCount - 1) * pitchZ - COURT.length / 2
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
    row.forEach((c, i) => spots.push({ id: c.id, x: -rowWidth / 2 + COURT.width / 2 + i * pitchX, z: -r * pitchZ }))
  })

  const social: Box = { minX: hall.minX, maxX: hall.maxX, minZ: courtsMaxZ + WALKWAY, maxZ: hall.maxZ }
  const courtArea: Box = { minX: hall.minX, maxX: hall.maxX, minZ: hall.minZ, maxZ: social.minZ }
  const changing: Box = { minX: hall.minX + 1, maxX: hall.minX + 13, minZ: hall.maxZ - 8, maxZ: hall.maxZ - 0.3 }
  const reception = { x: -ENTRANCE_WIDTH / 2 - 4.5, z: hall.maxZ - 5 }
  // A la derecha de la entrada, la cafetería y, junto a ella, la tienda de palas y accesorios
  const servicesMinX = ENTRANCE_WIDTH / 2 + 3
  const split = servicesMinX + (hall.maxX - 0.3 - servicesMinX) * 0.55
  const cafe: Box = { minX: servicesMinX, maxX: split - 0.25, minZ: social.minZ + 1, maxZ: hall.maxZ - 0.3 }
  const shop: Box = { minX: split + 0.25, maxX: hall.maxX - 0.3, minZ: social.minZ + 1, maxZ: hall.maxZ - 0.3 }

  return {
    courts: spots,
    hall,
    courtArea,
    social,
    changing,
    reception,
    cafe,
    shop,
    entrance: { x: 0, width: ENTRANCE_WIDTH },
    parking: { minX: hall.minX, maxX: hall.maxX, minZ: hall.maxZ + 1, maxZ: hall.maxZ + 18 },
  }
}

/** Centro de una caja. */
export function center(box: Box): { x: number; z: number } {
  return { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 }
}

/** Margen (m) que se deja entre la cámara y los cerramientos. */
const CAMERA_MARGIN = 0.8

/**
 * Espacio por el que puede moverse la cámara: el interior de la nave, desde la altura de los
 * ojos hasta justo debajo de las vigas. Así nunca se sale del club.
 */
export function cameraBounds(layout: ClubLayout) {
  const { hall } = layout
  return {
    min: { x: hall.minX + CAMERA_MARGIN, y: 1.5, z: hall.minZ + CAMERA_MARGIN },
    max: { x: hall.maxX - CAMERA_MARGIN, y: EAVE - 0.5, z: hall.maxZ - CAMERA_MARGIN },
  }
}

/** Ajusta un punto para que quede dentro de los límites de la cámara. */
export function clampToBounds<T extends { x: number; y: number; z: number }>(point: T, bounds: ReturnType<typeof cameraBounds>): T {
  point.x = Math.min(Math.max(point.x, bounds.min.x), bounds.max.x)
  point.y = Math.min(Math.max(point.y, bounds.min.y), bounds.max.y)
  point.z = Math.min(Math.max(point.z, bounds.min.z), bounds.max.z)
  return point
}
