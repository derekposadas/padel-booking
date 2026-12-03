import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { api } from '../../api/api'
import { EmptyState, ErrorState, Spinner } from '../../components/Feedback'
import { formatNumber, initials } from '../../lib/format'

export function UsersPage() {
  const users = useQuery({ queryKey: ['admin', 'users'], queryFn: api.admin.users })
  const [search, setSearch] = useState('')

  const term = search.trim().toLowerCase()
  const filtered = (users.data ?? []).filter(
    (u) => !term || u.fullName.toLowerCase().includes(term) || u.email.toLowerCase().includes(term),
  )
  const players = users.data?.filter((u) => u.role === 'PLAYER').length ?? 0

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Comunidad</span>
          <h1>Jugadores</h1>
          <p className="muted">{users.data ? `${formatNumber(players)} jugadores registrados` : '…'}</p>
        </div>
        <label className="search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            placeholder="Buscar por nombre o email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar jugadores"
          />
        </label>
      </header>

      {users.isPending && <Spinner />}
      {users.isError && <ErrorState error={users.error} onRetry={() => users.refetch()} />}
      {users.data && filtered.length === 0 && <EmptyState title="Ningún jugador coincide con la búsqueda" />}

      {filtered.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Jugador</th>
                <th>Teléfono</th>
                <th>Alta</th>
                <th className="num">Reservas</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <span className="person">
                      <span className="avatar" aria-hidden="true">
                        {initials(u.fullName)}
                      </span>
                      <span>
                        <strong>{u.fullName}</strong>
                        {u.role === 'ADMIN' && <span className="badge badge-blue">Admin</span>}
                        <small className="muted">{u.email}</small>
                      </span>
                    </span>
                  </td>
                  <td>{u.phone ?? <span className="muted">—</span>}</td>
                  <td>{new Date(u.createdAt).toLocaleDateString('es-ES')}</td>
                  <td className="num">{formatNumber(u.confirmedBookings)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
