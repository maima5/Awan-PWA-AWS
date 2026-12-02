import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AppLayout from '../components/AppLayout.jsx'
import { IconWallet, IconPlus, IconEdit, IconTrash, IconUsers } from '../components/Icons.jsx'
import CustomerFormModal from './pelanggan/CustomerFormModal.jsx'
import DeleteCustomerModal from './pelanggan/DeleteCustomerModal.jsx'
import CustomerDebtModal from './pelanggan/CustomerDebtModal.jsx'
import { getCustomers, getApiError } from '../services/customerService.js'
import { rupiah } from '../utils/format.js'
import './Pemasok.css' // memakai gaya yang sama dengan halaman Pemasok
import './Pelanggan.css'

// 'Bu Sari' -> 'BS'
const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('')

export default function Pelanggan() {
  const [customers, setCustomers] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 8, total: 0, total_pages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState(null) // { type: 'form' | 'delete' | 'debt', customer }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getCustomers({ page })
      if (r.data.length === 0 && page > 1) return setPage(page - 1)
      setCustomers(r.data)
      setMeta(r.meta)
      setError('')
    } catch (err) {
      setError(getApiError(err, 'Gagal memuat data pelanggan.').message)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])

  const afterChange = (msg) => { setToast(msg); setModal(null); load() }
  const offset = (meta.page - 1) * meta.per_page

  return (
    <AppLayout title="Pelanggan">
      <div className="pm-head">
        <h1>Daftar Pelanggan</h1>
        <button className="pm-btn primary" onClick={() => setModal({ type: 'form', customer: null })}>
          <IconPlus /> Tambah Pelanggan
        </button>
      </div>

      <section className="pm-card">
        <div className="pm-card-head">
          <h3><IconUsers size={18} /> Pelanggan Warung Kita</h3>
          {meta.total_unpaid_all !== undefined && (
            <Link to="/kasbon" className="pl-total-chip">
              <span>Total kasbon</span>
              <strong>{rupiah(meta.total_unpaid_all)}</strong>
              <em>›</em>
            </Link>
          )}
        </div>

        {error && <p className="pm-alert" style={{ margin: 16 }}>{error}</p>}

        <div className="pm-table-scroll">
          <table className="pm-table">
            <thead>
              <tr><th>NO</th><th>NAMA</th><th>NO. TELEPON</th><th>ALAMAT</th><th>TOTAL KASBON BELUM LUNAS</th><th>AKSI</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="pm-empty">Memuat data...</td></tr>}
              {!loading && !error && customers.length === 0 && (
                <tr><td colSpan={6} className="pm-empty">Belum ada pelanggan. Klik “Tambah Pelanggan”.</td></tr>
              )}
              {!loading && customers.map((c, i) => (
                <tr key={c.id}>
                  <td>{String(offset + i + 1).padStart(2, '0')}</td>
                  <td className="pl-name"><i className="pl-avatar">{initials(c.name)}</i><span>{c.name}</span></td>
                  <td>{c.phone}</td>
                  <td className="pm-muted">{c.address}</td>
                  <td>
                    {c.unpaid_total > 0 ? (
                      <button className="pl-debt" title="Lihat rincian kasbon" onClick={() => setModal({ type: 'debt', customer: c })}>
                        <IconWallet size={12} /> {rupiah(c.unpaid_total)}
                      </button>
                    ) : (
                      <span className="pl-none">Tidak Ada</span>
                    )}
                  </td>
                  <td>
                    <div className="pm-actions">
                      <button className="pl-act edit" onClick={() => setModal({ type: 'form', customer: c })}>
                        <IconEdit size={13} /> Edit
                      </button>
                      <button className="pl-act del" onClick={() => setModal({ type: 'delete', customer: c })}>
                        <IconTrash size={13} /> Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pm-card-foot">
          <span className="pm-muted">Menampilkan {customers.length} dari {meta.total} pelanggan</span>
          <div className="pm-pager">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</button>
            {Array.from({ length: meta.total_pages }, (_, i) => i + 1).map((n) => (
              <button key={n} className={n === page ? 'on' : ''} onClick={() => setPage(n)}>{n}</button>
            ))}
            <button disabled={page >= meta.total_pages} onClick={() => setPage(page + 1)}>›</button>
          </div>
        </div>
      </section>

      {modal?.type === 'form' && <CustomerFormModal customer={modal.customer} onClose={() => setModal(null)} onSaved={afterChange} />}
      {modal?.type === 'delete' && <DeleteCustomerModal customer={modal.customer} onClose={() => setModal(null)} onDeleted={afterChange} />}
      {modal?.type === 'debt' && <CustomerDebtModal customer={modal.customer} onClose={() => setModal(null)} />}
      {toast && <div className="pm-toast">{toast}</div>}
    </AppLayout>
  )
}
