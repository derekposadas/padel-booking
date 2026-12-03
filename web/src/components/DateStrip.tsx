import { addDays, formatShortDate, formatWeekday } from '../lib/format'

interface DateStripProps {
  today: string
  days: number
  value: string
  onChange: (date: string) => void
}

/** Fila de días seleccionables (hoy + los N siguientes), con scroll horizontal en móvil. */
export function DateStrip({ today, days, value, onChange }: DateStripProps) {
  const dates = Array.from({ length: days + 1 }, (_, i) => addDays(today, i))
  return (
    <div className="date-strip" role="tablist" aria-label="Elige el día">
      {dates.map((date, i) => (
        <button
          key={date}
          type="button"
          role="tab"
          aria-selected={date === value}
          className={`date-chip ${date === value ? 'active' : ''}`}
          onClick={() => onChange(date)}
        >
          <span className="date-chip-day">{i === 0 ? 'Hoy' : formatWeekday(date)}</span>
          <span className="date-chip-date">{formatShortDate(date)}</span>
        </button>
      ))}
    </div>
  )
}
