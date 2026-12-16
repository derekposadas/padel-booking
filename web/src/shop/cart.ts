// Carrito de la tienda. Se guarda en el navegador (por comodidad del jugador: sobrevive a cerrar
// la tienda o recargar la página); si el almacenamiento está bloqueado, dura solo la visita.
import { useCallback, useEffect, useState } from 'react'

export type Cart = Record<number, number>

const KEY = 'padel.cart'
/** Máximo de unidades de un mismo producto por pedido (lo mismo que exige la API). */
export const MAX_UNITS = 10

function read(): Cart {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown
    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value as Record<string, unknown>)
          .map(([id, qty]) => [Number(id), Number(qty)] as const)
          .filter(([id, qty]) => Number.isInteger(id) && Number.isInteger(qty) && qty > 0),
      )
    }
  } catch {
    // Carrito ilegible o almacenamiento bloqueado: se empieza de cero
  }
  return {}
}

function write(cart: Cart) {
  try {
    localStorage.setItem(KEY, JSON.stringify(cart))
  } catch {
    // Sin almacenamiento el carrito dura solo esta visita
  }
}

export function useCart() {
  const [cart, setCart] = useState<Cart>(read)

  useEffect(() => write(cart), [cart])

  const setQuantity = useCallback((productId: number, quantity: number) => {
    setCart((current) => {
      const next = { ...current }
      const clamped = Math.min(Math.max(Math.round(quantity), 0), MAX_UNITS)
      if (clamped === 0) delete next[productId]
      else next[productId] = clamped
      return next
    })
  }, [])

  const add = useCallback(
    (productId: number) => setCart((current) => ({ ...current, [productId]: Math.min((current[productId] ?? 0) + 1, MAX_UNITS) })),
    [],
  )

  const clear = useCallback(() => setCart({}), [])

  return { cart, add, setQuantity, clear }
}
