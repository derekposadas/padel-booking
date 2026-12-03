import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="state not-found">
      <span className="not-found-code">404</span>
      <h1>Bola fuera</h1>
      <p className="muted">Esta página no existe o se ha movido.</p>
      <Link to="/" className="btn btn-primary">
        Volver al inicio
      </Link>
    </div>
  )
}
