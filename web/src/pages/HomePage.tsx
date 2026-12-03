import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CalendarCheck, Clock, MousePointerClick, Sun, Warehouse } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api } from '../api/api'
import { useAuth } from '../auth/AuthContext'
import { formatMoney } from '../lib/format'

export function HomePage() {
  const { user } = useAuth()
  const club = useQuery({ queryKey: ['club'], queryFn: api.club })
  const courts = useQuery({ queryKey: ['courts'], queryFn: api.courts })

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-court" aria-hidden="true">
          <span className="court-line court-line-h" />
          <span className="court-line court-line-v" />
          <span className="court-line court-line-service" />
        </div>
        <div className="hero-content">
          <span className="eyebrow">
            <span className="pulse" /> Reservas abiertas · {club.data ? `${club.data.openingTime} – ${club.data.closingTime}` : '08:00 – 23:00'}
          </span>
          <h1>
            Tu pista de pádel,
            <br />
            <span className="text-accent">en dos toques.</span>
          </h1>
          <p className="hero-lead">
            Consulta los turnos libres de todas las pistas en tiempo real, reserva al instante y gestiona tus
            partidos desde la web o el móvil.
          </p>
          <div className="hero-actions">
            <Link to="/reservar" className="btn btn-primary btn-lg">
              Reservar pista <ArrowRight size={18} />
            </Link>
            {!user && (
              <Link to="/registro" className="btn btn-ghost btn-lg">
                Crear cuenta gratis
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="features">
        <article className="feature">
          <Clock className="feature-icon" />
          <h3>Turnos de {club.data?.slotMinutes ?? 90} minutos</h3>
          <p className="muted">El tiempo perfecto para un partido completo, con calentamiento incluido.</p>
        </article>
        <article className="feature">
          <CalendarCheck className="feature-icon" />
          <h3>Hasta {club.data?.maxDaysAhead ?? 14} días de antelación</h3>
          <p className="muted">Organiza tus partidos de la semana que viene sin llamar al club.</p>
        </article>
        <article className="feature">
          <MousePointerClick className="feature-icon" />
          <h3>Cancela sin llamar</h3>
          <p className="muted">
            Cancela desde la app hasta {club.data?.cancelMinHours ?? 2} horas antes del partido.
          </p>
        </article>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <span className="eyebrow">Instalaciones</span>
            <h2>Nuestras pistas</h2>
          </div>
          <Link to="/reservar" className="link-arrow">
            Ver disponibilidad <ArrowRight size={16} />
          </Link>
        </div>
        <div className="court-cards">
          {courts.data?.map((court) => (
            <article key={court.id} className="court-card">
              <div className="court-card-visual" aria-hidden="true">
                <span className="court-net" />
              </div>
              <div className="court-card-body">
                <div className="court-card-title">
                  <h3>{court.name}</h3>
                  <span className={`badge ${court.indoor ? 'badge-blue' : 'badge-neutral'}`}>
                    {court.indoor ? <Warehouse size={13} /> : <Sun size={13} />}
                    {court.indoor ? 'Cubierta' : 'Exterior'}
                  </span>
                </div>
                {court.description && <p className="muted">{court.description}</p>}
                <p className="court-card-price">
                  Desde <strong>{formatMoney(court.price)}</strong> el turno
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
