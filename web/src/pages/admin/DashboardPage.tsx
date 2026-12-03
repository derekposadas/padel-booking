import { useQuery } from '@tanstack/react-query'
import { Ban, CalendarCheck, Euro, Gauge, Receipt } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { api } from '../../api/api'
import { EmptyState, ErrorState, Spinner } from '../../components/Feedback'
import { addDays, formatMoney, formatNumber, formatPercent, formatShortDate } from '../../lib/format'

const RANGES = [
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
  { days: 90, label: '90 días' },
]

export function DashboardPage() {
  const club = useQuery({ queryKey: ['club'], queryFn: api.club })
  const [days, setDays] = useState(30)
  const today = club.data?.today
  const from = today ? addDays(today, -(days - 1)) : undefined

  const stats = useQuery({
    queryKey: ['admin', 'stats', from, today],
    queryFn: () => api.admin.stats(from!, today!),
    enabled: !!today,
  })
  const todayBookings = useQuery({
    queryKey: ['admin', 'bookings', 'today', today],
    queryFn: () => api.admin.bookings({ from: today, to: today, status: 'CONFIRMED' }),
    enabled: !!today,
  })

  if (club.isError) return <ErrorState error={club.error} />
  if (!stats.data) return stats.isError ? <ErrorState error={stats.error} /> : <Spinner label="Calculando estadísticas" />

  const s = stats.data
  const upcomingToday = todayBookings.data?.filter((b) => !b.past) ?? []

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Resumen</span>
          <h1>Así va el club</h1>
          <p className="muted">
            Del {formatShortDate(s.from)} al {formatShortDate(s.to)}
          </p>
        </div>
        <div className="segmented" role="group" aria-label="Periodo">
          {RANGES.map((range) => (
            <button
              key={range.days}
              type="button"
              className={days === range.days ? 'active' : ''}
              aria-pressed={days === range.days}
              onClick={() => setDays(range.days)}
            >
              {range.label}
            </button>
          ))}
        </div>
      </header>

      <div className="kpis">
        <Kpi icon={<Euro />} label="Ingresos" value={formatMoney(s.revenue)} highlight />
        <Kpi icon={<CalendarCheck />} label="Reservas" value={formatNumber(s.confirmedBookings)} />
        <Kpi icon={<Gauge />} label="Ocupación" value={formatPercent(s.occupancyRate)} />
        <Kpi icon={<Receipt />} label="Ticket medio" value={formatMoney(s.averageTicket)} />
        <Kpi icon={<Ban />} label="Cancelaciones" value={formatNumber(s.cancelledBookings)} />
      </div>

      <div className="dashboard-grid">
        <section className="card card-wide">
          <h2 className="card-title">Ingresos por día</h2>
          <div className="chart">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={s.byDay} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={formatShortDate} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tickFormatter={(v: number) => `${v} €`} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} width={56} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  labelFormatter={(label) => formatShortDate(String(label))}
                  formatter={(value) => [formatMoney(Number(value)), 'Ingresos']}
                />
                <Area type="monotone" dataKey="revenue" stroke="var(--accent)" strokeWidth={2} fill="url(#revenueFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Ocupación por pista</h2>
          <ul className="bars">
            {s.byCourt.map((court) => (
              <li key={court.courtId}>
                <div className="bars-label">
                  <span>{court.courtName}</span>
                  <strong>{formatPercent(court.occupancyRate)}</strong>
                </div>
                <div className="bars-track">
                  <div className="bars-fill" style={{ width: `${Math.min(100, court.occupancyRate * 100)}%` }} />
                </div>
                <small className="muted">
                  {formatNumber(court.bookings)} reservas · {formatMoney(court.revenue)}
                </small>
              </li>
            ))}
          </ul>
        </section>

        <section className="card">
          <h2 className="card-title">Reservas por franja</h2>
          <div className="chart">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={s.byHour} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="start" tick={{ fill: 'var(--muted)', fontSize: 11 }} tickLine={false} axisLine={false} interval={1} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'var(--surface-2)' }} formatter={(value) => [value, 'Reservas']} />
                <Bar dataKey="bookings" fill="var(--blue)" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <div className="card-title-row">
            <h2 className="card-title">Próximos partidos de hoy</h2>
            <Link to="/admin/agenda" className="link-arrow">
              Agenda
            </Link>
          </div>
          {todayBookings.isPending ? (
            <Spinner />
          ) : upcomingToday.length === 0 ? (
            <EmptyState title="No quedan partidos hoy" />
          ) : (
            <ul className="mini-list">
              {upcomingToday.slice(0, 6).map((b) => (
                <li key={b.id}>
                  <span className="mini-time">{b.startTime}</span>
                  <span className="mini-main">
                    <strong>{b.player.fullName}</strong>
                    <small className="muted">{b.court.name}</small>
                  </span>
                  <span>{formatMoney(b.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

const tooltipStyle = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  color: 'var(--text)',
  fontSize: 13,
}

function Kpi({ icon, label, value, highlight }: { icon: ReactNode; label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`kpi ${highlight ? 'kpi-highlight' : ''}`}>
      <span className="kpi-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
    </div>
  )
}
