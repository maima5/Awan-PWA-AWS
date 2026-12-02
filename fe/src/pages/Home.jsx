import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Package, Truck, Wallet, ChevronRight, History, AlertTriangle } from 'lucide-react'
import api from '../services/api.js'
import { Topbar, stockLabel } from '../components/Navbar.jsx'

/* ---------- Helper format ---------- */
const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID')

function rupiahRingkas(n) {
  const v = Number(n || 0)
  const f = (x) => x.toLocaleString('id-ID', { maximumFractionDigits: 1 })
  if (v >= 1_000_000) return `Rp${f(v / 1_000_000)} jt`
  if (v >= 1_000) return `Rp${f(v / 1_000)} rb`
  return `Rp${v}`
}

// 'YYYY-MM-DD' -> Date lokal (hindari geser zona waktu)
const parseDate = (s) => {
  const [y, m, d] = String(s).split('-').map(Number)
  return new Date(y, m - 1, d)
}
const formatTanggal = (s, opts) => parseDate(s).toLocaleDateString('id-ID', opts)

const formatJam = (iso) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }) + ' WIB'

// display_status dari backend -> label & kelas badge
function statusOf(raw) {
  const k = String(raw || '').toLowerCase()
  if (['paid', 'lunas'].includes(k)) return { label: 'Lunas', cls: 'paid' }
  if (['overdue', 'late', 'lewat_tempo'].includes(k)) return { label: 'Lewat Tempo', cls: 'late' }
  return { label: 'Belum Lunas', cls: 'pending' }
}

/* ---------- Komponen kecil ---------- */
function StatCard({ label, icon: Icon, tone, value, hint }) {
  return (
    <article className="card stat">
      <span className="label">{label}</span>
      <div className="stat-body">
        <Icon size={16} className={`ico ${tone}`} />
        <span className="value">{value}</span>
      </div>
      <span className="hint">{hint}</span>
    </article>
  )
}

function DebtRow({ debt, today }) {
  const st = statusOf(debt.display_status)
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

/* ---------- Halaman ---------- */
export default function Home() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Sesuaikan path dengan route backend untuk dashboard.controller.summary
      const res = await api.get('/api/dashboard')
      const body = res.data
      const payload = body?.data ?? body // dukung respons dibungkus { data } maupun polos
      if (!payload || typeof payload !== 'object' || payload.total_products === undefined) {
        throw new Error('shape')
      }
      setData(payload)
    } catch (err) {
      setError(
        err.message === 'shape'
          ? 'Respons backend tidak sesuai. Pastikan VITE_API_URL di file .env mengarah ke server backend dan path endpoint benar.'
          : 'Data dashboard belum bisa dimuat. Periksa koneksi dan server backend, lalu coba lagi.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, 60_000)
    window.addEventListener('online', load)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', load)
    }
  }, [load])

  return (
    <>
      <Topbar
        title="Dashboard"
        alertCount={data?.low_stock_count ?? 0}
        lowStock={data?.low_stock_products ?? []}
      />
      <div className="content">
        <div className="page-head">
          <h2>Ringkasan Operasional</h2>
          {data?.today && (
            <div className="date-chip">
              {formatTanggal(data.today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
          )}
        </div>

        {error && !data && (
          <div className="card empty" role="alert">
            {error}{' '}
            <button className="link-btn" onClick={load}>Coba lagi</button>
          </div>
        )}

        {loading && !data && <div className="card empty">Memuat data…</div>}

        {data && (
          <>
            <section className="stats" aria-label="Ringkasan">
              <StatCard
                label="Total Barang"
                icon={Package}
                tone="orange"
                value={data.total_products}
                hint={`Tersedia dalam ${data.total_categories} kategori`}
              />
              <StatCard
                label="Total Pemasok"
                icon={Truck}
                tone="green"
                value={data.total_suppliers}
                hint={`${data.active_suppliers} pemasok aktif`}
              />
              <StatCard
                label="Total Kasbon Belum Lunas"
                icon={Wallet}
                tone="orange"
                value={rupiahRingkas(data.total_unpaid)}
                hint={`Dari ${data.debtor_count} pelanggan`}
              />
            </section>

            <section className="card kasbon" aria-labelledby="kasbon-title">
              <div className="kasbon-head">
                <h3 id="kasbon-title">Kasbon Terbaru</h3>
                <Wallet size={14} className="ico orange" />
              </div>

              {(data.recent_debts ?? []).length === 0 ? (
                <div className="empty">Belum ada kasbon tercatat.</div>
              ) : (
                (data.recent_debts ?? []).map((d) => <DebtRow key={d.id} debt={d} today={data.today} />)
              )}

              <div className="kasbon-foot">
                <Link to="/debts">
                  Lihat semua kasbon <ChevronRight size={12} />
                </Link>
              </div>
            </section>

            {data.low_stock_count > 0 && (
              <section className="card lowstock" aria-labelledby="low-title">
                <div className="kasbon-head">
                  <h3 id="low-title">Stok Menipis</h3>
                  <span className="badge late">
                    <AlertTriangle size={9} /> {data.low_stock_count} barang
                  </span>
                </div>
                {(data.low_stock_products ?? []).slice(0, 5).map((p) => (
                  <div className="row stock-row" key={p.id}>
                    <strong>{p.name}</strong>
                    <span className="stock-left">Sisa {stockLabel(p) || '-'}</span>
                    {p.min_stock != null && <span className="stock-min">Min. {p.min_stock}</span>}
                  </div>
                ))}
                {data.low_stock_count > 5 && (
                  <div className="more">
                    <Link to="/items">
                      +{data.low_stock_count - 5} barang lainnya <ChevronRight size={12} />
                    </Link>
                  </div>
                )}
              </section>
            )}

            <div className="card sync">
              <span>
                <History size={12} className="ico green" />
                {error
                  ? error
                  : `Data dashboard terakhir diperbarui hari ini, pukul ${formatJam(data.last_updated)}.`}
              </span>
              <button className="link-btn" onClick={load} disabled={loading}>
                {loading ? 'Memperbarui…' : 'Perbarui data'}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
