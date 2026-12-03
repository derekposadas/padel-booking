-- H2 (solo tests) no soporta índices parciales. La regla se comprueba igualmente
-- en BookingService; en PostgreSQL además la garantiza un índice único parcial.
SELECT 1;
