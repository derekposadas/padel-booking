# Padel Booking API

API REST del sistema de reservas, hecha con **Java 21** y **Spring Boot 4**.

## Tecnologías

| Área | Tecnología |
|---|---|
| Framework | Spring Boot 4 (Web MVC, Validation, Actuator) |
| Persistencia | Spring Data JPA / Hibernate, PostgreSQL, migraciones con Flyway |
| Seguridad | Spring Security sin estado con JWT (jjwt) y contraseñas con BCrypt |
| Documentación | OpenAPI 3 + Swagger UI (springdoc) |
| Tests | JUnit 5, Mockito, AssertJ, MockMvc, H2 en modo PostgreSQL |

## Arrancar en local

Necesitas Java 21 y una base de datos PostgreSQL. La forma más rápida es levantar solo la base de datos con Docker desde la raíz del repositorio:

```bash
docker compose up -d db
```

Después, desde esta carpeta:

```bash
./mvnw spring-boot:run
```

Para arrancar con jugadores y reservas de ejemplo (útil para ver el panel con datos):

```bash
DEMO_DATA=true ./mvnw spring-boot:run
```

- API: http://localhost:8080/api
- Swagger UI: http://localhost:8080/swagger-ui.html
- Salud: http://localhost:8080/actuator/health

### Usuarios de prueba

| Rol | Email | Contraseña |
|---|---|---|
| Administrador | `admin@padelbooking.local` | `padel-booking` |
| Jugador (solo con `DEMO_DATA=true`) | `jugador@padelbooking.local` | `jugador1234` |

Cambia estas contraseñas con las variables de entorno de [`.env.example`](../.env.example) antes de desplegar.

## Tests

```bash
./mvnw test
```

Los tests no necesitan PostgreSQL ni Docker: usan una base de datos H2 en memoria y un reloj fijo, así que dan el mismo resultado cualquier día.

- **Unitarios**: horario y precios del club (`ClubScheduleTest`), tokens JWT (`JwtServiceTest`) y estadísticas con repositorios simulados con Mockito (`StatsServiceTest`).
- **Integración**: la API completa con MockMvc, incluida la seguridad: registro y login, reservas y sus reglas, cancelaciones, permisos, panel de administración y tienda (catálogo, compras y stock).

## Estructura

El código está organizado por funcionalidad, no por capas:

```
src/main/java/com/derekposadas/padelbooking/
├── auth/          Registro y login
├── availability/  Turnos libres de cada pista
├── booking/       Reservas: creación, cancelación y búsqueda
├── club/          Horario, turnos y tarifas del club
├── common/        Errores en formato Problem Details
├── config/        Propiedades, reloj, OpenAPI y datos iniciales
├── court/         Pistas
├── security/      JWT y configuración de Spring Security
├── shop/          Tienda: catálogo, compras y stock
├── stats/         Estadísticas para el panel
└── user/          Usuarios
```

## Decisiones técnicas

- **JWT sin estado**: la API no guarda sesiones, así que la web y la app Android usan el mismo mecanismo de autenticación y la API puede escalar sin compartir estado.
- **Doble protección contra reservas duplicadas**: el servicio bloquea la fila de la pista (`SELECT ... FOR UPDATE`) mientras crea la reserva, y PostgreSQL tiene un índice único parcial que impide dos reservas confirmadas en el mismo turno.
- **El precio se guarda en la reserva**: si el club cambia las tarifas, las reservas anteriores y las estadísticas de ingresos no cambian.
- **Reloj inyectable (`Clock`)**: las reglas que dependen de la hora actual se prueban con una fecha fija.
- **Las pistas no se borran, se desactivan**: así se conservan el historial de reservas y las estadísticas.
- **Errores estándar (RFC 9457)**: todas las respuestas de error tienen el mismo formato, con mensajes en español listos para mostrarse en la web y la app.
