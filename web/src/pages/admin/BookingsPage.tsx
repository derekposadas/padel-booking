import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../../api/api'
import type { Booking, BookingStatus } from '../../api/types'
import { EmptyState, ErrorState, Spinner } from '../../components/Feedback'
import { addDays, formatMoney, formatShortDate, formatWeekday } from '../../lib/format'
import { BookingDetailModal } from './AgendaPage'

export function BookingsPage() {
  const club = useQuery({ queryKey: ['club'], queryFn: api.club })
  if (club.isPending) return <Spinner />
  if (club.isError) return <ErrorState error={club.error} />
  return <BookingsList today={club.data.today} />
}

function BookingsList({ today }: { today: string }) {
  const [from, setFrom] = useState(addDays(today, -7))
  const [to, setTo] = useState(addDays(today, 7))
  const [courtId, setCourtId] = useState<number | undefined>()
  const [status, setStatus] = useState<BookingStatus | undefined>()
  const [selected, setSelected] = useState<Booking | null>(null)

  const courts = useQuery({ queryKey: ['admin', 'courts'], queryFn: api.admin.courts })
  const bookings = useQuery({
    queryKey: ['admin', 'bookings', 'list', from, to, courtId, status],
    queryFn: () => api.admin.bookings({ from, to, courtId, status }),
    enabled: from <= to,
  })

  const confirmed = bookings.data?.filter((b) => b.status === 'CONFIRMED') ?? []
  const revenue = confirmed.reduce((sum, b) => sum + b.price, 0)

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Reservas</span>
          <h1>Todas las reservas</h1>
          <p className="muted">
            {bookings.data ? `${bookings.data.length} resultados · ${formatMoney(revenue)} confirmados` : '…'}
          </p>
        </div>
      </header>

      <div className="filters">
        <label className="field field-inline">
          <span>Desde</span>
          <input type="date" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} />
        </label>
        <label className="field field-inline">
          <span>Hasta</span>
          <input type="date" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} />
        </label>
        <label className="field field-inline">
          <span>Pista</span>
          <select value={courtId ?? ''} onChange={(e) => setCourtId(e.target.value ? Number(e.target.value) : undefined)}>
            <option value="">Todas</option>
            {courts.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field field-inline">
          <span>Estado</span>
          <select value={status ?? ''} onChange={(e) => setStatus((e.target.value || undefined) as BookingStatus | undefined)}>
            <option value="">Todos</option>
            <option value="CONFIRMED">Confirmadas</option>
            <option value="CANCELLED">Canceladas</option>
          </select>
        </label>
      </div>

      {from > to && <p className="form-error">La fecha inicial no puede ser posterior a la final.</p>}
      {bookings.isPending && from <= to && <Spinner label="Buscando reservas" />}
      {bookings.isError && <ErrorState error={bookings.error} onRetry={() => bookings.refetch()} />}
      {bookings.data?.length === 0 && <EmptyState title="No hay reservas con estos filtros" />}

      {bookings.data && bookings.data.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Horario</th>
                <th>Pista</th>
                <th>Jugador</th>
                <th className="num">Precio</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {bookings.data.map((b) => (
                <tr key={b.id} className="clickable" onClick={() => setSelected(b)}>
                  <td>
                    <span className="muted">{formatWeekday(b.date)}</span> {formatShortDate(b.date)}
                  </td>
                  <td>
                    {b.startTime} – {b.endTime}
                  </td>
                  <td>{b.court.name}</td>
                  <td>
                    <button type="button" className="link-btn" onClick={() => setSelected(b)}>
                      {b.player.fullName}
                    </button>
                  </td>
                  <td className="num">{formatMoney(b.price)}</td>
                  <td>
                    {b.status === 'CANCELLED' ? (
                      <span className="badge badge-danger">Cancelada</span>
                    ) : b.past ? (
                      <span className="badge badge-neutral">Jugada</span>
                    ) : (
                      <span className="badge badge-accent">Confirmada</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && <BookingDetailModal booking={selected} onClose={() => setSelected(null)} />}
    </div>
  )
}
