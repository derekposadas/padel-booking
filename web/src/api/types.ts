// Tipos de la API. Reflejan los DTO del backend (ver docs/diseno.md).
// Fechas en formato AAAA-MM-DD y horas en formato HH:mm.

export type Role = 'ADMIN' | 'PLAYER'
export type BookingStatus = 'CONFIRMED' | 'CANCELLED'

export interface User {
  id: number
  fullName: string
  email: string
  phone: string | null
  role: Role
  createdAt: string
}

export interface AuthResponse {
  token: string
  expiresAt: string
  user: User
}

export interface RegisterRequest {
  fullName: string
  email: string
  phone?: string
  password: string
}

export interface Court {
  id: number
  name: string
  description: string | null
  indoor: boolean
  price: number
  peakPrice: number
  active: boolean
}

export interface CourtRequest {
  name: string
  description: string
  indoor: boolean
  price: number
  peakPrice: number
  active: boolean
}

export interface ClubInfo {
  name: string
  timeZone: string
  today: string
  openingTime: string
  closingTime: string
  slotMinutes: number
  peakStart: string
  maxDaysAhead: number
  maxActiveBookingsPerUser: number
  cancelMinHours: number
}

export interface Slot {
  start: string
  end: string
  price: number
  peak: boolean
  booked: boolean
  available: boolean
}

export interface CourtAvailability {
  court: Court
  slots: Slot[]
}

export interface DayAvailability {
  date: string
  bookable: boolean
  courts: CourtAvailability[]
}

export interface Booking {
  id: number
  court: { id: number; name: string; indoor: boolean }
  player: { id: number; fullName: string; email: string; phone: string | null }
  date: string
  startTime: string
  endTime: string
  price: number
  status: BookingStatus
  createdAt: string
  cancelledAt: string | null
  cancellable: boolean
  past: boolean
}

export interface AdminUser extends User {
  confirmedBookings: number
}

export interface Stats {
  from: string
  to: string
  confirmedBookings: number
  cancelledBookings: number
  revenue: number
  averageTicket: number
  occupancyRate: number
  byDay: { date: string; bookings: number; revenue: number; occupancyRate: number }[]
  byCourt: { courtId: number; courtName: string; bookings: number; revenue: number; occupancyRate: number }[]
  byHour: { start: string; bookings: number }[]
}

/** Error en formato Problem Details (RFC 9457) que devuelve la API. */
export interface Problem {
  title?: string
  status?: number
  detail?: string
  errors?: Record<string, string>
}

// --- Tienda ---

export type ProductCategory = 'PALA' | 'PELOTAS' | 'PALETERO' | 'ACCESORIO'
/** Modelo 3D con el que se dibuja el producto. */
export type ProductModel = 'PADDLE' | 'BALLS' | 'BAG' | 'GRIP' | 'WRISTBAND'

export interface Product {
  id: number
  name: string
  brand: string | null
  category: ProductCategory
  description: string | null
  price: number
  stock: number
  model: ProductModel
  color: string
  /** Color secundario del diseño (puede faltar en productos antiguos). */
  accent: string | null
  variant: string | null
}

export interface OrderLine {
  productId: number
  productName: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export interface Order {
  id: number
  total: number
  createdAt: string
  items: OrderLine[]
}
