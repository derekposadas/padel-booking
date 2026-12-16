import { describe, expect, it } from 'vitest'
import { type Box, cameraBounds, clampToBounds, COURT, EAVE, layoutClub, ZONES, zoneBox } from './layout'

const club = [1, 2, 3, 4].map((id) => ({ id }))

function courtBox(spot: { x: number; z: number }): Box {
  return {
    minX: spot.x - COURT.width / 2,
    maxX: spot.x + COURT.width / 2,
    minZ: spot.z - COURT.length / 2,
    maxZ: spot.z + COURT.length / 2,
  }
}

const inside = (a: Box, b: Box) => a.minX >= b.minX && a.maxX <= b.maxX && a.minZ >= b.minZ && a.maxZ <= b.maxZ
const overlaps = (a: Box, b: Box) => a.minX < b.maxX && b.minX < a.maxX && a.minZ < b.maxZ && b.minZ < a.maxZ

describe('layoutClub', () => {
  it('mete las cuatro pistas, la cafetería, la recepción y los vestuarios en la misma nave', () => {
    const layout = layoutClub(club)

    for (const spot of layout.courts) expect(inside(courtBox(spot), layout.courtArea)).toBe(true)
    expect(inside(layout.cafe, layout.hall)).toBe(true)
    expect(inside(layout.changing, layout.hall)).toBe(true)
    expect(layout.reception.z).toBeLessThan(layout.hall.maxZ)
  })

  it('pone la tienda junto a la cafetería, sin solaparse, dentro de la nave', () => {
    const { shop, cafe, hall, social } = layoutClub(club)
    expect(inside(shop, hall)).toBe(true)
    expect(overlaps(shop, cafe)).toBe(false)
    expect(shop.minZ).toBeGreaterThanOrEqual(social.minZ)
  })

  it('cada zona pulsable tiene su caja dentro de la nave', () => {
    const layout = layoutClub(club)
    for (const zone of ZONES) expect(inside(zoneBox(layout, zone.id), layout.hall)).toBe(true)
  })

  it('el aparcamiento queda fuera, delante de la entrada', () => {
    const { parking, hall } = layoutClub(club)
    expect(parking.minZ).toBeGreaterThan(hall.maxZ)
  })

  it('con ocho pistas hace dos filas de cuatro', () => {
    const layout = layoutClub([1, 2, 3, 4, 5, 6, 7, 8].map((id) => ({ id })))
    const rows = new Set(layout.courts.map((s) => s.z))
    expect(rows.size).toBe(2)
    for (const z of rows) expect(layout.courts.filter((s) => s.z === z)).toHaveLength(4)
  })

  it('separa la zona social de las pistas con un pasillo', () => {
    const layout = layoutClub(club)
    for (const spot of layout.courts) {
      const box = courtBox(spot)
      expect(box.maxZ).toBeLessThan(layout.social.minZ)
      expect(overlaps(box, layout.cafe)).toBe(false)
      expect(overlaps(box, layout.changing)).toBe(false)
    }
  })

  it('deja la entrada libre entre la recepción y la cafetería', () => {
    const { entrance, cafe, changing } = layoutClub(club)
    expect(cafe.minX).toBeGreaterThan(entrance.x + entrance.width / 2)
    expect(changing.maxX).toBeLessThan(entrance.x - entrance.width / 2)
  })

  it('no solapa pistas y respeta el orden de la API', () => {
    const { courts: spots } = layoutClub([club[2], club[0], club[3], club[1]])

    expect(spots.map((s) => s.id)).toEqual([3, 1, 4, 2])
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) expect(overlaps(courtBox(spots[i]), courtBox(spots[j]))).toBe(false)
    }
  })

  it('si el club añade más de cuatro pistas, abre otra fila hacia el fondo de la nave', () => {
    const layout = layoutClub([...club, { id: 5 }, { id: 6 }])
    const small = layoutClub(club).hall

    expect(new Set(layout.courts.map((s) => s.z)).size).toBe(2)
    expect(layout.hall.minZ).toBeLessThan(small.minZ)
    for (const spot of layout.courts) expect(inside(courtBox(spot), layout.hall)).toBe(true)
  })

  it('funciona con un club vacío', () => {
    const empty = layoutClub([])
    expect(empty.courts).toEqual([])
    expect(empty.hall.maxX).toBeGreaterThan(empty.hall.minX)
  })
})

describe('límites de la cámara', () => {
  const layout = layoutClub(club)
  const bounds = cameraBounds(layout)

  it('quedan dentro de la nave y por debajo de las vigas', () => {
    expect(bounds.min.x).toBeGreaterThan(layout.hall.minX)
    expect(bounds.max.x).toBeLessThan(layout.hall.maxX)
    expect(bounds.min.z).toBeGreaterThan(layout.hall.minZ)
    expect(bounds.max.z).toBeLessThan(layout.hall.maxZ)
    expect(bounds.max.y).toBeLessThan(EAVE)
    expect(bounds.min.y).toBeGreaterThan(1)
  })

  it('devuelven dentro de la nave una cámara que intenta salir', () => {
    const outside = { x: 500, y: 80, z: -300 }
    clampToBounds(outside, bounds)
    expect(outside).toEqual({ x: bounds.max.x, y: bounds.max.y, z: bounds.min.z })

    const underground = clampToBounds({ x: 0, y: -4, z: 0 }, bounds)
    expect(underground.y).toBe(bounds.min.y)
  })
})
