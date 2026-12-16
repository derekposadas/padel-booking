// Genera las fotos de los productos de la tienda para la app Android a partir de los mismos
// modelos 3D que usa la web (src/shop/productModels.ts), para que se vean igual en los dos sitios.
//
// Uso (desde web/):  node scripts/render-product-images.mjs
// Necesita Playwright con Chromium (npx playwright install chromium) y deja:
//   ../mobile/app/src/main/res/drawable-nodpi/product_*.webp
//   ../mobile/app/src/main/java/com/derekposadas/padelbooking/ui/shop/ProductImages.kt
//
// El catálogo es el de las migraciones V6 y V7. Si se añaden productos, se añaden aquí y se vuelve
// a lanzar; mientras tanto, la app dibuja los que no tengan foto.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const CATALOG = [
  { name: 'Bullpadel Vertex 04', brand: 'Bullpadel', model: 'PADDLE', color: '#16181c', accent: '#e8d21d', variant: 'DIAMOND' },
  { name: 'Adidas Metalbone 3.3', brand: 'Adidas', model: 'PADDLE', color: '#141414', accent: '#e5302d', variant: 'DIAMOND' },
  { name: 'Nox AT10 Genius 18K', brand: 'Nox', model: 'PADDLE', color: '#111317', accent: '#f2b705', variant: 'TEARDROP' },
  { name: 'Head Delta Pro', brand: 'Head', model: 'PADDLE', color: '#1b1f24', accent: '#1aa6b7', variant: 'TEARDROP' },
  { name: 'Nox ML10 Pro Cup', brand: 'Nox', model: 'PADDLE', color: '#202326', accent: '#c8102e', variant: 'ROUND' },
  { name: 'Babolat Contact', brand: 'Babolat', model: 'PADDLE', color: '#f4f6f8', accent: '#1f5fbf', variant: 'ROUND' },
  { name: 'Bote de 3 pelotas', brand: 'Padel Booking', model: 'BALLS', color: '#e4f04a', accent: '#15181d', variant: null },
  { name: 'Paletero del club', brand: 'Padel Booking', model: 'BAG', color: '#15181d', accent: '#15181d', variant: null },
  { name: 'Overgrip (pack de 3)', brand: 'Padel Booking', model: 'GRIP', color: '#f4f6f8', accent: '#15181d', variant: null },
  { name: 'Muñequeras (pareja)', brand: 'Padel Booking', model: 'WRISTBAND', color: '#d4f53c', accent: '#15181d', variant: null },
]
// Se dibuja a más resolución porque luego se recorta el margen
const SIZE = 768

/** "Muñequeras (pareja)" → "munequeras_pareja" (lo mismo hace la app para buscar la foto). */
export const slug = (name) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')

const web = join(dirname(fileURLToPath(import.meta.url)), '..')
const mobile = join(web, '..', 'mobile', 'app', 'src', 'main')
const drawables = join(mobile, 'res', 'drawable-nodpi')
const kotlin = join(mobile, 'java', 'com', 'derekposadas', 'padelbooking', 'ui', 'shop', 'ProductImages.kt')

let chromium
try {
  ;({ chromium } = await import('playwright'))
} catch {
  try {
    // Playwright instalado de forma global (NODE_PATH): import() no lo ve, require() sí
    ;({ chromium } = createRequire(import.meta.url)('playwright'))
  } catch {
    console.error('Hace falta Playwright: npm i -D playwright && npx playwright install chromium')
    process.exit(1)
  }
}

const server = await createServer({ root: web, logLevel: 'error', server: { port: 0 } })
await server.listen()
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  // Solo hace falta el código de la tienda: la página no necesita la API
  await page.route('**/api/**', (route) => route.abort())
  await page.goto(url)
  const images = await page.evaluate(
    async ({ catalog, size }) => {
      const { renderThumbnails, thumbnailKey } = await import('/src/shop/productThumbnails.ts')
      const rendered = renderThumbnails(catalog, size)
      // Recorta el margen vacío (para que el producto llene la foto) y pasa a WebP con
      // transparencia, que pesa mucho menos dentro del APK
      const toWebp = (src) =>
        new Promise((resolve) => {
          const img = new Image()
          img.onload = () => {
            const source = document.createElement('canvas')
            source.width = source.height = size
            const ctx = source.getContext('2d')
            ctx.drawImage(img, 0, 0)
            const { data } = ctx.getImageData(0, 0, size, size)
            let [minX, minY, maxX, maxY] = [size, size, 0, 0]
            for (let y = 0; y < size; y++) {
              for (let x = 0; x < size; x++) {
                if (data[(y * size + x) * 4 + 3] > 8) {
                  minX = Math.min(minX, x)
                  maxX = Math.max(maxX, x)
                  minY = Math.min(minY, y)
                  maxY = Math.max(maxY, y)
                }
              }
            }
            const side = Math.max(maxX - minX, maxY - minY) * 1.08
            const cx = (minX + maxX) / 2
            const cy = (minY + maxY) / 2
            const canvas = document.createElement('canvas')
            canvas.width = canvas.height = size
            canvas.getContext('2d').drawImage(source, cx - side / 2, cy - side / 2, side, side, 0, 0, size, size)
            resolve(canvas.toDataURL('image/webp', 0.9))
          }
          img.src = src
        })
      return Promise.all(catalog.map(async (spec) => [spec.name, await toWebp(rendered.get(thumbnailKey(spec)))]))
    },
    { catalog: CATALOG, size: SIZE },
  )

  mkdirSync(drawables, { recursive: true })
  for (const file of readdirSync(drawables)) if (file.startsWith('product_')) rmSync(join(drawables, file))
  for (const [name, dataUrl] of images) {
    writeFileSync(join(drawables, `product_${slug(name)}.webp`), Buffer.from(dataUrl.split(',')[1], 'base64'))
  }

  const entries = images.map(([name]) => `    "${slug(name)}" to R.drawable.product_${slug(name)},`).join('\n')
  writeFileSync(
    kotlin,
    `package com.derekposadas.padelbooking.ui.shop

import com.derekposadas.padelbooking.R

// Archivo generado por web/scripts/render-product-images.mjs: no editar a mano.
// Fotos de los productos sacadas de los mismos modelos 3D de la web.

/** Nombre del producto en minúsculas, sin acentos y con "_" (igual que el script). */
internal fun productSlug(name: String): String =
    java.text.Normalizer.normalize(name, java.text.Normalizer.Form.NFD)
        .replace(Regex("\\\\p{M}+"), "")
        .lowercase()
        .replace(Regex("[^a-z0-9]+"), "_")
        .trim('_')

internal val productImages: Map<String, Int> = mapOf(
${entries}
)
`,
  )
  console.log(`${images.length} fotos generadas en ${drawables}`)
} finally {
  await browser.close()
  await server.close()
}
