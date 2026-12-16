-- Todas las pistas al mismo precio (el de las pistas 1 y 2: 24 €, 32 € en hora punta)
-- y una segunda fila de cuatro pistas cubiertas en el fondo de la nave.
UPDATE courts SET price = 24.00, peak_price = 32.00;

INSERT INTO courts (name, description, indoor, price, peak_price, active, created_at)
SELECT 'Pista 5', 'Pista cubierta de la segunda fila, con cristal panorámico.', TRUE, 24.00, 32.00, TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM courts WHERE name = 'Pista 5');

INSERT INTO courts (name, description, indoor, price, peak_price, active, created_at)
SELECT 'Pista 6', 'Pista cubierta de la segunda fila, con césped de última generación.', TRUE, 24.00, 32.00, TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM courts WHERE name = 'Pista 6');

INSERT INTO courts (name, description, indoor, price, peak_price, active, created_at)
SELECT 'Pista 7', 'Pista cubierta de la segunda fila, la más tranquila del club.', TRUE, 24.00, 32.00, TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM courts WHERE name = 'Pista 7');

INSERT INTO courts (name, description, indoor, price, peak_price, active, created_at)
SELECT 'Pista 8', 'Pista cubierta de la segunda fila, junto a la pared del fondo.', TRUE, 24.00, 32.00, TRUE, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM courts WHERE name = 'Pista 8');
