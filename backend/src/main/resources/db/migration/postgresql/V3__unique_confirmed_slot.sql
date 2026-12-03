-- Garantía a nivel de base de datos: una pista no puede tener dos reservas
-- CONFIRMADAS en el mismo turno, aunque lleguen dos peticiones a la vez.
-- Es un índice parcial (solo filas confirmadas), una característica de PostgreSQL.
CREATE UNIQUE INDEX ux_bookings_confirmed_slot
    ON bookings (court_id, booking_date, start_time)
    WHERE status = 'CONFIRMED';
