import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BrickWall, Flame, MapPin, Maximize2, Move3d, Sun, Warehouse } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/api'
import type { Court, Slot } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Club3D, type SceneCourt } from '../club3d/Club3D'
import { DateStrip } from '../components/DateStrip'
import { ErrorState, Spinner } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { formatLongDate, formatMoney } from '../lib/format'

// Las reservas se hacen desde la maqueta 3D del club: se elige una pista (en la maqueta o en la
// lista accesible de al lado), aparecen sus horas y se reserva la que esté libre.

export function BookPage() {
  const club = useQuery({ queryKey: ['club'], queryFn: api.club })

  if (club.isPending) return <Spinner label="Cargando el horario del club" />
  if (club.isError) return <ErrorState error={club.error} onRetry={() => club.refetch()} />

  return <BookingBoard today={club.data.today} maxDaysAhead={club.data.maxDaysAhead} />
}

function BookingBoard({ today, maxDaysAhead }: { today: string; maxDaysAhead: number }) {
  const [date, setDate] = useState(today)
  const [courtId, setCourtId] = useState<number | null>(null)
  const [overviewKey, setOverviewKey] = useState(0)
  const [showWalls, setShowWalls] = useState(readWallsPreference)
  const [selected, setSelected] = useState<{ court: Court; slot: Slot } | null>(null)
  const availability = useQuery({ queryKey: ['availability', date], queryFn: () => api.availability(date) })

  const courts = useMemo(() => availability.data?.courts ?? [], [availability.data])
  const sceneCourts = useMemo<SceneCourt[]>(
    () =>
      courts.map(({ court, slots }) => ({
        id: court.id,
        name: court.name,
        indoor: court.indoor,
        freeSlots: slots.filter((s) => s.available).length,
      })),
    [courts],
  )
  const freeSlots = sceneCourts.reduce((sum, c) => sum + c.freeSlots, 0)
  const current = courts.find((c) => c.court.id === courtId) ?? null

  const showOverview = () => {
    setCourtId(null)
    setOverviewKey((k) => k + 1)
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Reservar pista</span>
          <h1>{formatLongDate(date)}</h1>
          <p className="muted">{availability.data ? `${freeSlots} turnos libres` : 'Consultando disponibilidad…'}</p>
        </div>
      </header>

      <DateStrip today={today} days={maxDaysAhead} value={date} onChange={setDate} />

      {availability.isError && <ErrorState error={availability.error} onRetry={() => availability.refetch()} />}

      <div className="club-layout">
        <div className="club-stage">
          {availability.isPending ? (
            <Spinner label="Abriendo el club" />
          ) : (
            <Club3D
              courts={sceneCourts}
              selectedId={courtId}
              onSelect={setCourtId}
              overviewKey={overviewKey}
              showWalls={showWalls}
            />
          )}
          <div className="club-toolbar">
            {courtId !== null && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={showOverview}>
                <Maximize2 size={14} /> Ver todo el club
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              aria-pressed={showWalls}
              onClick={() => {
                setShowWalls(!showWalls)
                saveWallsPreference(!showWalls)
              }}
            >
              <BrickWall size={14} /> {showWalls ? 'Ocultar paredes' : 'Mostrar paredes'}
            </button>
          </div>
          <p className="club-hint">
            <Move3d size={14} /> Arrastra para girar · rueda o pellizca para acercar
          </p>
        </div>

        <aside className="club-panel">
          <div className="court-picker" role="group" aria-label="Pistas del club">
            {sceneCourts.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`court-chip ${c.id === courtId ? 'active' : ''} ${c.freeSlots === 0 ? 'is-full' : ''}`}
                aria-pressed={c.id === courtId}
                onClick={() => setCourtId(c.id)}
              >
                <span className="court-chip-name">
                  {c.indoor ? <Warehouse size={14} /> : <Sun size={14} />}
                  {c.name}
                </span>
                <span className="court-chip-meta">{c.freeSlots === 0 ? 'Completa' : `${c.freeSlots} libres`}</span>
              </button>
            ))}
          </div>

          {current ? (
            <CourtSlots
              court={current.court}
              slots={current.slots}
              onPick={(slot) => setSelected({ court: current.court, slot })}
            />
          ) : (
            availability.data && (
              <div className="club-empty">
                <MapPin size={22} />
                <p className="state-title">Elige una pista</p>
                <p className="muted">Tócala en el club o en la lista para ver sus horas libres y reservar.</p>
              </div>
            )
          )}
        </aside>
      </div>

      {selected && (
        <ConfirmBookingModal date={date} court={selected.court} slot={selected.slot} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}

// Preferencia de cada jugador: ver la nave con o sin paredes. Si el navegador bloquea el
// almacenamiento, simplemente se muestran las paredes.
const WALLS_KEY = 'padel.club.walls'

function readWallsPreference(): boolean {
  try {
    return localStorage.getItem(WALLS_KEY) !== 'hidden'
  } catch {
    return true
  }
}

function saveWallsPreference(show: boolean) {
  try {
    localStorage.setItem(WALLS_KEY, show ? 'shown' : 'hidden')
  } catch {
    // Sin almacenamiento la preferencia dura solo esta visita
  }
}

/** Horas de la pista elegida: solo se pueden pulsar las libres. */
function CourtSlots({ court, slots, onPick }: { court: Court; slots: Slot[]; onPick: (slot: Slot) => void }) {
  return (
    <section className="court-detail" aria-label={court.name}>
      <header className="court-row-head">
        <h2>{court.name}</h2>
        <span className={`badge ${court.indoor ? 'badge-blue' : 'badge-neutral'}`}>
          {court.indoor ? <Warehouse size={13} /> : <Sun size={13} />}
          {court.indoor ? 'Cubierta' : 'Exterior'}
        </span>
      </header>
      {court.description && <p className="muted court-description">{court.description}</p>}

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

      {slots.length === 0 ? (
        <p className="muted">Esta pista no tiene turnos este día.</p>
      ) : (
        <div className="slots">
          {slots.map((slot) => (
            <button
              key={slot.start}
              type="button"
              className={`slot ${slot.available ? 'slot-free' : slot.booked ? 'slot-busy' : 'slot-past'} ${
                slot.peak ? 'slot-peak' : ''
              }`}
              disabled={!slot.available}
              onClick={() => onPick(slot)}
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
      )}
    </section>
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
