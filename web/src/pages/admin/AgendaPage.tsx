import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { api } from '../../api/api'
import type { Booking } from '../../api/types'
import { ErrorState, Spinner } from '../../components/Feedback'
import { Modal } from '../../components/Modal'
import { useToast } from '../../components/Toast'
import { addDays, formatLongDate, formatMoney, formatRelativeDate } from '../../lib/format'

export function AgendaPage() {
  const club = useQuery({ queryKey: ['club'], queryFn: api.club })
  if (club.isPending) return <Spinner />
  if (club.isError) return <ErrorState error={club.error} />
  return <Agenda today={club.data.today} />
}

function Agenda({ today }: { today: string }) {
  const [date, setDate] = useState(today)
  const [selected, setSelected] = useState<Booking | null>(null)
  const availability = useQuery({ queryKey: ['availability', date], queryFn: () => api.availability(date) })
  const bookings = useQuery({
    queryKey: ['admin', 'bookings', 'day', date],
    queryFn: () => api.admin.bookings({ from: date, to: date, status: 'CONFIRMED' }),
  })

  // Índice "pista-hora" → reserva, para pintar cada celda en O(1)
  const byCell = useMemo(() => {
    const map = new Map<string, Booking>()
    for (const booking of bookings.data ?? []) map.set(`${booking.court.id}-${booking.startTime}`, booking)
    return map
  }, [bookings.data])

  const courts = availability.data?.courts ?? []
  const slotStarts = courts[0]?.slots ?? []
  const revenue = (bookings.data ?? []).reduce((sum, b) => sum + b.price, 0)

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Agenda</span>
          <h1>{formatRelativeDate(date, today)}</h1>
          <p className="muted">
            {date !== today && date !== addDays(today, 1) ? '' : `${formatLongDate(date)} · `}
            {bookings.data ? `${bookings.data.length} reservas · ${formatMoney(revenue)}` : '…'}
          </p>
        </div>
        <div className="day-nav">
          <button type="button" className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Día anterior">
            <ChevronLeft size={18} />
          </button>
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Fecha" />
          <button type="button" className="icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Día siguiente">
            <ChevronRight size={18} />
          </button>
          {date !== today && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDate(today)}>
              Hoy
            </button>
          )}
        </div>
      </header>

      {(availability.isPending || bookings.isPending) && <Spinner label="Cargando la agenda" />}
      {availability.isError && <ErrorState error={availability.error} />}

      {availability.data && bookings.data && (
        <div className="agenda-scroll">
          <table className="agenda" style={{ ['--cols' as string]: courts.length }}>
            <thead>
              <tr>
                <th scope="col" className="agenda-time-col">
                  Turno
                </th>
                {courts.map(({ court }) => (
                  <th key={court.id} scope="col">
                    {court.name}
                    <small>{court.indoor ? 'Cubierta' : 'Exterior'}</small>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {slotStarts.map((slot, row) => (
                <tr key={slot.start}>
                  <th scope="row" className="agenda-time-col">
                    {slot.start}
                    <small>{slot.end}</small>
                  </th>
                  {courts.map(({ court, slots }) => {
                    const booking = byCell.get(`${court.id}-${slot.start}`)
                    const cellSlot = slots[row]
                    return (
                      <td key={court.id}>
                        {booking ? (
                          <button type="button" className={`agenda-cell is-booked ${booking.past ? 'is-past' : ''}`} onClick={() => setSelected(booking)}>
                            <strong>{booking.player.fullName}</strong>
                            <small>{formatMoney(booking.price)}</small>
                          </button>
                        ) : (
                          <span className={`agenda-cell ${cellSlot?.available ? 'is-free' : 'is-empty'}`}>
                            {cellSlot?.available ? 'Libre' : ''}
                          </span>
                        )}
                      </td>
                    )
                  })}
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

export function BookingDetailModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const cancel = useMutation({
    mutationFn: () => api.cancelBooking(booking.id),
    onSuccess: () => {
      toast('Reserva cancelada')
      queryClient.invalidateQueries({ queryKey: ['admin'] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
      onClose()
    },
  })
  const canCancel = booking.status === 'CONFIRMED' && !booking.past

  return (
    <Modal
      title={`Reserva #${booking.id}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cerrar
          </button>
          {canCancel && (
            <button type="button" className="btn btn-danger" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
              {cancel.isPending ? 'Cancelando…' : 'Cancelar reserva'}
            </button>
          )}
        </>
      }
    >
      <dl className="summary">
        <div>
          <dt>Jugador</dt>
          <dd>{booking.player.fullName}</dd>
        </div>
        <div>
          <dt>Contacto</dt>
          <dd>
            <a href={`mailto:${booking.player.email}`}>{booking.player.email}</a>
            {booking.player.phone && (
              <>
                {' · '}
                <a href={`tel:${booking.player.phone}`}>{booking.player.phone}</a>
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Pista</dt>
          <dd>{booking.court.name}</dd>
        </div>
        <div>
          <dt>Cuándo</dt>
          <dd>
            {formatLongDate(booking.date)}, {booking.startTime} – {booking.endTime}
          </dd>
        </div>
        <div>
          <dt>Precio</dt>
          <dd>{formatMoney(booking.price)}</dd>
        </div>
        <div>
          <dt>Estado</dt>
          <dd>
            {booking.status === 'CANCELLED' ? (
              <span className="badge badge-danger">Cancelada</span>
            ) : booking.past ? (
              <span className="badge badge-neutral">Jugada</span>
            ) : (
              <span className="badge badge-accent">Confirmada</span>
            )}
          </dd>
        </div>
      </dl>
      {cancel.isError && (
        <p className="form-error" role="alert">
          {cancel.error.message}
        </p>
      )}
    </Modal>
  )
}
