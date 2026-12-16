import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ClubInfo, DayAvailability } from '../api/types'
import { AuthProvider } from '../auth/AuthContext'
import { ToastProvider } from '../components/Toast'
import { BookPage } from './BookPage'

// La maqueta 3D necesita WebGL (que jsdom no tiene): se sustituye por una versión mínima
// que expone las pistas como botones, igual que las etiquetas flotantes de la escena real.
vi.mock('../club3d/Club3D', () => ({
  Club3D: ({
    courts,
    onSelect,
    onSelectZone,
    showWalls,
  }: {
    courts: { id: number; name: string }[]
    onSelect: (id: number) => void
    onSelectZone: (zone: string) => void
    showWalls: boolean
  }) => (
    <div data-testid="club-3d" data-walls={String(showWalls)}>
      {courts.map((c) => (
        <button key={c.id} type="button" onClick={() => onSelect(c.id)}>
          3D {c.name}
        </button>
      ))}
      <button type="button" onClick={() => onSelectZone('cafe')}>
        3D cafetería
      </button>
      <button type="button" onClick={() => onSelectZone('shop')}>
        3D tienda
      </button>
    </div>
  ),
}))

const club: ClubInfo = {
  name: 'Club',
  timeZone: 'Europe/Madrid',
  today: '2026-06-10',
  openingTime: '08:00',
  closingTime: '23:00',
  slotMinutes: 90,
  peakStart: '17:00',
  maxDaysAhead: 14,
  maxActiveBookingsPerUser: 3,
  cancelMinHours: 2,
}

const availability: DayAvailability = {
  date: '2026-06-10',
  bookable: true,
  courts: [
    {
      court: { id: 1, name: 'Pista 1', description: null, indoor: true, price: 24, peakPrice: 32, active: true },
      slots: [
        { start: '09:30', end: '11:00', price: 24, peak: false, booked: false, available: false },
        { start: '11:00', end: '12:30', price: 24, peak: false, booked: true, available: false },
        { start: '18:30', end: '20:00', price: 32, peak: true, booked: false, available: true },
      ],
    },
    {
      court: { id: 3, name: 'Pista 3', description: null, indoor: false, price: 18, peakPrice: 26, active: true },
      slots: [{ start: '18:30', end: '20:00', price: 26, peak: true, booked: false, available: true }],
    },
  ],
}

const products = [
  { id: 1, name: 'Nox ML10 Pro Cup', brand: 'Nox', accent: '#c8102e', category: 'PALA', description: 'Redonda', price: 119.9, stock: 12, model: 'PADDLE', color: '#2463c2', variant: 'ROUND' },
]

function mockApi() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const body = url.includes('/api/club')
        ? club
        : url.includes('/api/availability')
          ? availability
          : url.includes('/api/shop/products')
            ? products
            : null
      return new Response(JSON.stringify(body), { status: body ? 200 : 404 })
    }),
  )
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <BookPage />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('BookPage', () => {
  beforeEach(mockApi)
  afterEach(() => vi.unstubAllGlobals())

  it('muestra el club y pide elegir una pista antes de enseñar horas', async () => {
    renderPage()

    expect(await screen.findByTestId('club-3d')).toBeInTheDocument()
    expect(screen.getByText('2 turnos libres')).toBeInTheDocument()
    expect(screen.getByText('Elige una pista')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /18:30/ })).not.toBeInTheDocument()
  })

  it('al elegir una pista en el modelo 3D muestra sus horas y solo deja pulsar las libres', async () => {
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: '3D Pista 1' }))

    const court = screen.getByRole('region', { name: 'Pista 1' })
    expect(within(court).getByRole('button', { name: /09:30.*no disponible/ })).toBeDisabled()
    expect(within(court).getByRole('button', { name: /11:00.*ocupada/ })).toBeDisabled()
    expect(within(court).getByRole('button', { name: /18:30.*32,00/ })).toBeEnabled()
    expect(screen.getByRole('button', { name: /Pista 1.*1 libres/, pressed: true })).toBeInTheDocument()
  })

  it('también se puede elegir la pista desde la lista, sin usar el 3D', async () => {
    renderPage()
    const picker = await screen.findByRole('group', { name: 'Pistas del club' })

    await userEvent.click(await within(picker).findByRole('button', { name: /Pista 3/ }))

    expect(screen.getByRole('region', { name: 'Pista 3' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Pista 1' })).not.toBeInTheDocument()
  })

  it('deja ocultar y volver a mostrar las paredes de la nave', async () => {
    renderPage()
    await screen.findByTestId('club-3d')

    expect(screen.getByTestId('club-3d')).toHaveAttribute('data-walls', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Ocultar paredes' }))

    expect(screen.getByTestId('club-3d')).toHaveAttribute('data-walls', 'false')
    expect(screen.getByRole('button', { name: 'Mostrar paredes' })).toHaveAttribute('aria-pressed', 'false')
    expect(localStorage.getItem('padel.club.walls')).toBe('hidden')
  })

  it('al pulsar una zona del club enseña su ficha en vez de las horas', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: '3D Pista 1' }))
    await userEvent.click(screen.getByRole('button', { name: '3D cafetería' }))

    const cafe = screen.getByRole('region', { name: 'Cafetería' })
    expect(within(cafe).getByText(/Abierta de 08:00 a 23:00/)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Pista 1' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Cafetería/, pressed: true })).toBeInTheDocument()
  })

  it('al pulsar la tienda en la maqueta se abre la tienda para comprar', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: '3D tienda' }))

    const dialog = screen.getByRole('dialog', { name: 'Tienda del club' })
    expect(await within(dialog).findByRole('heading', { name: 'Nox ML10 Pro Cup' })).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    // Al cerrarla queda la ficha de la tienda, con el botón para volver a entrar
    expect(screen.getByRole('button', { name: /Entrar en la tienda/ })).toBeInTheDocument()
  })

  it('amplía la maqueta a toda la ventana y vuelve con Escape', async () => {
    renderPage()
    await screen.findByTestId('club-3d')

    await userEvent.click(screen.getByRole('button', { name: /Ampliar/ }))
    expect(screen.getByRole('button', { name: /Reducir/ })).toHaveAttribute('aria-pressed', 'true')
    expect(document.body).toHaveClass('club-expanded')
    // La cabecera de la página queda tapada: el panel trae su propio selector de día
    expect(screen.getAllByRole('tablist', { name: 'Elige el día' })).toHaveLength(2)

    await userEvent.keyboard('{Escape}')
    expect(screen.getByRole('button', { name: /Ampliar/ })).toHaveAttribute('aria-pressed', 'false')
    expect(document.body).not.toHaveClass('club-expanded')
  })

  it('pide iniciar sesión al elegir un turno sin estar registrado', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: '3D Pista 1' }))
    const court = screen.getByRole('region', { name: 'Pista 1' })

    await userEvent.click(within(court).getByRole('button', { name: /18:30/ }))

    const dialog = screen.getByRole('dialog', { name: 'Confirmar reserva' })
    expect(within(dialog).getByText('18:30 – 20:00')).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: 'Entrar para reservar' })).toBeInTheDocument()
  })
})
