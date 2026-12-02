import { Link } from 'react-router-dom'
import { ChevronRight, AlertTriangle } from 'lucide-react'
import { stockLabel } from '../../components/Navbar.jsx'

const MAX_SHOWN = 5

// Barang dengan stok <= stok minimum (low_stock_products dari /api/dashboard)
export default function LowStockCard({ count = 0, products = [] }) {
  if (count === 0) return null

  return (
    <section className="card lowstock" aria-labelledby="low-title">
      <div className="kasbon-head">
        <h3 id="low-title">Stok Menipis</h3>
        <span className="badge late">
          <AlertTriangle size={9} /> {count} barang
        </span>
      </div>
      {products.slice(0, MAX_SHOWN).map((p) => (
        <div className="row stock-row" key={p.id}>
          <strong>{p.name}</strong>
          <span className="stock-left">Sisa {stockLabel(p) || '-'}</span>
          {p.min_stock != null && <span className="stock-min">Min. {p.min_stock}</span>}
        </div>
      ))}
      {count > MAX_SHOWN && (
        <div className="more">
          <Link to="/barang">
            +{count - MAX_SHOWN} barang lainnya <ChevronRight size={12} />
          </Link>
        </div>
      )}
    </section>
  )
}
