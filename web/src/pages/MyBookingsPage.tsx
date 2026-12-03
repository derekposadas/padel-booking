import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarPlus, Clock, MapPin } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/api'
import type { Booking } from '../api/types'
import { EmptyState, ErrorState, Spinner } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { formatLongDate, formatMoney, formatShortDate, formatWeekday } from '../lib/format'

type Scope = 'upcoming' | 'past'

export function MyBookingsPage() {
  const [scope, setScope] = useState<Scope>('upcoming')
  const [toCancel, setToCancel] = useState<Booking | null>(null)
  const bookings = useQuery({ queryKey: ['my-bookings', scope], queryFn: () => api.myBookings(scope) })

  return (
    <div className="page page-narrow">
      <header className="page-header">
        <div>
          <span className="eyebrow">Tu actividad</span>
          <h1>Mis reservas</h1>
        </div>
        <Link to="/reservar" className="btn btn-primary">
          <CalendarPlus size={17} /> Nueva reserva
        </Link>
      </header>

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={scope === 'upcoming'} onClick={() => setScope('upcoming')}>
          Próximas
        </button>
        <button type="button" role="tab" aria-selected={scope === 'past'} onClick={() => setScope('past')}>
          Historial
        </button>
      </div>

      {bookings.isPending && <Spinner label="Cargando tus reservas" />}
      {bookings.isError && <ErrorState error={bookings.error} onRetry={() => bookings.refetch()} />}
      {bookings.data?.length === 0 && (
        <EmptyState title={scope === 'upcoming' ? 'No tienes partidos pendientes' : 'Todavía no has jugado ningún partido'}>
          {scope === 'upcoming' && <Link to="/reservar">Reserva tu próxima pista</Link>}
        </EmptyState>
      )}

      <ul className="booking-list">
        {bookings.data?.map((booking) => (
          <li key={booking.id} className={`booking-card ${booking.status === 'CANCELLED' ? 'is-cancelled' : ''}`}>
            <div className="booking-date" aria-hidden="true">
              <span>{formatWeekday(booking.date)}</span>
              <strong>{formatShortDate(booking.date).split(' ')[0]}</strong>
              <span>{formatShortDate(booking.date).split(' ')[1]}</span>
            </div>
            <div className="booking-info">
              <h3>
                {booking.court.name}
                {booking.status === 'CANCELLED' && <span className="badge badge-danger">Cancelada</span>}
              </h3>
              <p className="muted booking-meta">
                <span>
                  <Clock size={14} /> {booking.startTime} – {booking.endTime}
                </span>
                <span>
                  <MapPin size={14} /> {booking.court.indoor ? 'Cubierta' : 'Exterior'}
                </span>
              </p>
            </div>
            <div className="booking-side">
              <strong>{formatMoney(booking.price)}</strong>
              {booking.cancellable && (
                <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => setToCancel(booking)}>
                  Cancelar
                </button>
              )}
              {scope === 'upcoming' && booking.status === 'CONFIRMED' && !booking.cancellable && (
                <small className="muted">Contacta con el club para cancelar</small>
              )}
            </div>
          </li>
        ))}
      </ul>

      {toCancel && <CancelModal booking={toCancel} onClose={() => setToCancel(null)} />}
    </div>
  )
}

function CancelModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => api.cancelBooking(booking.id),
    onSuccess: () => {
      toast('Reserva cancelada')
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
      queryClient.invalidateQueries({ queryKey: ['availability'] })
      onClose()
    },
  })

  return (
    <Modal
      title="¿Cancelar la reserva?"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Mantener
          </button>
          <button type="button" className="btn btn-danger" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? 'Cancelando…' : 'Sí, cancelar'}
          </button>
        </>
      }
    >
      <p>
        Vas a cancelar la <strong>{booking.court.name}</strong> el {formatLongDate(booking.date).toLowerCase()} a las{' '}
        {booking.startTime}. La pista quedará libre para otros jugadores.
      </p>
      {mutation.isError && (
        <p className="form-error" role="alert">
          {mutation.error.message}
        </p>
      )}
    </Modal>
  )
}
