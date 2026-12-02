import { Link } from 'react-router-dom'
import { Wallet, ChevronRight } from 'lucide-react'
import { Badge, Card, ICON_SM } from '../../components/ui/index.js'
import { rupiah } from '../../utils/format.js'
import { formatTanggal, debtStatus } from './format.js'

function DebtRow({ debt, today }) {
  const st = debtStatus(debt.display_status)
  const tanggal =
    debt.date === today ? 'Hari ini' : formatTanggal(debt.date, { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <div className="list-row">
      <div className="who">
        <strong>{debt.customer_name ?? 'Pelanggan dihapus'}</strong>
        <small>{tanggal}</small>
      </div>
      <div className="what">{debt.items_summary || 'Kasbon pelanggan'}</div>
      <div className="amount">{rupiah(debt.amount)}</div>
      <div className="status"><Badge tone={st.tone} width="sm">{st.label}</Badge></div>
    </div>
  )
}

// 5 kasbon terbaru (recent_debts dari /api/dashboard)
export default function RecentDebts({ debts = [], today }) {
  return (
    <Card title="Kasbon Terbaru" icon={Wallet} clip>
      {debts.length === 0 ? (
        <div className="empty-state">Belum ada kasbon tercatat.</div>
      ) : (
        debts.map((d) => <DebtRow key={d.id} debt={d} today={today} />)
      )}
      <div className="card-link">
        <Link to="/kasbon">Lihat semua kasbon <ChevronRight size={ICON_SM} /></Link>
      </div>
    </Card>
  )
}
