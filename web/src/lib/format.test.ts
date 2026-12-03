import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, formatMoney, formatRelativeDate, initials, parseDate, toIsoDate } from './format'

describe('fechas', () => {
  it('convierte entre texto y Date sin desfases de zona horaria', () => {
    const date = parseDate('2026-06-10')
    expect(date.getDate()).toBe(10)
    expect(date.getMonth()).toBe(5)
    expect(toIsoDate(date)).toBe('2026-06-10')
  })

  it('suma días cambiando de mes y de año', () => {
    expect(addDays('2026-06-30', 1)).toBe('2026-07-01')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('cuenta los días entre dos fechas, también con cambio de hora', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
    expect(daysBetween('2026-06-10', '2026-06-03')).toBe(-7)
  })

  it('muestra Hoy, Mañana y Ayer', () => {
    expect(formatRelativeDate('2026-06-10', '2026-06-10')).toBe('Hoy')
    expect(formatRelativeDate('2026-06-11', '2026-06-10')).toBe('Mañana')
    expect(formatRelativeDate('2026-06-09', '2026-06-10')).toBe('Ayer')
    expect(formatRelativeDate('2026-06-15', '2026-06-10')).toMatch(/^Lunes, 15 de junio$/)
  })
})

describe('formatos', () => {
  it('formatea euros en español', () => {
    expect(formatMoney(24)).toMatch(/^24,00\s€$/)
  })

  it('saca las iniciales del nombre', () => {
    expect(initials('Lucía Martín García')).toBe('LM')
    expect(initials('  ana ')).toBe('A')
  })
})
