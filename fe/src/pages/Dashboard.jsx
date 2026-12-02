import { useCallback, useEffect, useRef, useState } from 'react'
import { Package, Truck, Wallet, History } from 'lucide-react'
import { Topbar } from '../components/Navbar.jsx'
import StatCard from './dashboard/StatCard.jsx'
import RecentDebts from './dashboard/RecentDebts.jsx'
import LowStockCard from './dashboard/LowStockCard.jsx'
import RefreshModal from './dashboard/RefreshModal.jsx'
import { rupiahRingkas, formatTanggal, formatJam } from './dashboard/format.js'
import { refreshDashboard } from './dashboard/refresh.js'
import { getDashboard, getErrorMessage } from '../services/dashboardService.js'
import './Dashboard.css'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null) // hanya untuk muat awal

  // Modal tombol "Perbarui data": null | { status, changes?, time?, error? }
  const [refresh, setRefresh] = useState(null)
  const refreshing = useRef(false) // cegah klik ganda (state React belum tentu sudah ter-update)
  const dataRef = useRef(null) // data yang sedang tampil, untuk dibandingkan
  dataRef.current = data

  // Muat awal saat halaman dibuka
  const loadDashboard = useCallback(async () => {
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

  useEffect(() => { loadDashboard() }, [loadDashboard])

  // Tombol "Perbarui data": tetap di /dashboard, hasilnya ditampilkan di modal
  const onRefresh = useCallback(async () => {
    if (refreshing.current) return
    refreshing.current = true
    setLoading(true)
    setRefresh({ status: 'loading' })

    const result = await refreshDashboard(dataRef.current) // request + jeda min. 2 detik

    if (result.status === 'failed') {
      // Data & jam lama tidak diubah
      setRefresh({ status: 'failed', error: result.error })
    } else {
      setData(result.data)
      setRefresh({ status: result.status, changes: result.changes, time: result.data.last_updated })
    }
    setLoading(false)
    refreshing.current = false
  }, [])

  const closeModal = useCallback(() => setRefresh(null), [])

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
            <button className="link-btn" onClick={loadDashboard}>Coba lagi</button>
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
                {`Data dashboard terakhir diperbarui hari ini, pukul ${formatJam(data.last_updated)}.`}
              </span>
              <button className="link-btn" onClick={onRefresh} disabled={loading}>
                {loading ? 'Memperbarui…' : 'Perbarui data'}
              </button>
            </div>
          </>
        )}
      </div>

      {refresh && <RefreshModal state={refresh} onClose={closeModal} onRetry={onRefresh} />}
    </>
  )
}
