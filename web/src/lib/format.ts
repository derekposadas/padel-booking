// Utilidades de formato y fechas. Las fechas de la API son "AAAA-MM-DD" sin zona horaria,
// así que se manipulan como fechas locales para evitar desfases de un día.

const currency = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const percent = new Intl.NumberFormat('es-ES', { style: 'percent', maximumFractionDigits: 1 })
const integer = new Intl.NumberFormat('es-ES')

export const formatMoney = (value: number) => currency.format(value)
export const formatPercent = (rate: number) => percent.format(rate)
export const formatNumber = (value: number) => integer.format(value)

/** "2026-06-10" → Date local a medianoche. */
export function parseDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Date → "2026-06-10" (en hora local). */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(iso: string, days: number): string {
  const date = parseDate(iso)
  date.setDate(date.getDate() + days)
  return toIsoDate(date)
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((parseDate(toIso).getTime() - parseDate(fromIso).getTime()) / 86_400_000)
}

/** "miércoles, 10 de junio" */
export function formatLongDate(iso: string): string {
  const text = parseDate(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** "10 jun" */
export function formatShortDate(iso: string): string {
  return parseDate(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '')
}

/** "mié" */
export function formatWeekday(iso: string): string {
  return parseDate(iso).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '')
}

/** "Hoy", "Mañana" o la fecha larga. */
export function formatRelativeDate(iso: string, todayIso: string): string {
  const diff = daysBetween(todayIso, iso)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Mañana'
  if (diff === -1) return 'Ayer'
  return formatLongDate(iso)
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
}
