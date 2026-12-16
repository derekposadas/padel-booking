import { LayoutDashboard, LogOut, Menu, Moon, Sun, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { initials } from '../lib/format'
import { useTheme } from '../lib/theme'
import { Logo } from './Logo'

const CURRENT_YEAR = new Date().getFullYear()

export function Layout() {
  const { user, logout } = useAuth()
  const { theme, toggle } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [openMenuAt, setOpenMenuAt] = useState<string | null>(null)
  // El menú móvil se cierra solo al cambiar de página
  const menuOpen = openMenuAt === location.pathname

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <div className="app">
      <header className="navbar">
        <div className="navbar-inner">
          <Link to="/" className="navbar-brand" aria-label="Padel Booking, inicio">
            <Logo />
          </Link>

          <nav className={`navbar-links ${menuOpen ? 'open' : ''}`} aria-label="Principal">
            <NavLink to="/reservar">Reservar</NavLink>
            <NavLink to="/tienda">Tienda</NavLink>
            {user && <NavLink to="/mis-reservas">Mis reservas</NavLink>}
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className="nav-admin">
                <LayoutDashboard size={16} /> Panel del club
              </NavLink>
            )}
            {user && (
              <button type="button" className="navbar-logout-mobile" onClick={handleLogout}>
                <LogOut size={16} /> Cerrar sesión
              </button>
            )}
            {!user && (
              <div className="navbar-auth-mobile">
                <Link to="/login" className="btn btn-ghost">
                  Entrar
                </Link>
                <Link to="/registro" className="btn btn-primary">
                  Crear cuenta
                </Link>
              </div>
            )}
          </nav>

          <div className="navbar-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {user ? (
              <div className="user-chip">
                <span className="avatar" aria-hidden="true">
                  {initials(user.fullName)}
                </span>
                <span className="user-name">{user.fullName.split(' ')[0]}</span>
                <button type="button" className="icon-btn user-logout" onClick={handleLogout} aria-label="Cerrar sesión" title="Cerrar sesión">
                  <LogOut size={17} />
                </button>
              </div>
            ) : (
              <div className="navbar-auth">
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Entrar
                </Link>
                <Link to="/registro" className="btn btn-primary btn-sm">
                  Crear cuenta
                </Link>
              </div>
            )}

            <button
              type="button"
              className="icon-btn navbar-toggle"
              onClick={() => setOpenMenuAt(menuOpen ? null : location.pathname)}
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        <Outlet />
      </main>

      <footer className="footer">
        <span>© {CURRENT_YEAR} Padel Booking</span>
        <span className="muted">
          Proyecto de portfolio de{' '}
          <a href="https://derekposadas.github.io" target="_blank" rel="noreferrer">
            Derek Posadas
          </a>
        </span>
      </footer>
    </div>
  )
}
