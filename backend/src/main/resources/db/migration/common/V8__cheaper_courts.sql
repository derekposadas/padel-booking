-- Nueva tarifa del club: todas las pistas a 7 € el turno (10 € en hora punta).
-- Las reservas ya hechas conservan el precio con el que se reservaron.
UPDATE courts SET price = 7.00, peak_price = 10.00;
