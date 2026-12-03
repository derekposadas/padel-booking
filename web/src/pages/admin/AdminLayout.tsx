import { CalendarDays, LayoutGrid, ListChecks, Users, Warehouse } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

const links = [
  { to: '/admin', label: 'Resumen', icon: LayoutGrid, end: true },
  { to: '/admin/agenda', label: 'Agenda', icon: CalendarDays },
  { to: '/admin/reservas', label: 'Reservas', icon: ListChecks },
  { to: '/admin/pistas', label: 'Pistas', icon: Warehouse },
  { to: '/admin/usuarios', label: 'Jugadores', icon: Users },
]

export function AdminLayout() {
  return (
    <div className="admin">
      <aside className="admin-nav" aria-label="Panel del club">
        <span className="admin-nav-title">Panel del club</span>
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </aside>
      <div className="admin-content">
        <Outlet />
      </div>
    </div>
  )
}
