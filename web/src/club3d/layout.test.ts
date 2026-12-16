import { describe, expect, it } from 'vitest'
import { COURT, layoutClub } from './layout'

const courts = [
  { id: 1, indoor: true },
  { id: 2, indoor: true },
  { id: 3, indoor: false },
  { id: 4, indoor: false },
]

function overlaps(a: { x: number; z: number }, b: { x: number; z: number }) {
  return Math.abs(a.x - b.x) < COURT.width && Math.abs(a.z - b.z) < COURT.length
}

describe('layoutClub', () => {
  it('mete las pistas cubiertas dentro de la nave y las exteriores fuera', () => {
    const { courts: spots, hall, outdoor } = layoutClub(courts)

    for (const spot of spots.filter((s) => s.indoor)) {
      expect(spot.x - COURT.width / 2).toBeGreaterThanOrEqual(hall.minX)
      expect(spot.x + COURT.width / 2).toBeLessThanOrEqual(hall.maxX)
      expect(spot.z - COURT.length / 2).toBeGreaterThanOrEqual(hall.minZ)
      expect(spot.z + COURT.length / 2).toBeLessThanOrEqual(hall.maxZ)
    }
    for (const spot of spots.filter((s) => !s.indoor)) {
      expect(spot.x - COURT.width / 2).toBeGreaterThan(hall.maxX)
      expect(spot.x - COURT.width / 2).toBeGreaterThanOrEqual(outdoor!.minX)
      expect(spot.x + COURT.width / 2).toBeLessThanOrEqual(outdoor!.maxX)
    }
  })

  it('no solapa pistas y respeta el orden de la API', () => {
    const shuffled = [courts[2], courts[0], courts[3], courts[1]]
    const { courts: spots } = layoutClub(shuffled)

    expect(spots.map((s) => s.id)).toEqual([3, 1, 4, 2])
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) expect(overlaps(spots[i], spots[j])).toBe(false)
    }
  })

  it('agranda la nave cuando el club añade pistas cubiertas', () => {
    const small = layoutClub(courts).hall
    const big = layoutClub([...courts, { id: 5, indoor: true }, { id: 6, indoor: true }]).hall
    expect(big.maxX - big.minX).toBeGreaterThan(small.maxX - small.minX)
  })

  it('funciona sin pistas exteriores y con un club vacío', () => {
    expect(layoutClub(courts.filter((c) => c.indoor)).outdoor).toBeNull()
    const empty = layoutClub([])
    expect(empty.courts).toEqual([])
    expect(empty.hall.maxX).toBeGreaterThan(empty.hall.minX)
  })

  it('deja la cafetería fuera de la nave y de la explanada', () => {
    const { cafe, hall, outdoor } = layoutClub(courts)
    expect(cafe.x - cafe.width / 2).toBeGreaterThan(hall.maxX)
    expect(cafe.x - cafe.width / 2).toBeGreaterThan(outdoor!.maxX)
  })
})
