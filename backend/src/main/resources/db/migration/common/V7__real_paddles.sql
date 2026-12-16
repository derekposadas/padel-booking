-- Palas reales en la tienda. Cada producto guarda ahora su marca y un color secundario, que la
-- web usa para dibujar el diseño de la cara de la pala. Las palas genéricas de la V6 dejan de
-- venderse pero se conservan (pueden estar en pedidos antiguos).
ALTER TABLE products ADD COLUMN brand VARCHAR(40);
ALTER TABLE products ADD COLUMN accent VARCHAR(7);

UPDATE products SET active = FALSE
WHERE name IN ('Pala Control Pro', 'Pala Equilibrio', 'Pala Potencia X');

UPDATE products SET brand = 'Padel Booking', accent = '#15181d' WHERE brand IS NULL;

INSERT INTO products (name, category, description, price, stock, model, color, variant, active, created_at, brand, accent) VALUES
    ('Bullpadel Vertex 04', 'PALA', 'Forma de diamante y balance alto. Caras de carbono con relieve para dar más efecto. Pensada para jugadores de nivel avanzado que buscan potencia en el remate.', 284.95, 6, 'PADDLE', '#16181c', 'DIAMOND', TRUE, CURRENT_TIMESTAMP, 'Bullpadel', '#e8d21d'),
    ('Adidas Metalbone 3.3', 'PALA', 'Diamante de potencia con caras de carbono y peso regulable. Para jugadores ofensivos de nivel avanzado.', 299.95, 4, 'PADDLE', '#141414', 'DIAMOND', TRUE, CURRENT_TIMESTAMP, 'Adidas', '#e5302d'),
    ('Nox AT10 Genius 18K', 'PALA', 'Forma de lágrima con caras de carbono 18K: equilibrio entre control y potencia para jugadores de nivel medio y alto.', 269.95, 7, 'PADDLE', '#111317', 'TEARDROP', TRUE, CURRENT_TIMESTAMP, 'Nox', '#f2b705'),
    ('Head Delta Pro', 'PALA', 'Lágrima polivalente de balance medio, cómoda en defensa y en ataque. Para jugadores de nivel medio y alto.', 239.95, 5, 'PADDLE', '#1b1f24', 'TEARDROP', TRUE, CURRENT_TIMESTAMP, 'Head', '#1aa6b7'),
    ('Nox ML10 Pro Cup', 'PALA', 'Pala redonda de control con punto dulce amplio y salida de bola suave. Un clásico para jugar cómodo desde el fondo de la pista.', 159.95, 10, 'PADDLE', '#202326', 'ROUND', TRUE, CURRENT_TIMESTAMP, 'Nox', '#c8102e'),
    ('Babolat Contact', 'PALA', 'Pala redonda ligera y tolerante, ideal para empezar a jugar o para jugadores de nivel iniciación.', 89.95, 12, 'PADDLE', '#f4f6f8', 'ROUND', TRUE, CURRENT_TIMESTAMP, 'Babolat', '#1f5fbf');
