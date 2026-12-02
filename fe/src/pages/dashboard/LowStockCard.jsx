import { Link } from 'react-router-dom'
import { ChevronRight, AlertTriangle, PackageX } from 'lucide-react'
import { Badge, Card, ICON_SM } from '../../components/ui/index.js'
import { stockLabel } from '../../components/Navbar.jsx'

const MAX_SHOWN = 5

// Barang dengan stok <= stok minimum (low_stock_products dari /api/dashboard)
export default function LowStockCard({ count = 0, products = [] }) {
  if (count === 0) return null

  return (
    <Card title="Stok Menipis" icon={PackageX} clip actions={<Badge tone="warn" width="sm" icon={AlertTriangle}>{count} barang</Badge>}>
      {products.slice(0, MAX_SHOWN).map((p) => (
        <div className="list-row stock-row" key={p.id}>
          <strong>{p.name}</strong>
          <span className="stock-left">Sisa {stockLabel(p) || '-'}</span>
          {p.min_stock != null && <span className="stock-min">Min. {p.min_stock}</span>}
        </div>
      ))}
      {count > MAX_SHOWN && (
        <div className="card-link">
          <Link to="/barang">+{count - MAX_SHOWN} barang lainnya <ChevronRight size={ICON_SM} /></Link>
        </div>
      )}
    </Card>
  )
}
