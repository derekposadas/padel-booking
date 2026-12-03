# Diseño del sistema

## Arquitectura

```mermaid
flowchart LR
    A[App Android<br/>Kotlin + Compose] -->|HTTPS + JWT| C
    B[Web<br/>React + Vite] -->|HTTPS + JWT| C
    C[API REST<br/>Spring Boot] -->|JPA / Flyway| D[(PostgreSQL)]
```

- **API (`backend/`)**: única fuente de verdad. Expone una API REST documentada con OpenAPI y protegida con JWT.
- **Web (`web/`)**: la usan los jugadores (reservar) y el administrador del club (gestión y estadísticas).
- **App (`mobile/`)**: experiencia del jugador desde el móvil.

## Modelo de datos

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : hace
    COURTS ||--o{ BOOKINGS : tiene

    USERS {
        bigint id PK
        varchar full_name
        varchar email UK
        varchar phone
        varchar password_hash
        varchar role "ADMIN | PLAYER"
        timestamp created_at
    }

    COURTS {
        bigint id PK
        varchar name UK
        text description
        boolean indoor
        numeric price "precio del turno"
        numeric peak_price "precio en hora punta"
        boolean active
        timestamp created_at
    }

    BOOKINGS {
        bigint id PK
        bigint court_id FK
        bigint user_id FK
        date booking_date
        time start_time
        time end_time
        numeric price
        varchar status "CONFIRMED | CANCELLED"
        timestamp created_at
        timestamp cancelled_at
    }
```

## Reglas de negocio

| Regla | Valor por defecto | Configurable en |
|---|---|---|
| Horario del club | 08:00 – 23:00 | `padel.club.opening-time` / `closing-time` |
| Duración de un turno | 90 minutos | `padel.club.slot-minutes` |
| Inicio de la hora punta | 17:00 (lunes a viernes) | `padel.club.peak-start` |
| Antelación máxima para reservar | 14 días | `padel.booking.max-days-ahead` |
| Reservas futuras activas por jugador | 3 | `padel.booking.max-active-per-user` |
| Cancelación por el jugador | Hasta 2 horas antes | `padel.booking.cancel-min-hours` |

- Los turnos empiezan a la hora de apertura y se encadenan: 08:00, 09:30, 11:00… hasta 21:30.
- Una pista no puede tener dos reservas confirmadas en el mismo turno.
- No se puede reservar en el pasado ni en pistas inactivas.
- El precio se guarda en la reserva en el momento de hacerla, así los cambios de tarifa no alteran reservas antiguas.
- Fines de semana: se aplica la tarifa de hora punta todo el día.
- El administrador puede cancelar cualquier reserva en cualquier momento.

## API REST

Base: `/api`. Documentación interactiva en `/swagger-ui.html`.

### Autenticación

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/auth/register` | Público | Registro de jugador. Devuelve token |
| POST | `/auth/login` | Público | Login. Devuelve token |
| GET | `/users/me` | Usuario | Datos del usuario autenticado |

### Pistas y disponibilidad

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/courts` | Público | Pistas activas |
| GET | `/courts/{id}` | Público | Detalle de una pista |
| GET | `/availability?date=AAAA-MM-DD` | Público | Turnos de cada pista para un día, con su precio y si está libre |
| GET | `/club` | Público | Horario y reglas del club |

### Reservas del jugador

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/bookings` | Usuario | Crear reserva `{courtId, date, startTime}` |
| GET | `/bookings/me` | Usuario | Mis reservas (`?scope=upcoming\|past`) |
| POST | `/bookings/{id}/cancel` | Usuario / Admin | Cancelar una reserva |

### Administración

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/admin/courts` | Admin | Todas las pistas, también inactivas |
| POST | `/admin/courts` | Admin | Crear pista |
| PUT | `/admin/courts/{id}` | Admin | Editar pista |
| DELETE | `/admin/courts/{id}` | Admin | Desactivar pista |
| GET | `/admin/bookings` | Admin | Reservas con filtros (`from`, `to`, `courtId`, `status`) |
| GET | `/admin/users` | Admin | Usuarios registrados |
| GET | `/admin/stats?from=&to=` | Admin | Ingresos, ocupación, reservas por día, por pista y por hora |

### Errores

Todas las respuestas de error usan el formato estándar **Problem Details (RFC 9457)**:

```json
{
  "type": "about:blank",
  "title": "Conflicto",
  "status": 409,
  "detail": "La pista ya está reservada en ese turno",
  "instance": "/api/bookings"
}
```
