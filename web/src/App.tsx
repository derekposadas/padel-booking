import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { RequireAuth } from './auth/RequireAuth'
import { Spinner } from './components/Feedback'
import { Layout } from './components/Layout'
import { LoginPage, RegisterPage } from './pages/AuthPages'
import { BookPage } from './pages/BookPage'
import { HomePage } from './pages/HomePage'
import { MyBookingsPage } from './pages/MyBookingsPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ShopPage } from './pages/ShopPage'

// El panel del club (y su librería de gráficas) se descarga solo cuando entra un administrador
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })))
const DashboardPage = lazy(() => import('./pages/admin/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const AgendaPage = lazy(() => import('./pages/admin/AgendaPage').then((m) => ({ default: m.AgendaPage })))
const BookingsPage = lazy(() => import('./pages/admin/BookingsPage').then((m) => ({ default: m.BookingsPage })))
const CourtsPage = lazy(() => import('./pages/admin/CourtsPage').then((m) => ({ default: m.CourtsPage })))
const UsersPage = lazy(() => import('./pages/admin/UsersPage').then((m) => ({ default: m.UsersPage })))

export default function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="login" element={<LoginPage />} />
          <Route path="registro" element={<RegisterPage />} />
          <Route path="reservar" element={<BookPage />} />
          <Route path="tienda" element={<ShopPage />} />
          <Route
            path="mis-reservas"
            element={
              <RequireAuth>
                <MyBookingsPage />
              </RequireAuth>
            }
          />
          <Route
            path="admin"
            element={
              <RequireAuth role="ADMIN">
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="agenda" element={<AgendaPage />} />
            <Route path="reservas" element={<BookingsPage />} />
            <Route path="pistas" element={<CourtsPage />} />
            <Route path="usuarios" element={<UsersPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
