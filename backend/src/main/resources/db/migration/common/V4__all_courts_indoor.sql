-- El club pasa a tener las cuatro pistas dentro de la nave (junto con la cafetería y la entrada).
-- Los precios no cambian: solo el tipo de pista y la descripción de las dos que eran exteriores.
UPDATE courts SET indoor = TRUE, description = 'Pista cubierta panorámica con iluminación LED.'
WHERE name = 'Pista 3' AND indoor = FALSE;

UPDATE courts SET indoor = TRUE, description = 'Pista cubierta junto a la cafetería del club.'
WHERE name = 'Pista 4' AND indoor = FALSE;
