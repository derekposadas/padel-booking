import { ShopView } from '../shop/ShopView'

export function ShopPage() {
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <span className="eyebrow">Tienda del club</span>
          <h1>Palas y accesorios</h1>
          <p className="muted">Gira cada producto en 3D, añádelo al carrito y recógelo en recepción.</p>
        </div>
      </header>
      <ShopView />
    </div>
  )
}
