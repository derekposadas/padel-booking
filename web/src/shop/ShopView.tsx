// Tienda del club: visor 3D del producto elegido, catálogo con miniaturas 3D, carrito y compra.
// Se usa en la página /tienda y en la ventana que se abre al pulsar la tienda en la maqueta.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Minus, Package, Plus, Search, ShoppingBag, Store, Trash2 } from 'lucide-react'
import { Component, lazy, type ReactNode, Suspense, useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api/api'
import type { Product, ProductCategory } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Spinner } from '../components/Feedback'
import { useToast } from '../components/Toast'
import { formatMoney } from '../lib/format'
import { hasWebGL } from '../lib/webgl'
import { MAX_UNITS, useCart } from './cart'
import type { ModelSpec } from './productModels'

const ProductViewer = lazy(() => import('./ProductViewer'))

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  PALA: 'Pala',
  PELOTAS: 'Pelotas',
  PALETERO: 'Paletero',
  ACCESORIO: 'Accesorio',
}

const CATEGORY_ORDER: ProductCategory[] = ['PALA', 'PELOTAS', 'PALETERO', 'ACCESORIO']
const CATEGORY_FILTERS: Record<ProductCategory, string> = {
  PALA: 'Palas',
  PELOTAS: 'Pelotas',
  PALETERO: 'Paleteros',
  ACCESORIO: 'Accesorios',
}

/** "Muñequeras" → "munequeras": para buscar sin preocuparse de acentos ni mayúsculas. */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

const specOf = (p: Product): ModelSpec => ({
  model: p.model,
  color: p.color,
  accent: p.accent,
  variant: p.variant,
  brand: p.brand,
  name: p.name,
})

export function ShopView() {
  const products = useQuery({ queryKey: ['shop-products'], queryFn: api.shop.products })

  if (products.isPending) return <Spinner label="Abriendo la tienda" />
  // El catálogo es público: si no carga (servidor dormido, actualizándose…) se dice sin más,
  // nunca con mensajes de sesión. El aviso de iniciar sesión solo está en el botón de comprar.
  if (products.isError) return <ShopUnavailable onRetry={() => products.refetch()} />
  if (products.data.length === 0) return <p className="muted">La tienda no tiene productos ahora mismo.</p>
  return <Shop products={products.data} />
}

function Shop({ products }: { products: Product[] }) {
  const [selectedId, setSelectedId] = useState(products[0].id)
  const selected = products.find((p) => p.id === selectedId) ?? products[0]
  const spec = useMemo(() => specOf(selected), [selected])
  const thumbnails = useThumbnails(products)
  const { cart, add, setQuantity, clear } = useCart()
  const inCart = cart[selected.id] ?? 0

  // Filtros del catálogo: texto (nombre o marca, sin distinguir mayúsculas ni acentos) y categoría
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<ProductCategory | null>(null)
  const categories = useMemo(
    () => CATEGORY_ORDER.filter((c) => products.some((p) => p.category === c)),
    [products],
  )
  const visible = useMemo(() => {
    const words = normalize(query).split(/\s+/).filter(Boolean)
    return products.filter((p) => {
      if (category && p.category !== category) return false
      const text = normalize(`${p.name} ${p.brand ?? ''}`)
      return words.every((w) => text.includes(w))
    })
  }, [products, query, category])

  return (
    <div className="shop">
      <section className="shop-showcase" aria-label="Producto seleccionado">
        <div className="shop-stage">
          {hasWebGL() ? (
            <ViewerBoundary fallback={<Swatch color={selected.color} large />}>
              <Suspense fallback={<Spinner label="Cargando el modelo 3D" />}>
                <ProductViewer spec={spec} label={`Modelo 3D de ${selected.name}`} />
              </Suspense>
            </ViewerBoundary>
          ) : (
            <Swatch color={selected.color} large />
          )}
          <span className="shop-stage-hint">Arrastra para girar · rueda para acercar</span>
        </div>
        <div className="shop-details">
          <span className="badge badge-neutral">
            {CATEGORY_LABELS[selected.category]}
            {selected.brand && selected.category === 'PALA' && ` · ${selected.brand}`}
          </span>
          <h2>{selected.name}</h2>
          {selected.description && <p className="muted">{selected.description}</p>}
          <div className="shop-buy-row">
            <strong className="shop-price">{formatMoney(selected.price)}</strong>
            <span className={`shop-stock ${selected.stock === 0 ? 'is-out' : ''}`}>
              {selected.stock === 0 ? 'Agotado' : selected.stock <= 5 ? `¡Quedan ${selected.stock}!` : 'En stock'}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={selected.stock === 0 || inCart >= Math.min(selected.stock, MAX_UNITS)}
            onClick={() => add(selected.id)}
          >
            <Plus size={16} /> Añadir al carrito{inCart > 0 && ` (${inCart})`}
          </button>
        </div>
      </section>

      <section className="shop-catalog" aria-label="Catálogo">
        <div className="shop-filters">
          <label className="shop-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder="Buscar por nombre o marca"
              aria-label="Buscar productos"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="shop-categories" role="group" aria-label="Categoría">
            {[null, ...categories].map((c) => (
              <button
                key={c ?? 'all'}
                type="button"
                className={`zone-chip ${category === c ? 'active' : ''}`}
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
              >
                {c ? CATEGORY_FILTERS[c] : 'Todas'}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="shop-no-results">
            <p className="muted">No hay productos que coincidan con la búsqueda.</p>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setQuery('')
                setCategory(null)
              }}
            >
              Quitar filtros
            </button>
          </div>
        ) : (
          <div className="shop-grid">
            {visible.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`shop-card ${p.id === selected.id ? 'active' : ''}`}
                aria-pressed={p.id === selected.id}
                onClick={() => setSelectedId(p.id)}
              >
                {thumbnails.get(p.id) ? <img src={thumbnails.get(p.id)} alt="" /> : <Swatch color={p.color} />}
                <span className="shop-card-name">{p.name}</span>
                <span className="shop-card-price">{p.stock === 0 ? 'Agotado' : formatMoney(p.price)}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <CartPanel products={products} cart={cart} setQuantity={setQuantity} clear={clear} />
    </div>
  )
}

function CartPanel({
  products,
  cart,
  setQuantity,
  clear,
}: {
  products: Product[]
  cart: Record<number, number>
  setQuantity: (id: number, quantity: number) => void
  clear: () => void
}) {
  const { user } = useAuth()
  const location = useLocation()
  const toast = useToast()
  const queryClient = useQueryClient()
  // Solo cuentan los productos que siguen a la venta
  const lines = products.filter((p) => cart[p.id]).map((p) => ({ product: p, quantity: cart[p.id] }))
  const total = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0)

  const buy = useMutation({
    mutationFn: () => api.shop.buy(lines.map((l) => ({ productId: l.product.id, quantity: l.quantity }))),
    onSuccess: (order) => {
      toast(`¡Compra hecha! Pedido nº ${order.id}: recógelo y págalo en recepción`)
      clear()
      queryClient.invalidateQueries({ queryKey: ['shop-products'] })
      queryClient.invalidateQueries({ queryKey: ['shop-orders'] })
    },
    // Si alguien se ha llevado las últimas unidades, se actualiza el stock que se ve
    onError: () => queryClient.invalidateQueries({ queryKey: ['shop-products'] }),
  })

  return (
    <aside className="shop-cart" aria-label="Carrito">
      <h3>
        <ShoppingBag size={18} /> Carrito
      </h3>
      {lines.length === 0 ? (
        <p className="muted">Todavía no has añadido nada.</p>
      ) : (
        <ul className="cart-lines">
          {lines.map(({ product, quantity }) => (
            <li key={product.id}>
              <span className="cart-name">{product.name}</span>
              <div className="stepper" role="group" aria-label={`Cantidad de ${product.name}`}>
                <button type="button" aria-label="Quitar uno" onClick={() => setQuantity(product.id, quantity - 1)}>
                  {quantity === 1 ? <Trash2 size={14} /> : <Minus size={14} />}
                </button>
                <span aria-live="polite">{quantity}</span>
                <button
                  type="button"
                  aria-label="Añadir uno"
                  disabled={quantity >= Math.min(product.stock, MAX_UNITS)}
                  onClick={() => setQuantity(product.id, quantity + 1)}
                >
                  <Plus size={14} />
                </button>
              </div>
              <span className="cart-subtotal">{formatMoney(product.price * quantity)}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="cart-total">
        <span>Total</span>
        <strong>{formatMoney(total)}</strong>
      </div>
      {user ? (
        <button
          type="button"
          className="btn btn-primary btn-block"
          disabled={lines.length === 0 || buy.isPending}
          onClick={() => buy.mutate()}
        >
          {buy.isPending ? 'Comprando…' : `Comprar por ${formatMoney(total)}`}
        </button>
      ) : (
        <Link to="/login" state={{ from: location.pathname }} className="btn btn-primary btn-block">
          Inicia sesión para comprar
        </Link>
      )}
      {buy.isError && (
        <p className="form-error" role="alert">
          {buy.error.message}
        </p>
      )}
      <p className="muted cart-note">
        <Store size={14} /> Pagas y recoges el pedido en recepción.
      </p>
      {user && <MyOrders />}
    </aside>
  )
}

function MyOrders() {
  const orders = useQuery({ queryKey: ['shop-orders'], queryFn: api.shop.myOrders })
  if (!orders.data || orders.data.length === 0) return null
  return (
    <div className="my-orders">
      <h4>
        <Package size={15} /> Tus compras
      </h4>
      <ul>
        {orders.data.slice(0, 5).map((o) => (
          <li key={o.id}>
            <span>
              Pedido nº {o.id} · {o.items.map((i) => `${i.quantity}× ${i.productName}`).join(', ')}
            </span>
            <strong>{formatMoney(o.total)}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ShopUnavailable({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="state" role="status">
      <Store size={24} className="muted" />
      <p className="state-title">La tienda no se ha podido cargar</p>
      <p className="muted">Puede que el servidor se esté despertando. Vuelve a intentarlo en unos segundos.</p>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  )
}

function Swatch({ color, large = false }: { color: string; large?: boolean }) {
  return <span className={`shop-swatch ${large ? 'large' : ''}`} style={{ background: color }} aria-hidden="true" />
}

/** Miniaturas 3D del catálogo (se generan en segundo plano; mientras, se ve el color). */
function useThumbnails(products: Product[]) {
  const [images, setImages] = useState(new Map<number, string>())
  useEffect(() => {
    if (!hasWebGL()) return
    let cancelled = false
    import('./productThumbnails')
      .then(({ renderThumbnails, thumbnailKey }) => {
        const byKey = renderThumbnails(products.map(specOf))
        if (cancelled) return
        const next = new Map<number, string>()
        for (const p of products) {
          const url = byKey.get(thumbnailKey(specOf(p)))
          if (url) next.set(p.id, url)
        }
        setImages(next)
      })
      .catch(() => {
        // Sin WebGL se quedan las muestras de color
      })
    return () => {
      cancelled = true
    }
  }, [products])
  return images
}

/** Si el visor 3D falla (sin WebGL), se enseña una muestra del color del producto. */
class ViewerBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
