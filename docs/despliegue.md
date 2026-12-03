# Despliegue

Todo con planes gratuitos:

| Pieza | Servicio | Por qué |
|---|---|---|
| Base de datos | [Neon](https://neon.tech) | PostgreSQL gratis que no caduca |
| API | [Render](https://render.com) | Ejecuta el `Dockerfile` del backend tal cual |
| Web | [Vercel](https://vercel.com) | Compila la web de Vite y la sirve con HTTPS |

```mermaid
flowchart LR
    U[Navegador / App] --> V[Vercel<br/>web]
    U --> R[Render<br/>API]
    V -. VITE_API_URL .-> R
    R --> N[(Neon<br/>PostgreSQL)]
```

> El plan gratuito de Render duerme la API tras 15 minutos sin uso. La primera petición después tarda alrededor de un minuto en responder; las siguientes van normal.

## 1. Base de datos en Neon

1. Crea un proyecto en Neon. Elige una región de Europa, por ejemplo *AWS Europe Central 1 (Frankfurt)*.
2. Pulsa **Connect**, desactiva **Connection pooling** y copia los datos de conexión. Tienen esta forma:

   ```
   postgresql://neondb_owner:CONTRASEÑA@ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```

3. Sepáralos en las tres variables que usa la API:

   | Variable | Valor |
   |---|---|
   | `DB_URL` | `jdbc:postgresql://ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require` |
   | `DB_USERNAME` | `neondb_owner` |
   | `DB_PASSWORD` | la contraseña |

   Fíjate en que `DB_URL` empieza por `jdbc:postgresql://` y no lleva el usuario ni la contraseña.

## 2. API en Render

1. Entra en Render con tu cuenta de GitHub y dale acceso al repositorio `padel-booking`.
2. **New → Blueprint** y elige el repositorio. Render lee [`render.yaml`](../render.yaml) y prepara el servicio `padel-booking-api`.
3. Rellena las variables que pide:

   | Variable | Valor |
   |---|---|
   | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Las del paso anterior |
   | `ADMIN_PASSWORD` | Una contraseña segura para `admin@padelbooking.local` |
   | `CORS_ALLOWED_ORIGINS` | De momento `https://padel-booking.vercel.app`; la corriges en el paso 4 |

   `JWT_SECRET` se genera solo y `DEMO_DATA=true` crea jugadores y reservas de ejemplo la primera vez.
4. Espera a que termine el primer despliegue (unos minutos) y comprueba:
   - `https://TU-API.onrender.com/actuator/health` responde `{"status":"UP"}`
   - `https://TU-API.onrender.com/swagger-ui.html` muestra la documentación

## 3. Web en Vercel

1. En Vercel: **Add New → Project** e importa el repositorio `padel-booking` (si no aparece, dale acceso a Vercel desde *Adjust GitHub App Permissions*).
2. Configura el proyecto:

   | Opción | Valor |
   |---|---|
   | Root Directory | `web` |
   | Framework Preset | Vite (lo detecta solo) |
   | Environment Variables | `VITE_API_URL` = `https://TU-API.onrender.com` (sin barra final) |

3. **Deploy**. [`web/vercel.json`](../web/vercel.json) hace que las rutas como `/mis-reservas` funcionen al recargar la página.

## 4. Conectar las dos partes

1. Copia el dominio que te ha dado Vercel (por ejemplo `https://padel-booking-xxxx.vercel.app`).
2. En Render, cambia `CORS_ALLOWED_ORIGINS` a ese dominio exacto (sin barra final). Si quieres varios, sepáralos con comas. Render vuelve a desplegar solo.
3. Abre la web, entra con `jugador@padelbooking.local` / `jugador1234` y reserva un turno.

Si cambias `VITE_API_URL` en Vercel, haz **Redeploy**: la URL se incluye en la web al compilarla.

## App Android contra la API publicada

```bash
cd mobile && ./gradlew assembleDebug -PapiUrl=https://TU-API.onrender.com/
```

Como la API va por HTTPS, no hace falta tocar la configuración de red de la app.
