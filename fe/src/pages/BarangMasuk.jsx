import { useCallback, useEffect, useState } from 'react'
import AppLayout from '../components/AppLayout.jsx'
import { IconDownload, IconBox, IconInfo } from '../components/Icons.jsx'
import { getStockEntries, createStockEntry, getProducts, getApiError } from '../services/stockEntryService.js'
import { getSuppliers } from '../services/supplierService.js'
import { rupiah, tanggal } from '../utils/format.js'
import './Pemasok.css' // gaya dasar (kartu, tabel, form, tombol) dipakai bersama
import './BarangMasuk.css'

const EMPTY = { product_id: '', supplier_id: '', quantity: '1', buy_price: '', date: '' }

export default function BarangMasuk() {
  const [products, setProducts] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState(null) // { message, field }
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 8, total: 0, total_pages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')

  // Isi dropdown Barang & Pemasok sekali saat halaman dibuka
  useEffect(() => {
    Promise.all([getProducts({ per_page: 100 }), getSuppliers({ per_page: 100 })])
      .then(([p, s]) => {
        setProducts(p.data)
        setSuppliers(s.data)
        // pilihan awal = item pertama, seperti di desain
        setForm((f) => ({ ...f, product_id: p.data[0]?.id ?? '', supplier_id: s.data[0]?.id ?? '' }))
      })
      .catch((err) => setError(getApiError(err, 'Gagal memuat daftar barang / pemasok.')))
  }, [])

  const loadHistory = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getStockEntries({ page })
      setRows(r.data)
      setMeta(r.meta)
      setListError('')
    } catch (err) {
      setListError(getApiError(err, 'Gagal memuat riwayat barang masuk.').message)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { loadHistory() }, [loadHistory])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(t)
  }, [toast])

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    if (error?.field === key) setError(null)
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const body = { ...form }
      if (!body.date) delete body.date // kosong -> backend pakai tanggal hari ini
      const r = await createStockEntry(body)
      const d = r.data
      setToast(`Tersimpan. Stok ${d.product_name} sekarang ${d.current_stock} ${d.unit}`)
      setForm({ ...form, quantity: '1', buy_price: '', date: '' })
      if (page === 1) loadHistory()
      else setPage(1)
    } catch (err) {
      setError(getApiError(err, 'Gagal menyimpan barang masuk.'))
    } finally {
      setSaving(false)
    }
  }

  const fieldErr = (key) => error?.field === key && <small className="pm-field-error">{error.message}</small>

  return (
    <AppLayout title="Barang Masuk">
      <div className="pm-head">
        <h1>Barang Masuk</h1>
      </div>

      <div className="bm-grid">
        {/* ====== Form catat barang masuk ====== */}
        <section className="pm-card">
          <div className="bm-form-head">
            <IconDownload size={16} />
            <h3>Catat Barang Masuk</h3>
          </div>
          <form onSubmit={submit} noValidate className="pm-form bm-form">
            <label>
              Barang
              <select className="bm-input" value={form.product_id} onChange={set('product_id')}>
                <option value="">Pilih barang</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              {fieldErr('product_id')}
            </label>

            <label>
              Pemasok
              <select className="bm-input" value={form.supplier_id} onChange={set('supplier_id')}>
                <option value="">Pilih pemasok</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              {fieldErr('supplier_id')}
            </label>

            <div className="bm-two">
              <label>
                Jumlah
                <input type="number" min="1" className="bm-input" value={form.quantity} onChange={set('quantity')} />
                {fieldErr('quantity')}
              </label>
              <label>
                Harga Beli
                <input type="number" min="1" className="bm-input" placeholder="0" value={form.buy_price} onChange={set('buy_price')} />
                {fieldErr('buy_price')}
              </label>
            </div>

            <label>
              Tanggal
              <input type="date" className="bm-input" value={form.date} onChange={set('date')} />
              {fieldErr('date')}
            </label>

            <div className="bm-info"><IconInfo size={14} /> Stok barang akan bertambah otomatis</div>

            {error && !error.field && <p className="pm-alert">{error.message}</p>}

            <button type="submit" className="pm-btn primary bm-submit" disabled={saving}>
              <IconDownload size={16} /> {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </form>
        </section>

        {/* ====== Riwayat barang masuk ====== */}
        <section className="pm-card">
          <div className="pm-card-head">
            <h3>Riwayat Barang Masuk</h3>
            <span className="bm-count">{meta.total} catatan</span>
          </div>

          {listError && <p className="pm-alert" style={{ margin: 16 }}>{listError}</p>}

          <div className="pm-table-scroll">
            <table className="pm-table">
              <thead>
                <tr><th>TANGGAL</th><th>BARANG</th><th>PEMASOK</th><th>JUMLAH</th><th>HARGA BELI</th><th>SUBTOTAL</th></tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={6} className="pm-empty">Memuat data...</td></tr>}
                {!loading && !listError && rows.length === 0 && (
                  <tr><td colSpan={6} className="pm-empty">Belum ada barang masuk.</td></tr>
                )}
                {!loading && rows.map((r) => (
                  <tr key={r.id}>
                    <td className="bm-nowrap">{tanggal(r.date)}</td>
                    <td className="pm-name"><IconBox size={14} /> <span>{r.product_name}</span></td>
                    <td>{r.supplier_name}</td>
                    <td><span className="bm-qty">+{r.quantity}</span></td>
                    <td className="bm-nowrap pm-name">{rupiah(r.buy_price)}</td>
                    <td className="bm-nowrap">{rupiah(r.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pm-card-foot">
            <span className="pm-muted">Menampilkan {rows.length} transaksi barang masuk</span>
            <div className="pm-pager">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</button>
              {Array.from({ length: meta.total_pages }, (_, i) => i + 1).map((n) => (
                <button key={n} className={n === page ? 'on' : ''} onClick={() => setPage(n)}>{n}</button>
              ))}
              <button disabled={page >= meta.total_pages} onClick={() => setPage(page + 1)}>›</button>
            </div>
          </div>
        </section>
      </div>

      {toast && <div className="pm-toast">{toast}</div>}
    </AppLayout>
  )
}
