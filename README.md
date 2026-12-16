# Padel Booking

[![Backend](https://github.com/derekposadas/padel-booking/actions/workflows/backend.yml/badge.svg)](https://github.com/derekposadas/padel-booking/actions/workflows/backend.yml)
[![Web](https://github.com/derekposadas/padel-booking/actions/workflows/web.yml/badge.svg)](https://github.com/derekposadas/padel-booking/actions/workflows/web.yml)
[![Mobile](https://github.com/derekposadas/padel-booking/actions/workflows/mobile.yml/badge.svg)](https://github.com/derekposadas/padel-booking/actions/workflows/mobile.yml)

Sistema completo de reservas para un club de pádel: **API REST**, **web** y **app Android**, en un único repositorio.

**Demo web:** [padelbooking-liart.vercel.app](https://padelbooking-liart.vercel.app) · **App Android:** [probar en el navegador](https://appetize.io/app/b_yjpfupxwa5bk3am6lrzqsr6chu) o [descargar APK](https://github.com/derekposadas/padel-booking/releases/latest/download/padel-booking.apk)

Cuentas de prueba: jugador `jugador@padelbooking.local` / `jugador1234` y club `admin@padelbooking.local` / `padel-booking`. La primera carga puede tardar un minuto mientras la API se despierta.

Los jugadores consultan los turnos libres y reservan pista desde la web o el móvil. En la web, la reserva se hace sobre una **maqueta 3D del club**: una nave industrial con ocho pistas cubiertas, la entrada, la recepción, los vestuarios, la cafetería y una **tienda de palas y accesorios**. Se pulsa una pista, aparecen sus horas libres y se reserva; se pulsa la tienda y se compra palas reales (Bullpadel, Adidas, Nox, Head, Babolat) y accesorios, girando cada producto en 3D. La maqueta se puede ampliar a toda la ventana. El club gestiona pistas y reservas, y consulta la ocupación y los ingresos desde su panel.

![Panel del club](docs/capturas/web_panel.png)

<p>
  <img src="docs/capturas/movil_reservar_oscuro.png" width="220" alt="App: reservar pista">
  <img src="docs/capturas/movil_mis_reservas_oscuro.png" width="220" alt="App: mis reservas">
  <img src="docs/capturas/movil_reservar_claro.png" width="220" alt="App: modo claro">
  <img src="docs/capturas/movil_tienda_oscuro.png" width="220" alt="App: tienda">
</p>

## Qué hace

| Jugadores (web y app) | Club (panel web) |
|---|---|
| Ver los turnos libres de cada pista por día | Estadísticas de ingresos, reservas, ocupación y cancelaciones |
| Reservar con el precio de cada turno (hora punta incluida) | Agenda del día con todas las pistas |
| Consultar sus próximos partidos y el historial | Buscar y cancelar cualquier reserva |
| Cancelar hasta 2 horas antes | Crear, editar y desactivar pistas y tarifas |
| Registro e inicio de sesión | Listado de jugadores |
| Comprar palas y accesorios en la tienda (web, y en la app con la sesión iniciada) | |

Reglas del club: turnos de 90 minutos de 08:00 a 23:00, hora punta desde las 17:00 entre semana y todo el día el fin de semana, reservas con hasta 14 días de antelación y un máximo de 3 reservas activas por jugador. Todo está explicado en el [diseño del sistema](docs/diseno.md).

## Arquitectura

```mermaid
flowchart LR
    A[App Android<br/>Kotlin + Compose] -->|HTTPS + JWT| C
    B[Web<br/>React + Vite] -->|HTTPS + JWT| C
    C[API REST<br/>Spring Boot] -->|JPA / Flyway| D[(PostgreSQL)]
```

| Carpeta | Qué es | Tecnologías |
|---|---|---|
| [`backend/`](backend) | API REST | Java 21, Spring Boot 4, Spring Security + JWT, JPA/Hibernate, Flyway, PostgreSQL, JUnit 5, Mockito, OpenAPI |
| [`web/`](web) | Web para jugadores y panel del club | React 19, TypeScript, Vite, React Router, TanStack Query, Recharts, Vitest |
| [`mobile/`](mobile) | App Android para jugadores | Kotlin, Jetpack Compose, MVVM, Retrofit, DataStore, Roborazzi |
| [`docs/`](docs) | Diseño, decisiones técnicas y capturas | Mermaid |

Cada parte tiene sus tests y su workflow de GitHub Actions. La app Android genera además el APK y capturas de sus pantallas en cada push.

## Arrancar en local

Necesitas **Docker**, **Node 22+** y, para la app, **Android Studio**.

1. Copia la configuración de ejemplo:

   ```bash
   cp .env.example .env
   ```

2. Arranca la base de datos y la API (con datos de demostración):

   ```bash
   docker compose up -d --build
   ```

   La API queda en http://localhost:8080 y su documentación en http://localhost:8080/swagger-ui.html.

3. Arranca la web:

   ```bash
   cd web && npm install && npm run dev
   ```

   Y ábrela en http://localhost:5173.

4. Para la app, abre `mobile/` en Android Studio y ejecútala en un emulador: ya apunta a la API de tu ordenador.

### Cuentas de prueba

| Rol | Email | Contraseña |
|---|---|---|
| Jugador | `jugador@padelbooking.local` | `jugador1234` |
| Club (admin) | `admin@padelbooking.local` | `padel-booking` |

Cada carpeta tiene su propio README con más detalles para desarrollar esa parte.

## Despliegue

La base de datos va en Neon, la API en Render y la web en Vercel, todo con planes gratuitos. Los pasos están en [docs/despliegue.md](docs/despliegue.md).

## Capturas de la web

| Portada | Reservar en el club 3D |
|---|---|
| ![Portada](docs/capturas/web_portada.png) | ![Club 3D](docs/capturas/web_reservar.png) |

| Pista elegida, con sus horas libres | Tienda: productos en 3D y carrito |
|---|---|
| ![Reservar una pista desde el 3D](docs/capturas/web_reservar_pista.png) | ![Tienda del club](docs/capturas/web_tienda.png) |

## Licencia

[MIT](LICENSE)

## Autor

**Derek Posadas Saucedo** · [Portfolio](https://derekposadas.github.io) · [GitHub](https://github.com/derekposadas)
