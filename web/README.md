# Padel Booking · Web

Web del sistema de reservas. La usan tanto los **jugadores** (consultar turnos, reservar y gestionar sus reservas) como el **club** (panel con estadísticas, agenda, reservas, pistas y jugadores).

Las reservas se hacen desde una **maqueta 3D del club** (`src/club3d/`, con three.js y React Three Fiber). No usa modelos descargados: las pistas (10 × 20 m reglamentarias, con cristales, malla, red, líneas y sus cuatro puertas) y la nave industrial con la entrada, la recepción, los vestuarios y la cafetería (mesas, sillas, barra y taburetes) se generan con código, y las texturas se dibujan en un `<canvas>`. La cámara está siempre dentro de la nave (no se puede salir). Se pueden pulsar las pistas y también la recepción, los vestuarios, la cafetería y la tienda, que abre la tienda para comprar. Un botón muestra u oculta las paredes de la nave, la cafetería, la tienda y los vestuarios; sin paredes se ve el exterior (plaza, aparcamiento, carretera), sin poder salir. Para ir fluido también en móviles, la escena solo se dibuja cuando algo cambia, las sombras se calculan una sola vez y las piezas repetidas (postes, cristales, sillas…) se dibujan como instancias; la iluminación usa un mapa de entorno generado en el momento y materiales físicos (cristal, metal, hormigón pulido). La escena solo se descarga al entrar en «Reservar».

La **tienda** (`src/shop/`, también en `/tienda`) enseña cada producto con un modelo 3D que se puede girar; las miniaturas del catálogo se dibujan con un solo renderizador fuera de pantalla. El carrito se guarda en el navegador y para comprar hace falta iniciar sesión (el pedido se paga y se recoge en recepción). Si el navegador no tiene WebGL, se sigue pudiendo reservar desde la lista de pistas.

## Tecnologías

| Área | Tecnología |
|---|---|
| Base | React 19, TypeScript, Vite |
| Club 3D | three.js + React Three Fiber, cargado bajo demanda |
| Rutas | React Router |
| Datos del servidor | TanStack Query (caché, reintentos e invalidación tras cada cambio) |
| Gráficas | Recharts |
| Iconos | Lucide |
| Estilos | CSS propio con variables (modo claro y oscuro), sin librerías de componentes |
| Calidad | Vitest + Testing Library, oxlint |

## Arrancar en local

Necesitas Node 22 o superior y la API funcionando en `http://localhost:8080` (ver [`backend/`](../backend)).

```bash
npm install
```

```bash
npm run dev
```

La web queda en http://localhost:5173. En desarrollo, Vite redirige las peticiones de `/api` al backend, así que no hace falta configurar nada más.

Para que haya datos que ver, arranca la API con `DEMO_DATA=true` y entra con:

| Rol | Email | Contraseña |
|---|---|---|
| Jugador | `jugador@padelbooking.local` | `jugador1234` |
| Club (admin) | `admin@padelbooking.local` | `padel-booking` |

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Comprueba los tipos y genera la versión de producción en `dist/` |
| `npm test` | Ejecuta los tests |
| `npm run lint` | Analiza el código con oxlint |

## Estructura

```
src/
├── api/         Cliente HTTP, tipos de la API y endpoints
├── auth/        Sesión (token JWT) y rutas protegidas por rol
├── components/  Layout, modales, avisos y elementos reutilizables
├── lib/         Formato de fechas, precios y tema claro/oscuro
└── pages/       Páginas públicas, del jugador y del panel (admin/)
```

## Diseño

Tema "pista nocturna": fondo grafito, **verde lima** de pelota de pádel como color principal y **azul pista** como secundario. Títulos en *Syne* y textos en *DM Sans*. Respeta el modo claro u oscuro del sistema y se puede cambiar desde la barra superior.

## Producción

Define la URL pública de la API al compilar:

```bash
VITE_API_URL=https://tu-api.example.com npm run build
```

Y añade la URL de la web a `CORS_ALLOWED_ORIGINS` en el backend.
