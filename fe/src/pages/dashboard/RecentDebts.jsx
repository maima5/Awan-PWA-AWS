import { Link } from 'react-router-dom'
import { Wallet, ChevronRight } from 'lucide-react'
import { rupiah } from '../../utils/format.js'
import { formatTanggal, debtStatus } from './format.js'

function DebtRow({ debt, today }) {
  const st = debtStatus(debt.display_status)
  const tanggal =
    debt.date === today ? 'Hari ini' : formatTanggal(debt.date, { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <div className="row">
      <div className="who">
        <strong>{debt.customer_name ?? 'Pelanggan dihapus'}</strong>
        <small>{tanggal}</small>
      </div>
      <div className="note">Kasbon pelanggan</div>
      <div className="amount">{rupiah(debt.amount)}</div>
      <div className="status">
        <span className={`badge ${st.cls}`}>{st.label}</span>
      </div>
    </div>
  )
}

// 5 kasbon terbaru (recent_debts dari /api/dashboard)
export default function RecentDebts({ debts = [], today }) {
  return (
    <section className="card kasbon" aria-labelledby="kasbon-title">
      <div className="kasbon-head">
        <h3 id="kasbon-title">Kasbon Terbaru</h3>
        <Wallet size={14} className="ico orange" />
      </div>

      {debts.length === 0 ? (
        <div className="empty">Belum ada kasbon tercatat.</div>
      ) : (
        debts.map((d) => <DebtRow key={d.id} debt={d} today={today} />)
      )}

      <div className="kasbon-foot">
        <Link to="/kasbon">
          Lihat semua kasbon <ChevronRight size={12} />
        </Link>
      </div>
    </section>
  )
}
