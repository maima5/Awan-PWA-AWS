import { useCallback, useEffect, useState } from 'react'
import AppLayout from '../components/AppLayout.jsx'
import { IconDownload, IconBox, IconInfo, IconEdit, IconTrash } from '../components/Icons.jsx'
import StockEntryFormModal from './barang-masuk/StockEntryFormModal.jsx'
import DeleteStockEntryModal from './barang-masuk/DeleteStockEntryModal.jsx'
import { getStockEntries, createStockEntry, getProducts, getApiError } from '../services/stockEntryService.js'
import { getSuppliers } from '../services/supplierService.js'
import { rupiah, tanggal } from '../utils/format.js'
import { todayISO } from '../utils/date.js'
import './Pemasok.css' // gaya dasar (kartu, tabel, form, tombol) dipakai bersama
import './BarangMasuk.css'

// Tanggal default = hari ini (WIB)
const emptyForm = () => ({ product_id: '', supplier_id: '', quantity: '1', buy_price: '', date: todayISO() })

export default function BarangMasuk() {
  const [products, setProducts] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState(null) // { message, field }
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 8, total: 0, total_pages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')

  // modal: null | { type: 'edit' | 'delete', entry }
  const [modal, setModal] = useState(null)

  // Daftar barang & pemasok untuk dropdown (dimuat ulang setelah stok berubah)
  const loadOptions = useCallback(async () => {
    try {
      const [p, s] = await Promise.all([getProducts({ per_page: 100 }), getSuppliers({ per_page: 100 })])
      setProducts(p.data)
      setSuppliers(s.data)
      // pilihan awal = item pertama, seperti di desain (hanya jika belum dipilih)
      setForm((f) => ({
        ...f,
        product_id: f.product_id || (p.data[0]?.id ?? ''),
        supplier_id: f.supplier_id || (s.data[0]?.id ?? '')
      }))
    } catch (err) {
      setError(getApiError(err, 'Gagal memuat daftar barang / pemasok.'))
    }
  }, [])

  useEffect(() => { loadOptions() }, [loadOptions])

  const loadHistory = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getStockEntries({ page })
      // Halaman terakhir kosong (mis. setelah hapus) -> mundur 1 halaman
      if (r.data.length === 0 && page > 1) return setPage(page - 1)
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
      setForm({ ...form, quantity: '1', buy_price: '', date: todayISO() })
      if (page === 1) loadHistory()
      else setPage(1)
      loadOptions()
    } catch (err) {
      setError(getApiError(err, 'Gagal menyimpan barang masuk.'))
    } finally {
      setSaving(false)
    }
  }

  // Setelah edit / hapus: muat ulang riwayat dan daftar barang
  const afterChange = (msg) => {
    setModal(null)
    setToast(msg)
    loadHistory()
    loadOptions()
  }

  const fieldErr = (key) => error?.field === key && <small className="pm-field-error">{error.message}</small>

  return (
    <AppLayout title="Barang Masuk">
      <div className="pm-head">
        <h1>Barang Masuk</h1>
      </div>

      <div className="bm-stack">
        {/* ====== Form catat barang masuk (di atas) ====== */}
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

            <label>
              Tanggal
              <input type="date" className="bm-input" value={form.date} max={todayISO()} onChange={set('date')} />
              {fieldErr('date')}
            </label>

            <div className="bm-form-foot">
              <div className="bm-info"><IconInfo size={14} /> Stok barang akan bertambah otomatis</div>
              {error && !error.field && <p className="pm-alert">{error.message}</p>}
              <button type="submit" className="pm-btn primary bm-submit" disabled={saving}>
                <IconDownload size={16} /> {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </section>

        {/* ====== Riwayat barang masuk (selebar halaman) ====== */}
        <section className="pm-card">
          <div className="pm-card-head">
            <h3>Riwayat Barang Masuk</h3>
            <span className="bm-count">{meta.total} catatan</span>
          </div>

          {listError && <p className="pm-alert" style={{ margin: 16 }}>{listError}</p>}

          <div className="pm-table-scroll">
            <table className="pm-table">
              <thead>
                <tr><th>TANGGAL</th><th>BARANG</th><th>PEMASOK</th><th>JUMLAH</th><th>HARGA BELI</th><th>SUBTOTAL</th><th>AKSI</th></tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={7} className="pm-empty">Memuat data...</td></tr>}
                {!loading && !listError && rows.length === 0 && (
                  <tr><td colSpan={7} className="pm-empty">Belum ada barang masuk.</td></tr>
                )}
                {!loading && rows.map((r) => (
                  <tr key={r.id}>
                    <td className="bm-nowrap">{tanggal(r.date)}</td>
                    <td className="pm-name"><IconBox size={14} /> <span>{r.product_name}</span></td>
                    <td>{r.supplier_name}</td>
                    <td><span className="bm-qty">+{r.quantity}</span></td>
                    <td className="bm-nowrap pm-name">{rupiah(r.buy_price)}</td>
                    <td className="bm-nowrap">{rupiah(r.subtotal)}</td>
                    <td>
                      <div className="pm-actions">
                        <button className="pm-icon-btn edit" aria-label={`Edit barang masuk ${r.product_name}`} onClick={() => setModal({ type: 'edit', entry: r })}>
                          <IconEdit size={16} />
                        </button>
                        <button className="pm-icon-btn del" aria-label={`Hapus barang masuk ${r.product_name}`} onClick={() => setModal({ type: 'delete', entry: r })}>
                          <IconTrash size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pm-card-foot">
            <span className="pm-muted">Menampilkan {rows.length} dari {meta.total} transaksi barang masuk</span>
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

      {modal?.type === 'edit' && (
        <StockEntryFormModal
          entry={modal.entry}
          products={products}
          suppliers={suppliers}
          onClose={() => setModal(null)}
          onSaved={afterChange}
        />
      )}
      {modal?.type === 'delete' && (
        <DeleteStockEntryModal entry={modal.entry} onClose={() => setModal(null)} onDeleted={afterChange} />
      )}
      {toast && <div className="pm-toast">{toast}</div>}
    </AppLayout>
  )
}
