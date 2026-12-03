import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ClubInfo, DayAvailability } from '../api/types'
import { AuthProvider } from '../auth/AuthContext'
import { ToastProvider } from '../components/Toast'
import { BookPage } from './BookPage'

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

function mockApi() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const body = url.includes('/api/club') ? club : url.includes('/api/availability') ? availability : null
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

  it('muestra las pistas con sus turnos y solo deja pulsar los libres', async () => {
    renderPage()

    const court = await screen.findByRole('region', { name: 'Pista 1' })
    expect(within(court).getByRole('button', { name: /09:30.*no disponible/ })).toBeDisabled()
    expect(within(court).getByRole('button', { name: /11:00.*ocupada/ })).toBeDisabled()
    expect(within(court).getByRole('button', { name: /18:30.*32,00/ })).toBeEnabled()
    expect(screen.getByText('2 turnos libres')).toBeInTheDocument()
  })

  it('filtra por pistas exteriores', async () => {
    renderPage()
    await screen.findByRole('region', { name: 'Pista 1' })

    await userEvent.click(screen.getByRole('button', { name: 'Exteriores' }))

    expect(screen.queryByRole('region', { name: 'Pista 1' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Pista 3' })).toBeInTheDocument()
  })

  it('pide iniciar sesión al elegir un turno sin estar registrado', async () => {
    renderPage()
    const court = await screen.findByRole('region', { name: 'Pista 1' })

    await userEvent.click(within(court).getByRole('button', { name: /18:30/ }))

    const dialog = screen.getByRole('dialog', { name: 'Confirmar reserva' })
    expect(within(dialog).getByText('18:30 – 20:00')).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: 'Entrar para reservar' })).toBeInTheDocument()
  })
})
