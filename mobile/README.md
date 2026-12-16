# Padel Booking · Android

App para **jugadores**: ver los turnos libres de cada pista, reservar, consultar sus partidos y cancelarlos, y comprar en la **tienda del club** (la pestaña «Tienda» solo aparece con la sesión iniciada; el pedido se paga y se recoge en recepción). La gestión del club se hace desde la [web](../web).

<p>
  <img src="../docs/capturas/movil_reservar_oscuro.png" width="240" alt="Reservar pista (modo oscuro)">
  <img src="../docs/capturas/movil_mis_reservas_oscuro.png" width="240" alt="Mis reservas">
  <img src="../docs/capturas/movil_reservar_claro.png" width="240" alt="Reservar pista (modo claro)">
  <img src="../docs/capturas/movil_tienda_oscuro.png" width="240" alt="Tienda del club">
</p>

Las capturas se generan en los tests con Roborazzi (`./gradlew recordRoborazziDebug`), sin emulador.

Las fotos de los productos de la tienda (`res/drawable-nodpi/product_*.webp`) salen de los mismos modelos 3D de la web, así que se ven igual en los dos sitios. Se regeneran con `node scripts/render-product-images.mjs` desde `web/` (necesita Playwright con Chromium).

## Tecnologías

| Área | Tecnología |
|---|---|
| Lenguaje | Kotlin |
| Interfaz | Jetpack Compose + Material 3 (tema propio "pista nocturna", claro y oscuro) |
| Arquitectura | MVVM: pantallas Compose → ViewModel con `StateFlow` → repositorio → API |
| Red | Retrofit + OkHttp + kotlinx.serialization |
| Sesión | DataStore (el token JWT se guarda en el dispositivo y se añade a cada petición) |
| Navegación | Navigation Compose con barra inferior |
| Tests | JUnit + kotlinx-coroutines-test (ViewModels con repositorios falsos, formato y errores) |

## Probarla sin instalar nada

Se puede usar desde el navegador en [Appetize](https://appetize.io/app/b_yjpfupxwa5bk3am6lrzqsr6chu), sin móvil Android ni emulador.

## Instalar en el móvil

Descarga el [APK de la última versión](https://github.com/derekposadas/padel-booking/releases/latest/download/padel-booking.apk) desde el móvil y ábrelo (Android 8.0 o superior). Ya viene conectado a la API publicada.

Para publicar una versión nueva, sube una etiqueta o lanza a mano el workflow **Release Android** desde la pestaña *Actions* (*Run workflow*, indicando la versión). Compila el APK y crea la Release.

```bash
git tag v1.0.1 && git push origin v1.0.1
```

## Arrancar en local

1. Arranca la API (ver [`backend/`](../backend)) con `DEMO_DATA=true` para tener datos.
2. Abre la carpeta `mobile/` con **Android Studio** y ejecuta la app en un emulador.

Por defecto la app llama a `http://10.0.2.2:8080/`, que desde el emulador de Android es el `localhost` de tu ordenador. Para un móvil físico en la misma red, o una API publicada, compila indicando la URL:

```bash
./gradlew assembleDebug -PapiUrl=http://192.168.1.20:8080/
```

Si usas HTTP sin cifrar con una IP distinta de `10.0.2.2`, añádela a `app/src/main/res/xml/network_security_config.xml`.

Cuenta de prueba: `jugador@padelbooking.local` / `jugador1234` (la pantalla de inicio de sesión tiene un botón para rellenarla).

## Comandos

| Comando | Qué hace |
|---|---|
| `./gradlew testDebugUnitTest` | Tests unitarios |
| `./gradlew assembleDebug` | Genera el APK en `app/build/outputs/apk/debug/` |

Cada push genera el APK en GitHub Actions; se puede descargar desde la pestaña *Actions* del repositorio.

## Estructura

```
app/src/main/java/com/derekposadas/padelbooking/
├── AppContainer.kt   Dependencias (Retrofit, sesión, repositorios)
├── data/
│   ├── remote/       Modelos de la API, endpoints y traducción de errores
│   ├── repository/   Interfaces y su implementación contra la API
│   └── session/      Token y usuario guardados con DataStore
├── ui/
│   ├── auth/         Inicio de sesión y registro
│   ├── book/         Turnos por día y pista, y confirmación de reserva
│   ├── bookings/     Próximas reservas, historial y cancelación
│   ├── shop/         Tienda: catálogo con dibujo de cada producto, carrito y compra
│   ├── account/      Perfil y cierre de sesión
│   ├── common/       Componentes reutilizables
│   └── theme/        Colores, tipografía y formas
└── util/             Formato de fechas y precios en español
```
