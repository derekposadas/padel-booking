import { request } from './client'
import type {
  AdminUser,
  AuthResponse,
  Booking,
  BookingStatus,
  ClubInfo,
  Court,
  CourtRequest,
  DayAvailability,
  Order,
  Product,
  RegisterRequest,
  Stats,
  User,
} from './types'

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const api = {
  login: (email: string, password: string) =>
    request<AuthResponse>('POST', '/auth/login', { email, password }),
  register: (data: RegisterRequest) => request<AuthResponse>('POST', '/auth/register', data),
  me: () => request<User>('GET', '/users/me'),

  club: () => request<ClubInfo>('GET', '/club'),
  courts: () => request<Court[]>('GET', '/courts'),
  availability: (date: string) => request<DayAvailability>('GET', `/availability${query({ date })}`),

  createBooking: (courtId: number, date: string, startTime: string) =>
    request<Booking>('POST', '/bookings', { courtId, date, startTime }),
  myBookings: (scope: 'upcoming' | 'past') => request<Booking[]>('GET', `/bookings/me${query({ scope })}`),
  cancelBooking: (id: number) => request<Booking>('POST', `/bookings/${id}/cancel`),

  shop: {
    products: () => request<Product[]>('GET', '/shop/products'),
    buy: (items: { productId: number; quantity: number }[]) => request<Order>('POST', '/shop/orders', { items }),
    myOrders: () => request<Order[]>('GET', '/shop/orders/me'),
  },

  admin: {
    courts: () => request<Court[]>('GET', '/admin/courts'),
    createCourt: (data: CourtRequest) => request<Court>('POST', '/admin/courts', data),
    updateCourt: (id: number, data: CourtRequest) => request<Court>('PUT', `/admin/courts/${id}`, data),
    deactivateCourt: (id: number) => request<void>('DELETE', `/admin/courts/${id}`),
    bookings: (filters: { from?: string; to?: string; courtId?: number; status?: BookingStatus }) =>
      request<Booking[]>('GET', `/admin/bookings${query(filters)}`),
    users: () => request<AdminUser[]>('GET', '/admin/users'),
    stats: (from: string, to: string) => request<Stats>('GET', `/admin/stats${query({ from, to })}`),
  },
}
