import { describe, expect, it } from 'vitest'
import { type Box, COURT, layoutClub } from './layout'

const club = [1, 2, 3, 4].map((id) => ({ id, indoor: true }))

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

    expect(layout.outdoor).toBeNull()
    for (const spot of layout.courts) expect(inside(courtBox(spot), layout.hall)).toBe(true)
    expect(inside(layout.cafe, layout.hall)).toBe(true)
    expect(inside(layout.changing, layout.hall)).toBe(true)
    expect(layout.reception.z).toBeLessThan(layout.hall.maxZ)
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
    const six = [...club, { id: 5, indoor: true }, { id: 6, indoor: true }]
    const layout = layoutClub(six)
    const small = layoutClub(club).hall

    expect(new Set(layout.courts.map((s) => s.z)).size).toBe(2)
    expect(layout.hall.minZ).toBeLessThan(small.minZ)
    for (const spot of layout.courts) expect(inside(courtBox(spot), layout.hall)).toBe(true)
  })

  it('una pista marcada como exterior queda fuera de la nave', () => {
    const layout = layoutClub([...club, { id: 9, indoor: false }])
    const outside = layout.courts.find((s) => s.id === 9)!
    expect(courtBox(outside).minX).toBeGreaterThan(layout.hall.maxX)
  })

  it('funciona con un club vacío', () => {
    const empty = layoutClub([])
    expect(empty.courts).toEqual([])
    expect(empty.hall.maxX).toBeGreaterThan(empty.hall.minX)
  })
})
