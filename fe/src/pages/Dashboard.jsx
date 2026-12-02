import { useCallback, useEffect, useState } from 'react'
import { Package, Truck, Wallet, History } from 'lucide-react'
import { Topbar } from '../components/Navbar.jsx'
import StatCard from './dashboard/StatCard.jsx'
import RecentDebts from './dashboard/RecentDebts.jsx'
import LowStockCard from './dashboard/LowStockCard.jsx'
import { rupiahRingkas, formatTanggal, formatJam } from './dashboard/format.js'
import { getDashboard, getErrorMessage } from '../services/dashboardService.js'
import './Dashboard.css'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const r = await getDashboard()
      setData(r.data)
    } catch (err) {
      setError(getErrorMessage(err, 'Data dashboard belum bisa dimuat.'))
    } finally {
      setLoading(false)
    }
  }, [])

  // Muat saat dibuka, tiap 1 menit, dan saat koneksi kembali online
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

            <RecentDebts debts={data.recent_debts} today={data.today} />
            <LowStockCard count={data.low_stock_count} products={data.low_stock_products} />

            <div className="card sync">
              <span>
                <History size={12} className="ico green" />
                {error ?? `Data dashboard terakhir diperbarui hari ini, pukul ${formatJam(data.last_updated)}.`}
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
