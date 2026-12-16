import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BrickWall,
  Coffee,
  ConciergeBell,
  Eye,
  Flame,
  MapPin,
  Maximize,
  Minimize,
  Move3d,
  Shirt,
  ShoppingBag,
  Sun,
  Warehouse,
} from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/api'
import type { Court, Slot } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Club3D, type SceneCourt } from '../club3d/Club3D'
import { ZONES, type ZoneId } from '../club3d/layout'
import { DateStrip } from '../components/DateStrip'
import { ErrorState, Spinner } from '../components/Feedback'
import { Modal } from '../components/Modal'
import { useToast } from '../components/Toast'
import { formatLongDate, formatMoney } from '../lib/format'
import { ShopView } from '../shop/ShopView'

// Las reservas se hacen desde la maqueta 3D del club: se elige una pista (en la maqueta o en la
// lista accesible de al lado), aparecen sus horas y se reserva la que esté libre. También se
// pueden visitar las zonas del club; la tienda abre una ventana para comprar.

export function BookPage() {
  const club = useQuery({ queryKey: ['club'], queryFn: api.club })

  if (club.isPending) return <Spinner label="Cargando el horario del club" />
  if (club.isError) return <ErrorState error={club.error} onRetry={() => club.refetch()} />

  return <BookingBoard today={club.data.today} maxDaysAhead={club.data.maxDaysAhead} />
}

function BookingBoard({ today, maxDaysAhead }: { today: string; maxDaysAhead: number }) {
  const [date, setDate] = useState(today)
  const [courtId, setCourtId] = useState<number | null>(null)
  const [zone, setZone] = useState<ZoneId | null>(null)
  const [shopOpen, setShopOpen] = useState(false)
  // Vista ampliada: la maqueta y el panel ocupan toda la ventana bajo la cabecera
  const [expanded, setExpanded] = useState(false)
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

  useEffect(() => {
    if (!expanded) return
    const onKey = (event: KeyboardEvent) => {
      // Escape cierra antes cualquier ventana abierta (la tienda, confirmar reserva)
      if (event.key === 'Escape' && !document.querySelector('[role="dialog"]')) setExpanded(false)
    }
    document.addEventListener('keydown', onKey)
    document.body.classList.add('club-expanded')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.classList.remove('club-expanded')
    }
  }, [expanded])

  const showOverview = () => {
    setCourtId(null)
    setZone(null)
    setOverviewKey((k) => k + 1)
  }
  const selectCourt = (id: number) => {
    setZone(null)
    setCourtId(id)
  }
  const selectZone = (id: ZoneId) => {
    setCourtId(null)
    setZone(id)
    if (id === 'shop') setShopOpen(true)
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

      <div className={`club-layout ${expanded ? 'is-expanded' : ''}`}>
        <div className="club-stage">
          {availability.isPending ? (
            <Spinner label="Abriendo el club" />
          ) : (
            <Club3D
              courts={sceneCourts}
              selectedId={courtId}
              onSelect={selectCourt}
              overviewKey={overviewKey}
              showWalls={showWalls}
              selectedZone={zone}
              onSelectZone={selectZone}
            />
          )}
          <div className="club-toolbar">
            {(courtId !== null || zone !== null) && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={showOverview}>
                <Eye size={14} /> Ver todo el club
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
            <button
              type="button"
              className="btn btn-ghost btn-sm club-expand"
              aria-pressed={expanded}
              onClick={() => setExpanded(!expanded)}
              title={expanded ? 'Volver a la vista normal (Esc)' : 'Ver la maqueta en toda la ventana'}
            >
              {expanded ? <Minimize size={14} /> : <Maximize size={14} />} {expanded ? 'Reducir' : 'Ampliar'}
            </button>
          </div>
          <p className="club-hint">
            <Move3d size={14} /> Arrastra para girar · rueda o pellizca para acercar
          </p>
        </div>

        <aside className="club-panel">
          {/* En la vista ampliada no se ve la cabecera de la página: el día se elige aquí */}
          {expanded && <DateStrip today={today} days={maxDaysAhead} value={date} onChange={setDate} />}
          <div className="court-picker" role="group" aria-label="Pistas del club">
            {sceneCourts.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`court-chip ${c.id === courtId ? 'active' : ''} ${c.freeSlots === 0 ? 'is-full' : ''}`}
                aria-pressed={c.id === courtId}
                onClick={() => selectCourt(c.id)}
              >
                <span className="court-chip-name">{c.name}</span>
                <span className="court-chip-meta">{c.freeSlots === 0 ? 'Completa' : `${c.freeSlots} libres`}</span>
              </button>
            ))}
          </div>

          <div className="zone-picker" role="group" aria-label="Zonas del club">
            {ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                className={`zone-chip ${z.id === zone ? 'active' : ''}`}
                aria-pressed={z.id === zone}
                onClick={() => selectZone(z.id)}
              >
                {ZONE_ICONS[z.id]} {z.name}
              </button>
            ))}
          </div>

          {zone ? (
            <ZoneInfo zone={zone} onOpenShop={() => setShopOpen(true)} />
          ) : current ? (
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
                <p className="muted">
                  Tócala en el club o en la lista para ver sus horas libres y reservar. También puedes visitar la
                  cafetería, los vestuarios, la recepción o la tienda.
                </p>
              </div>
            )
          )}
        </aside>
      </div>

      {shopOpen && (
        <Modal title="Tienda del club" onClose={() => setShopOpen(false)} wide>
          <ShopView />
        </Modal>
      )}

      {selected && (
        <ConfirmBookingModal date={date} court={selected.court} slot={selected.slot} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}

const ZONE_ICONS: Record<ZoneId, ReactNode> = {
  reception: <ConciergeBell size={15} />,
  changing: <Shirt size={15} />,
  cafe: <Coffee size={15} />,
  shop: <ShoppingBag size={15} />,
}

const ZONE_INFO: Record<ZoneId, { title: string; text: string; details: string[] }> = {
  reception: {
    title: 'Recepción',
    text: 'Nada más entrar, a la izquierda. Aquí te atendemos para cualquier cosa del club.',
    details: ['Pago de reservas y de pedidos de la tienda', 'Alquiler de palas y pelotas', 'Objetos perdidos'],
  },
  changing: {
    title: 'Vestuarios',
    text: 'Vestuario de hombres y de mujeres, con duchas, bancos y taquillas.',
    details: ['Duchas con agua caliente', 'Taquillas gratuitas (trae tu candado)', 'Abiertos todo el horario del club'],
  },
  cafe: {
    title: 'Cafetería',
    text: 'Con cristalera hacia las pistas, para ver los partidos mientras tomas algo.',
    details: ['Desayunos, bocadillos y bebidas', 'Abierta de 08:00 a 23:00', 'Mesas con vistas a las pistas'],
  },
  shop: {
    title: 'Tienda',
    text: 'Palas, pelotas, paleteros y accesorios. Gira cada producto en 3D antes de comprarlo.',
    details: ['Compra con tu cuenta y recoge en recepción', 'Palas de control, polivalentes y de potencia'],
  },
}

/** Ficha de una zona del club, con su vista en la maqueta. */
function ZoneInfo({ zone, onOpenShop }: { zone: ZoneId; onOpenShop: () => void }) {
  const info = ZONE_INFO[zone]
  return (
    <section className="court-detail zone-detail" aria-label={info.title}>
      <header className="court-row-head">
        <h2>
          {ZONE_ICONS[zone]} {info.title}
        </h2>
      </header>
      <p className="muted court-description">{info.text}</p>
      <ul className="zone-details">
        {info.details.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      {zone === 'shop' && (
        <button type="button" className="btn btn-primary" onClick={onOpenShop}>
          <ShoppingBag size={16} /> Entrar en la tienda
        </button>
      )}
    </section>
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
