import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AppLayout from '../components/AppLayout.jsx'
import { IconTruck, IconHistory, IconPlus, IconEdit, IconTrash } from '../components/Icons.jsx'
import SupplierFormModal from './pemasok/SupplierFormModal.jsx'
import DeleteSupplierModal from './pemasok/DeleteSupplierModal.jsx'
import SupplierHistoryModal from './pemasok/SupplierHistoryModal.jsx'
import { getSuppliers, getApiError } from '../services/supplierService.js'
import './Pemasok.css'

export default function Pemasok() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [suppliers, setSuppliers] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 8, total: 0, total_pages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  // modal: null | { type: 'form' | 'delete' | 'history', supplier }
  const [modal, setModal] = useState(
    searchParams.get('riwayat') === 'semua' ? { type: 'history', supplier: null } : null
  )

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getSuppliers({ page })
      // Kalau halaman terakhir kosong setelah hapus, mundur 1 halaman
      if (r.data.length === 0 && page > 1) return setPage(page - 1)
      setSuppliers(r.data)
      setMeta(r.meta)
      setError('')
    } catch (err) {
      setError(getApiError(err, 'Gagal memuat data pemasok.').message)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { load() }, [load])

  // Sinkronkan modal "semua riwayat" ketika menu sidebar diklik
  useEffect(() => {
    if (searchParams.get('riwayat') === 'semua') setModal({ type: 'history', supplier: null })
  }, [searchParams])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])

  const closeModal = () => {
    setModal(null)
    if (searchParams.has('riwayat')) setSearchParams({})
  }
  const afterChange = (msg) => { setToast(msg); setModal(null); load() }

  const offset = (meta.page - 1) * meta.per_page

  return (
    <AppLayout title="Pemasok">
      <div className="pm-head">
        <h1>Daftar Pemasok</h1>
        <button className="pm-btn primary" onClick={() => setModal({ type: 'form', supplier: null })}>
          <IconPlus /> Tambah Pemasok
        </button>
      </div>

      <section className="pm-card">
        <div className="pm-card-head">
          <h3><IconTruck size={18} /> Pemasok Warung Kita</h3>
          <button className="pm-btn outline sm" onClick={() => setModal({ type: 'history', supplier: null })}>
            <IconHistory size={14} /> Semua Riwayat
          </button>
        </div>

        {error && <p className="pm-alert" style={{ margin: 16 }}>{error}</p>}

        <div className="pm-table-scroll">
          <table className="pm-table">
            <thead>
              <tr><th>NO</th><th>NAMA PEMASOK</th><th>NO. TELEPON</th><th>ALAMAT</th><th>AKSI</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={5} className="pm-empty">Memuat data...</td></tr>}
              {!loading && !error && suppliers.length === 0 && (
                <tr><td colSpan={5} className="pm-empty">Belum ada pemasok. Klik “Tambah Pemasok”.</td></tr>
              )}
              {!loading && suppliers.map((s, i) => (
                <tr key={s.id}>
                  <td>{String(offset + i + 1).padStart(2, '0')}</td>
                  <td className="pm-name"><IconTruck size={15} /> <span>{s.name}</span></td>
                  <td>{s.phone}</td>
                  <td className="pm-muted">{s.address}</td>
                  <td>
                    <div className="pm-actions">
                      <button className="pm-btn outline xs" onClick={() => setModal({ type: 'history', supplier: s })}>
                        <IconHistory size={13} /> Lihat Riwayat
                      </button>
                      <button className="pm-icon-btn edit" aria-label={`Edit ${s.name}`} onClick={() => setModal({ type: 'form', supplier: s })}>
                        <IconEdit size={16} />
                      </button>
                      <button className="pm-icon-btn del" aria-label={`Hapus ${s.name}`} onClick={() => setModal({ type: 'delete', supplier: s })}>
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
          <span className="pm-muted">Menampilkan {suppliers.length} dari {meta.total} pemasok</span>
          <div className="pm-pager">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</button>
            {Array.from({ length: meta.total_pages }, (_, i) => i + 1).map((n) => (
              <button key={n} className={n === page ? 'on' : ''} onClick={() => setPage(n)}>{n}</button>
            ))}
            <button disabled={page >= meta.total_pages} onClick={() => setPage(page + 1)}>›</button>
          </div>
        </div>
      </section>

      {modal?.type === 'form' && <SupplierFormModal supplier={modal.supplier} onClose={closeModal} onSaved={afterChange} />}
      {modal?.type === 'delete' && <DeleteSupplierModal supplier={modal.supplier} onClose={closeModal} onDeleted={afterChange} />}
      {modal?.type === 'history' && <SupplierHistoryModal supplier={modal.supplier} onClose={closeModal} />}
      {toast && <div className="pm-toast">{toast}</div>}
    </AppLayout>
  )
}
