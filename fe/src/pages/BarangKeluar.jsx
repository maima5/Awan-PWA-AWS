import { useCallback, useEffect, useState } from 'react'
import AppLayout from '../components/AppLayout.jsx'
import { IconUpload, IconBox, IconWallet, IconEdit, IconTrash } from '../components/Icons.jsx'
import StockOutFormModal from './barang-keluar/StockOutFormModal.jsx'
import DeleteStockOutModal from './barang-keluar/DeleteStockOutModal.jsx'
import {
  getStockOuts, createStockOut, getProducts, getApiError, REASONS, reasonLabel, isDebtRow
} from '../services/stockOutService.js'
import { tanggal } from '../utils/format.js'
import { todayISO } from '../utils/date.js'
import './Pemasok.css' // gaya dasar (kartu, tabel, form, tombol)
import './BarangMasuk.css' // input, jumlah, tumpukan kartu
import './BarangKeluar.css'

const emptyForm = () => ({ product_id: '', quantity: '1', date: todayISO(), reason: REASONS[0].value })

export default function BarangKeluar() {
  const [products, setProducts] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState(null) // { message, field }
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 8, total: 0, total_pages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')

  const [modal, setModal] = useState(null) // null | { type: 'edit' | 'delete', entry }

  // Daftar barang (stok terkini) untuk dropdown; dimuat ulang setelah stok berubah
  const loadOptions = useCallback(async () => {
    try {
      const p = await getProducts({ per_page: 100 })
      setProducts(p.data)
      setForm((f) => ({ ...f, product_id: f.product_id || (p.data[0]?.id ?? '') }))
    } catch (err) {
      setError(getApiError(err, 'Gagal memuat daftar barang.'))
    }
  }, [])

  useEffect(() => { loadOptions() }, [loadOptions])

  const loadHistory = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getStockOuts({ page })
      if (r.data.length === 0 && page > 1) return setPage(page - 1)
      setRows(r.data)
      setMeta(r.meta)
      setListError('')
    } catch (err) {
      setListError(getApiError(err, 'Gagal memuat riwayat barang keluar.').message)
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

  const selected = products.find((p) => String(p.id) === String(form.product_id))

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    if (error?.field === key || (error && !error.field)) setError(null)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError(null)
    // Cek cepat di sisi klien; aturan resmi tetap di backend (409 jika stok kurang)
    if (selected && Number(form.quantity) > selected.stock) {
      return setError({ field: 'quantity', message: `Stok tidak cukup. Sisa stok ${selected.name}: ${selected.stock} ${selected.unit}` })
    }
    setSaving(true)
    try {
      const body = { ...form }
      if (!body.date) delete body.date
      const r = await createStockOut(body)
      const d = r.data
      setToast(
        `Tersimpan. Stok ${d.product_name ?? selected?.name} sekarang ${d.current_stock} ${d.unit ?? selected?.unit ?? ''}` +
        (d.is_low_stock ? ' (stok menipis!)' : '')
      )
      setForm({ ...form, quantity: '1', date: todayISO() })
      if (page === 1) loadHistory()
      else setPage(1)
      loadOptions()
    } catch (err) {
      setError(getApiError(err, 'Gagal menyimpan barang keluar.'))
    } finally {
      setSaving(false)
    }
  }

  const afterChange = (msg) => {
    setModal(null)
    setToast(msg)
    loadHistory()
    loadOptions()
  }

  const fieldErr = (key) => error?.field === key && <small className="pm-field-error">{error.message}</small>
  const lowSelected = selected && selected.stock <= (selected.min_stock ?? 0)

  return (
    <AppLayout title="Barang Keluar">
      <div className="pm-head">
        <h1>Barang Keluar</h1>
      </div>

      <div className="bm-stack">
        {/* ====== Form catat barang keluar ====== */}
        <section className="pm-card">
          <div className="bm-form-head">
            <IconUpload size={16} />
            <h3>Catat Barang Keluar</h3>
          </div>
          <form onSubmit={submit} noValidate className="pm-form bk-form">
            <label>
              Barang
              <select className="bm-input" value={form.product_id} onChange={set('product_id')}>
                <option value="">Pilih barang</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} — stok {p.stock}</option>)}
              </select>
              {selected && (
                <span className="bk-stock-hint">
                  <IconBox size={11} /> Stok saat ini: <b className={lowSelected ? 'low' : ''}>{selected.stock}</b>
                </span>
              )}
              {fieldErr('product_id')}
            </label>

            <label>
              Jumlah
              <input type="number" min="1" className="bm-input" value={form.quantity} onChange={set('quantity')} />
              {fieldErr('quantity')}
            </label>

            <label>
              Tanggal
              <input type="date" className="bm-input" value={form.date} max={todayISO()} onChange={set('date')} />
              {fieldErr('date')}
            </label>

            <label>
              Alasan
              <select className="bm-input" value={form.reason} onChange={set('reason')}>
                {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
              {fieldErr('reason')}
            </label>

            <button type="submit" className="pm-btn primary bk-submit" disabled={saving}>
              <IconUpload size={16} /> {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </form>
          {error && !error.field && <p className="pm-alert bk-alert">{error.message}</p>}
        </section>

        {/* ====== Riwayat barang keluar ====== */}
        <section className="pm-card">
          <div className="pm-card-head">
            <h3>Riwayat Barang Keluar</h3>
            <span className="bm-count">{meta.total} catatan</span>
          </div>

          {listError && <p className="pm-alert" style={{ margin: 16 }}>{listError}</p>}

          <div className="pm-table-scroll">
            <table className="pm-table">
              <thead>
                <tr><th>TANGGAL</th><th>BARANG</th><th>JUMLAH</th><th>ALASAN</th><th>AKSI</th></tr>
              </thead>
              <tbody>
                {loading && <tr><td colSpan={5} className="pm-empty">Memuat data...</td></tr>}
                {!loading && !listError && rows.length === 0 && (
                  <tr><td colSpan={5} className="pm-empty">Belum ada barang keluar.</td></tr>
                )}
                {!loading && rows.map((r) => {
                  const debt = isDebtRow(r)
                  return (
                    <tr key={r.id}>
                      <td className="bm-nowrap">{tanggal(r.date)}</td>
                      <td className="pm-name">
                        {debt ? <IconWallet size={14} /> : <IconBox size={14} />} <span>{r.product_name}</span>
                      </td>
                      <td><span className="bk-qty">-{r.quantity}</span></td>
                      <td><span className={`bk-reason ${debt ? 'debt' : (r.reason in { sold: 1, damaged: 1, expired: 1 } ? r.reason : 'other')}`}>{reasonLabel(r)}</span></td>
                      <td>
                        {debt ? (
                          <span className="bk-readonly">Hanya dapat diubah dari menu Kasbon</span>
                        ) : (
                          <div className="pm-actions">
                            <button className="bk-act-btn edit" aria-label={`Edit barang keluar ${r.product_name}`} onClick={() => setModal({ type: 'edit', entry: r })}>
                              <IconEdit size={13} /> Edit
                            </button>
                            <button className="bk-act-btn del" aria-label={`Hapus barang keluar ${r.product_name}`} onClick={() => setModal({ type: 'delete', entry: r })}>
                              <IconTrash size={13} /> Hapus
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="pm-card-foot">
            <span className="pm-muted">Baris Kasbon bersifat hanya-baca pada halaman ini</span>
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
        <StockOutFormModal entry={modal.entry} products={products} onClose={() => setModal(null)} onSaved={afterChange} />
      )}
      {modal?.type === 'delete' && (
        <DeleteStockOutModal entry={modal.entry} onClose={() => setModal(null)} onDeleted={afterChange} />
      )}
      {toast && <div className="pm-toast">{toast}</div>}
    </AppLayout>
  )
}
