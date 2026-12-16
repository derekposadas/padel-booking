import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Product, User } from '../api/types'
import { AuthProvider } from '../auth/AuthContext'
import { ToastProvider } from '../components/Toast'
import { ShopView } from './ShopView'

const catalog: Product[] = [
  { id: 1, name: 'Nox ML10 Pro Cup', brand: 'Nox', accent: '#c8102e', category: 'PALA', description: 'Pala redonda de control.', price: 119.9, stock: 12, model: 'PADDLE', color: '#2463c2', variant: 'ROUND' },
  { id: 4, name: 'Bote de 3 pelotas', brand: null, accent: null, category: 'PELOTAS', description: 'Pelotas oficiales.', price: 6.5, stock: 2, model: 'BALLS', color: '#e4f04a', variant: null },
  { id: 5, name: 'Paletero del club', brand: null, accent: null, category: 'PALETERO', description: null, price: 59.9, stock: 0, model: 'BAG', color: '#15181d', variant: null },
]

const player: User = { id: 7, fullName: 'Ana Jugadora', email: 'ana@test.com', phone: null, role: 'PLAYER', createdAt: '2026-06-01T10:00:00Z' }

let orders: unknown[] = []
const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  if (url.endsWith('/api/shop/products')) return new Response(JSON.stringify(catalog))
  if (url.endsWith('/api/users/me')) return new Response(JSON.stringify(player))
  if (url.endsWith('/api/shop/orders/me')) return new Response(JSON.stringify(orders))
  if (url.endsWith('/api/shop/orders') && init?.method === 'POST') {
    const body = JSON.parse(String(init.body)) as { items: { productId: number; quantity: number }[] }
    const order = { id: 31, total: 132.9, createdAt: '2026-06-10T10:00:00Z', items: body.items.map((i) => ({ ...i, productName: 'x', unitPrice: 1, subtotal: 1 })) }
    orders = [order]
    return new Response(JSON.stringify(order), { status: 201 })
  }
  return new Response('null', { status: 404 })
})

function renderShop() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <ShopView />
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ShopView', () => {
  beforeEach(() => {
    orders = []
    fetchMock.mockClear()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('si el catálogo no carga no habla de iniciar sesión', async () => {
    // Por ejemplo, una API antigua sin tienda contesta 401 "Necesitas iniciar sesión…"
    fetchMock.mockImplementationOnce(async () =>
      new Response(JSON.stringify({ title: 'No autenticado', detail: 'Necesitas iniciar sesión para acceder a este recurso' }), { status: 401 }),
    )
    renderShop()

    expect(await screen.findByText('La tienda no se ha podido cargar')).toBeInTheDocument()
    expect(screen.queryByText(/iniciar sesión/i)).not.toBeInTheDocument()
  })

  it('enseña el catálogo y el detalle del producto elegido', async () => {
    renderShop()

    expect(await screen.findByRole('heading', { name: 'Nox ML10 Pro Cup' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Bote de 3 pelotas/ }))
    expect(screen.getByRole('heading', { name: 'Bote de 3 pelotas' })).toBeInTheDocument()
    expect(screen.getByText('¡Quedan 2!')).toBeInTheDocument()

    // Lo agotado no se puede añadir
    await userEvent.click(screen.getByRole('button', { name: /Paletero del club/ }))
    expect(screen.getByRole('button', { name: /Añadir al carrito/ })).toBeDisabled()
  })

  it('filtra el catálogo por nombre o marca y por categoría', async () => {
    renderShop()
    const catalog = await screen.findByRole('region', { name: 'Catálogo' })

    // Sin acentos ni mayúsculas: "nox" encuentra la pala por su marca
    await userEvent.type(within(catalog).getByRole('searchbox', { name: 'Buscar productos' }), 'NOX')
    expect(within(catalog).getByRole('button', { name: /Nox ML10 Pro Cup/ })).toBeInTheDocument()
    expect(within(catalog).queryByRole('button', { name: /Bote de 3 pelotas/ })).not.toBeInTheDocument()

    await userEvent.clear(within(catalog).getByRole('searchbox'))
    await userEvent.click(within(catalog).getByRole('button', { name: 'Pelotas' }))
    expect(within(catalog).getByRole('button', { name: /Bote de 3 pelotas/ })).toBeInTheDocument()
    expect(within(catalog).queryByRole('button', { name: /Nox ML10/ })).not.toBeInTheDocument()

    // Una búsqueda sin resultados deja quitar los filtros de un clic
    await userEvent.type(within(catalog).getByRole('searchbox'), 'raqueta de tenis')
    expect(within(catalog).getByText('No hay productos que coincidan con la búsqueda.')).toBeInTheDocument()
    await userEvent.click(within(catalog).getByRole('button', { name: 'Quitar filtros' }))
    expect(within(catalog).getByRole('button', { name: /Paletero del club/ })).toBeInTheDocument()
    expect(within(catalog).getByRole('button', { name: /Nox ML10/ })).toBeInTheDocument()
  })

  it('el carrito suma, respeta el stock y pide iniciar sesión para comprar', async () => {
    renderShop()
    await userEvent.click(await screen.findByRole('button', { name: /Bote de 3 pelotas/ }))
    const add = screen.getByRole('button', { name: /Añadir al carrito/ })
    await userEvent.click(add)
    await userEvent.click(add)
    // Solo quedan 2: no deja añadir una tercera
    expect(add).toBeDisabled()

    const cart = screen.getByRole('complementary', { name: 'Carrito' })
    expect(within(cart).getByText('13,00 €', { selector: 'strong' })).toBeInTheDocument()
    expect(within(cart).getByRole('link', { name: 'Inicia sesión para comprar' })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('padel.cart')!)).toEqual({ 4: 2 })
  })

  it('con la sesión iniciada compra, vacía el carrito y enseña el pedido', async () => {
    localStorage.setItem('padel.token', 'token-de-prueba')
    renderShop()
    await userEvent.click(await screen.findByRole('button', { name: /Añadir al carrito/ }))
    await userEvent.click(screen.getByRole('button', { name: /Bote de 3 pelotas/ }))
    await userEvent.click(screen.getByRole('button', { name: /Añadir al carrito/ }))

    await userEvent.click(await screen.findByRole('button', { name: /Comprar por 126,40/ }))

    const post = fetchMock.mock.calls.find(([url, init]) => String(url).endsWith('/api/shop/orders') && init?.method === 'POST')!
    expect(JSON.parse(String(post[1]!.body))).toEqual({
      items: [
        { productId: 1, quantity: 1 },
        { productId: 4, quantity: 1 },
      ],
    })
    expect(await screen.findByText(/Pedido nº 31: recógelo y págalo en recepción/)).toBeInTheDocument()
    expect(screen.getByText('Todavía no has añadido nada.')).toBeInTheDocument()
    expect(await screen.findByText('Tus compras')).toBeInTheDocument()
  })
})
