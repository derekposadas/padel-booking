# Padel Booking

Sistema completo de reservas para un club de pádel: **API REST**, **panel web** y **app Android**, en un único repositorio.

Los jugadores consultan los turnos libres y reservan pista desde la web o el móvil. El club gestiona pistas, tarifas y reservas, y consulta estadísticas de ocupación e ingresos desde el panel de administración.

> Proyecto en desarrollo. Consulta el [diseño del sistema](docs/diseno.md) para ver el modelo de datos, las reglas de negocio y la API.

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
| [`web/`](web) | Web para jugadores y panel del club | React, TypeScript, Vite, React Router, TanStack Query |
| [`mobile/`](mobile) | App Android para jugadores | Kotlin, Jetpack Compose, MVVM, Retrofit, DataStore |
| [`docs/`](docs) | Diseño y decisiones técnicas | Mermaid |

## Arrancar en local

Necesitas **Docker**, **Java 21** y **Node 22+**. Para la app, **Android Studio**.

1. Copia la configuración de ejemplo:

   ```bash
   cp .env.example .env
   ```

2. Arranca la base de datos y la API:

   ```bash
   docker compose up -d --build
   ```

   La API queda en http://localhost:8080 y su documentación en http://localhost:8080/swagger-ui.html.

Cada carpeta tiene su propio README con las instrucciones para desarrollar esa parte.

## Autor

**Derek Posadas Saucedo** · [Portfolio](https://derekposadas.github.io) · [GitHub](https://github.com/derekposadas)
