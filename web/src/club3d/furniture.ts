// Mobiliario del club (sillas, mesas, taburetes, bancos, taquillas y botellas). Cada pieza se
// construye juntando cajas y cilindros en una sola geometría, así una silla es un único objeto
// para la tarjeta gráfica aunque tenga asiento, respaldo y cuatro patas.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function box(w: number, h: number, d: number, x: number, y: number, z: number) {
  return new THREE.BoxGeometry(w, h, d).translate(x, y, z)
}

function cylinder(rTop: number, rBottom: number, h: number, x: number, y: number, z: number, segments = 16) {
  return new THREE.CylinderGeometry(rTop, rBottom, h, segments).translate(x, y, z)
}

function merge(parts: THREE.BufferGeometry[]) {
  // Las cajas y los cilindros no comparten índices, así que se pasan todos a no indexados
  const geometry = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!
  parts.forEach((p) => p.dispose())
  return geometry
}

const cache = new Map<string, THREE.BufferGeometry>()
function cached(key: string, make: () => THREE.BufferGeometry) {
  let geometry = cache.get(key)
  if (!geometry) {
    geometry = make()
    cache.set(key, geometry)
  }
  return geometry
}

export const furniture = {
  /** Silla de cafetería mirando hacia +Z (el respaldo queda detrás, en −Z). */
  chairFrame: () =>
    cached('chair-frame', () =>
      merge([
        ...[-0.18, 0.18].flatMap((x) => [-0.18, 0.18].map((z) => box(0.035, 0.45, 0.035, x, 0.225, z))),
        box(0.035, 0.45, 0.035, -0.18, 0.67, -0.19),
        box(0.035, 0.45, 0.035, 0.18, 0.67, -0.19),
      ]),
    ),
  chairSeat: () =>
    cached('chair-seat', () => merge([box(0.44, 0.05, 0.42, 0, 0.47, 0), box(0.44, 0.24, 0.04, 0, 0.78, -0.2)])),
  /** Mesa redonda de cafetería. */
  tableTop: () => cached('table-top', () => cylinder(0.4, 0.4, 0.04, 0, 0.74, 0, 28)),
  tableBase: () =>
    cached('table-base', () => merge([cylinder(0.04, 0.04, 0.72, 0, 0.36, 0, 10), cylinder(0.26, 0.28, 0.03, 0, 0.015, 0, 20)])),
  /** Taburete alto de barra. */
  stool: () =>
    cached('stool', () =>
      merge([cylinder(0.19, 0.19, 0.06, 0, 0.76, 0, 18), cylinder(0.03, 0.03, 0.74, 0, 0.37, 0, 8), cylinder(0.2, 0.22, 0.03, 0, 0.015, 0, 18), cylinder(0.16, 0.16, 0.02, 0, 0.32, 0, 18)]),
    ),
  /** Banco de vestuario o de espera, a lo largo de X. */
  bench: (length: number) =>
    cached(`bench-${length}`, () =>
      merge([box(length, 0.06, 0.4, 0, 0.45, 0), box(0.05, 0.42, 0.34, -length / 2 + 0.15, 0.21, 0), box(0.05, 0.42, 0.34, length / 2 - 0.15, 0.21, 0)]),
    ),
  /** Bloque de taquillas (frente hacia +Z) con las puertas marcadas. */
  lockers: (count: number) =>
    cached(`lockers-${count}`, () => {
      const width = 0.4
      const parts = [box(count * width, 1.9, 0.5, 0, 0.95, 0)]
      for (let i = 0; i < count; i++) {
        const x = -((count - 1) * width) / 2 + i * width
        parts.push(box(width - 0.04, 0.88, 0.02, x, 1.42, 0.26), box(width - 0.04, 0.88, 0.02, x, 0.48, 0.26))
      }
      return merge(parts)
    }),
  /** Maceta con planta. */
  pot: () => cached('pot', () => cylinder(0.28, 0.22, 0.5, 0, 0.25, 0, 14)),
  plant: () =>
    cached('plant', () => merge([new THREE.IcosahedronGeometry(0.45, 0).translate(0, 0.9, 0), new THREE.IcosahedronGeometry(0.32, 0).translate(0.15, 1.3, 0.05)])),
  /** Carrocería de un coche (morro hacia +X). */
  carBody: () => cached('car-body', () => merge([box(4.2, 0.7, 1.8, 0, 0.6, 0), box(2.3, 0.56, 1.6, -0.2, 1.2, 0)])),
  /** Lunas del coche: un poco más anchas que la cabina para que se vean por los lados. */
  carGlass: () => cached('car-glass', () => merge([box(2.32, 0.4, 1.62, -0.2, 1.19, 0)])),
  carWheels: () =>
    cached('car-wheels', () =>
      merge(
        [-1.35, 1.35].flatMap((x) =>
          [-0.82, 0.82].map((z) => new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14).rotateX(Math.PI / 2).translate(x, 0.34, z)),
        ),
      ),
    ),
  /** Árbol de copa redonda (tronco + copa facetada). */
  treeTrunk: () => cached('tree-trunk', () => cylinder(0.16, 0.24, 2.6, 0, 1.3, 0, 7)),
  treeCrown: () =>
    cached('tree-crown', () =>
      merge([
        new THREE.IcosahedronGeometry(1.9, 1).translate(0, 4, 0),
        new THREE.IcosahedronGeometry(1.4, 1).translate(0.9, 4.9, 0.3),
        new THREE.IcosahedronGeometry(1.3, 1).translate(-0.8, 4.7, -0.4),
      ]),
    ),
  /** Farola: báculo con brazo y luminaria (el brazo apunta a +X). */
  lampPost: () => cached('lamp-post', () => merge([cylinder(0.07, 0.1, 7, 0, 3.5, 0, 8), box(1.4, 0.08, 0.08, 0.7, 7, 0)])),
  lampHead: () => cached('lamp-head', () => box(0.7, 0.12, 0.32, 1.35, 6.92, 0)),
  /** Botella de 1 m de alto y 1 m de diámetro: cada copia se escala a su tamaño. */
  bottle: () =>
    cached('bottle', () => merge([cylinder(0.5, 0.5, 0.75, 0, 0.375 - 0.5, 0, 10), cylinder(0.18, 0.5, 0.25, 0, 0.875 - 0.5, 0, 10)])),
}
