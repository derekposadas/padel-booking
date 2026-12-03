import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Flame, Sun, Warehouse } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/api'
import type { Court, Slot } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { DateStrip } from '../components/DateStrip'
import { ErrorState, Spinner } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { formatLongDate, formatMoney } from '../lib/format'

type CourtFilter = 'all' | 'indoor' | 'outdoor'

export function BookPage() {
  const club = useQuery({ queryKey: ['club'], queryFn: api.club })

  if (club.isPending) return <Spinner label="Cargando el horario del club" />
  if (club.isError) return <ErrorState error={club.error} onRetry={() => club.refetch()} />

  return <BookingBoard today={club.data.today} maxDaysAhead={club.data.maxDaysAhead} />
}

function BookingBoard({ today, maxDaysAhead }: { today: string; maxDaysAhead: number }) {
  const [date, setDate] = useState(today)
  const [filter, setFilter] = useState<CourtFilter>('all')
  const [selected, setSelected] = useState<{ court: Court; slot: Slot } | null>(null)
  const availability = useQuery({ queryKey: ['availability', date], queryFn: () => api.availability(date) })

  const courts = (availability.data?.courts ?? []).filter(
    ({ court }) => filter === 'all' || (filter === 'indoor') === court.indoor,
  )
  const freeSlots = courts.reduce((sum, c) => sum + c.slots.filter((s) => s.available).length, 0)

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Reservar pista</span>
          <h1>{formatLongDate(date)}</h1>
          <p className="muted">
            {availability.data ? `${freeSlots} turnos libres` : 'Consultando disponibilidad…'}
          </p>
        </div>
        <div className="segmented" role="group" aria-label="Tipo de pista">
          {(
            [
              ['all', 'Todas'],
              ['indoor', 'Cubiertas'],
              ['outdoor', 'Exteriores'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={filter === value ? 'active' : ''}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <DateStrip today={today} days={maxDaysAhead} value={date} onChange={setDate} />

      <div className="legend">
        <span>
          <i className="dot dot-free" /> Libre
        </span>
        <span>
          <i className="dot dot-peak" /> Hora punta
        </span>
        <span>
          <i className="dot dot-busy" /> Ocupada
        </span>
      </div>

      {availability.isPending && <Spinner label="Consultando turnos" />}
      {availability.isError && <ErrorState error={availability.error} onRetry={() => availability.refetch()} />}

      <div className="availability">
        {courts.map(({ court, slots }) => (
          <section key={court.id} className="court-row" aria-label={court.name}>
            <header className="court-row-head">
              <h2>{court.name}</h2>
              <span className={`badge ${court.indoor ? 'badge-blue' : 'badge-neutral'}`}>
                {court.indoor ? <Warehouse size={13} /> : <Sun size={13} />}
                {court.indoor ? 'Cubierta' : 'Exterior'}
              </span>
            </header>
            <div className="slots">
              {slots.map((slot) => (
                <button
                  key={slot.start}
                  type="button"
                  className={`slot ${slot.available ? 'slot-free' : slot.booked ? 'slot-busy' : 'slot-past'} ${
                    slot.peak ? 'slot-peak' : ''
                  }`}
                  disabled={!slot.available}
                  onClick={() => setSelected({ court, slot })}
                  aria-label={`${court.name}, ${slot.start} a ${slot.end}, ${
                    slot.available ? formatMoney(slot.price) : slot.booked ? 'ocupada' : 'no disponible'
                  }`}
                >
                  <span className="slot-time">{slot.start}</span>
                  <span className="slot-meta">
                    {slot.available ? (
                      <>
                        {slot.peak && <Flame size={12} />}
                        {formatMoney(slot.price)}
                      </>
                    ) : slot.booked ? (
                      'Ocupada'
                    ) : (
                      '—'
                    )}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      {selected && (
        <ConfirmBookingModal date={date} court={selected.court} slot={selected.slot} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}

function ConfirmBookingModal({ date, court, slot, onClose }: { date: string; court: Court; slot: Slot; onClose: () => void }) {
  const { user } = useAuth()
  const location = useLocation()
  const toast = useToast()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => api.createBooking(court.id, date, slot.start),
    onSuccess: () => {
      toast(`¡Reservada! ${court.name}, ${formatLongDate(date).toLowerCase()} a las ${slot.start}`)
      queryClient.invalidateQueries({ queryKey: ['availability'] })
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] })
      onClose()
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ['availability', date] }),
  })

  return (
    <Modal
      title="Confirmar reserva"
      onClose={onClose}
      footer={
        user ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
              {mutation.isPending ? 'Reservando…' : `Reservar por ${formatMoney(slot.price)}`}
            </button>
          </>
        ) : (
          <>
            <Link to="/registro" state={{ from: location.pathname }} className="btn btn-ghost">
              Crear cuenta
            </Link>
            <Link to="/login" state={{ from: location.pathname }} className="btn btn-primary">
              Entrar para reservar
            </Link>
          </>
        )
      }
    >
      <dl className="summary">
        <div>
          <dt>Pista</dt>
          <dd>
            {court.name} · {court.indoor ? 'Cubierta' : 'Exterior'}
          </dd>
        </div>
        <div>
          <dt>Día</dt>
          <dd>{formatLongDate(date)}</dd>
        </div>
        <div>
          <dt>Horario</dt>
          <dd>
            {slot.start} – {slot.end}
          </dd>
        </div>
        <div>
          <dt>Precio</dt>
          <dd className="summary-price">
            {formatMoney(slot.price)}
            {slot.peak && <span className="badge badge-accent">Hora punta</span>}
          </dd>
        </div>
      </dl>
      {!user && <p className="muted">Necesitas una cuenta para reservar. Solo te llevará un minuto.</p>}
      {mutation.isError && (
        <p className="form-error" role="alert">
          {mutation.error.message}
        </p>
      )}
    </Modal>
  )
}
