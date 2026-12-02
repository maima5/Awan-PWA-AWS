import { useCallback, useEffect, useMemo, useState } from 'react'
import AppLayout from '../components/AppLayout.jsx'
import { IconPlus, IconWallet, IconTrash, IconUsers } from '../components/Icons.jsx'
import DeleteDebtModal from './kasbon/DeleteDebtModal.jsx'
import { getDebts, createDebt, payDebt, getCustomers, getProducts, getApiError, isPaid } from '../services/debtService.js'
import { rupiah, tanggal } from '../utils/format.js'
import { todayISO } from '../utils/date.js'
import './Pemasok.css'
import './BarangMasuk.css' // .bm-input, .bm-form-head, .bm-stack
import './Kasbon.css'

const PER_PAGE = 8
const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('')
const emptyForm = () => ({ customer_id: '', product_id: '', quantity: '1', date: todayISO() })

export default function Kasbon() {
  const [tab, setTab] = useState('catat') // 'catat' | 'daftar'
  const [toast, setToast] = useState('')

  // ----- data dropdown -----
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState(null) // { message, field }
  const [saving, setSaving] = useState(false)

  // ----- daftar kasbon -----
  const [debts, setDebts] = useState([])
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')
  const [filter, setFilter] = useState('') // customer_id
  const [page, setPage] = useState(1)
  const [paying, setPaying] = useState(null)
  const [delModal, setDelModal] = useState(null)

  const loadOptions = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([getCustomers({ per_page: 100 }), getProducts({ per_page: 100 })])
      setCustomers(c.data)
      setProducts(p.data)
      setForm((f) => ({
        ...f,
        customer_id: f.customer_id || (c.data[0]?.id ?? ''),
        product_id: f.product_id || (p.data[0]?.id ?? '')
      }))
    } catch (err) {
      setError(getApiError(err, 'Gagal memuat daftar pelanggan / barang.'))
    }
  }, [])

  const loadDebts = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getDebts({ per_page: 100 })
      setDebts(r.data)
      setListError('')
    } catch (err) {
      setListError(getApiError(err, 'Gagal memuat daftar kasbon.').message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadOptions(); loadDebts() }, [loadOptions, loadDebts])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(t)
  }, [toast])

  // ----- form catat -----
  const product = products.find((p) => String(p.id) === String(form.product_id))
  const qty = Number(form.quantity)
  const total = product && qty > 0 ? product.price * qty : 0

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    if (error) setError(null)
  }

  const submit = async (e) => {
    e.preventDefault()
    setError(null)
    if (product && qty > product.stock) {
      return setError({ field: 'quantity', message: `Stok tidak cukup. Sisa stok ${product.name}: ${product.stock} ${product.unit}` })
    }
    setSaving(true)
    try {
      const body = { customer_id: form.customer_id, product_id: form.product_id, quantity: form.quantity }
      if (form.date) body.date = form.date
      const r = await createDebt(body)
      const d = r.data
      setToast(
        `Kasbon tersimpan. Stok ${d.product_name ?? product?.name} sekarang ${d.current_stock}` +
        (d.is_low_stock ? ' (stok menipis!)' : '')
      )
      setForm({ ...form, quantity: '1', date: todayISO() })
      loadDebts()
      loadOptions() // stok barang berubah
    } catch (err) {
      setError(getApiError(err, 'Gagal menyimpan kasbon.'))
    } finally {
      setSaving(false)
    }
  }

  // ----- daftar -----
  const unpaidCount = debts.filter((d) => !isPaid(d)).length
  const filtered = useMemo(
    () => (filter ? debts.filter((d) => String(d.customer_id) === String(filter)) : debts),
    [debts, filter]
  )
  const unpaidTotal = filtered.filter((d) => !isPaid(d)).reduce((s, d) => s + (d.amount || 0), 0)
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE)

  const pay = async (d) => {
    setPaying(d.id)
    try {
      const r = await payDebt(d.id)
      setToast(`Kasbon ${d.customer_name} lunas. Sisa utang: ${rupiah(r.data.customer_unpaid_total)}`)
      loadDebts()
    } catch (err) {
      setToast(getApiError(err, 'Gagal menandai lunas.').message)
      loadDebts()
    } finally {
      setPaying(null)
    }
  }

  const fieldErr = (key) => error?.field === key && <small className="pm-field-error">{error.message}</small>

  return (
    <AppLayout title="Kasbon">
      <div className="pm-head"><h1>Kasbon</h1></div>

      <div className="ks-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'catat'} className={`ks-tab${tab === 'catat' ? ' on' : ''}`} onClick={() => setTab('catat')}>
          <IconPlus size={14} /> Catat Kasbon
        </button>
        <button role="tab" aria-selected={tab === 'daftar'} className={`ks-tab${tab === 'daftar' ? ' on' : ''}`} onClick={() => setTab('daftar')}>
          <IconWallet size={14} /> Daftar Kasbon <span className="ks-count">{unpaidCount}</span>
        </button>
      </div>

      {tab === 'catat' && (
        <section className="pm-card" style={{ maxWidth: 780 }}>
          <div className="bm-form-head">
            <IconWallet size={16} />
            <h3>Catat Kasbon Baru</h3>
          </div>
          <form onSubmit={submit} noValidate className="pm-form ks-form">
            <label>
              Pelanggan
              <select className="bm-input" value={form.customer_id} onChange={set('customer_id')}>
                <option value="">Pilih pelanggan</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {fieldErr('customer_id')}
            </label>
            <label>
              Barang
              <select className="bm-input" value={form.product_id} onChange={set('product_id')}>
                <option value="">Pilih barang</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} — {rupiah(p.price)}</option>)}
              </select>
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

            <label className="ks-wide">
              Total
              <div className="ks-total">
                <small>Rp</small><strong>{new Intl.NumberFormat('id-ID').format(total)}</strong>
                <em>Dihitung otomatis</em>
              </div>
            </label>

            <div className="ks-foot">
              <span className="ks-note"><IconWallet size={13} /> Kasbon akan tercatat dengan status Belum Lunas.</span>
              {error && !error.field && <p className="pm-alert">{error.message}</p>}
              <button type="submit" className="pm-btn primary ks-submit" disabled={saving}>
                <IconPlus size={16} /> {saving ? 'Menyimpan...' : 'Simpan Kasbon'}
              </button>
            </div>
          </form>
        </section>
      )}

      {tab === 'daftar' && (
        <>
          <div className="ks-top">
            <section className="pm-card">
              <h3>Daftar Kasbon Pelanggan</h3>
              <label className="ks-filter">
                <IconUsers size={14} />
                <select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1) }} aria-label="Filter pelanggan">
                  <option value="">Semua Pelanggan</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            </section>
            <section className="pm-card">
              <div className="ks-sum">
                <IconWallet size={20} />
                <div><small>Total Utang Belum Lunas</small><strong>{rupiah(unpaidTotal)}</strong></div>
              </div>
            </section>
          </div>

          <section className="pm-card">
            {listError && <p className="pm-alert" style={{ margin: 16 }}>{listError}</p>}
            <div className="pm-table-scroll">
              <table className="pm-table">
                <thead>
                  <tr><th>TANGGAL</th><th>PELANGGAN</th><th>BARANG</th><th>JUMLAH</th><th>TOTAL</th><th>STATUS</th><th>AKSI</th></tr>
                </thead>
                <tbody>
                  {loading && <tr><td colSpan={7} className="pm-empty">Memuat data...</td></tr>}
                  {!loading && !listError && rows.length === 0 && <tr><td colSpan={7} className="pm-empty">Belum ada kasbon.</td></tr>}
                  {!loading && rows.map((d) => (
                    <tr key={d.id}>
                      <td className="bm-nowrap">{tanggal(d.date)}</td>
                      <td className="pm-name"><i className="ks-avatar">{initials(d.customer_name)}</i><span>{d.customer_name}</span></td>
                      <td>{d.product_name}</td>
                      <td>{d.quantity}</td>
                      <td className="ks-bold">{rupiah(d.amount)}</td>
                      <td><span className={`ks-status ${isPaid(d) ? 'paid' : 'unpaid'}`}>{isPaid(d) ? 'Lunas' : 'Belum Lunas'}</span></td>
                      <td>
                        <div className="pm-actions">
                          {!isPaid(d) && (
                            <button className="ks-pay" disabled={paying === d.id} onClick={() => pay(d)}>
                              {paying === d.id ? 'Memproses...' : 'Tandai Lunas'}
                            </button>
                          )}
                          <button className="pm-icon-btn del" aria-label={`Hapus kasbon ${d.customer_name}`} onClick={() => setDelModal(d)}>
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
              <span className="pm-muted">Menampilkan {rows.length} dari {filtered.length} catatan kasbon</span>
              <div className="pm-pager">
                <button disabled={safePage <= 1} onClick={() => setPage(safePage - 1)}>‹</button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <button key={n} className={n === safePage ? 'on' : ''} onClick={() => setPage(n)}>{n}</button>
                ))}
                <button disabled={safePage >= totalPages} onClick={() => setPage(safePage + 1)}>›</button>
              </div>
            </div>
          </section>
        </>
      )}

      {delModal && (
        <DeleteDebtModal
          debt={delModal}
          onClose={() => setDelModal(null)}
          onDeleted={(msg) => { setDelModal(null); setToast(msg); loadDebts(); loadOptions() }}
        />
      )}
      {toast && <div className="pm-toast">{toast}</div>}
    </AppLayout>
  )
}
