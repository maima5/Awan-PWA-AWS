import { useCallback, useEffect, useState } from 'react'
import { LayoutGrid, Plus, Pencil, Trash2 } from 'lucide-react'
import api, { getErrorMessage, toList } from '../services/api.js'
import { Topbar } from '../components/Navbar.jsx'
import Modal from '../components/Modal.jsx'
import CategoryFormModal from '../components/CategoryFormModal.jsx'

// Jumlah barang: pakai field dari backend bila ada, kalau tidak hitung dari daftar barang.
const countOf = (c, products) =>
  c.product_count ??
  c.products_count ??
  c.total_products ??
  (products ? products.filter((p) => String(p.category_id ?? p.category?.id) === String(c.id)).length : 0)

export default function Categories() {
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [c, p] = await Promise.all([
        api.get('/api/categories'),
        api.get('/api/products').catch(() => null) // hanya untuk menghitung jumlah barang
      ])
      setCategories(toList(c.data))
      setProducts(p ? toList(p.data) : null)
    } catch {
      setError('Daftar kategori belum bisa dimuat. Periksa koneksi dan server backend, lalu coba lagi.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])

  const rows = categories.map((c) => ({ ...c, count: Number(countOf(c, products)) }))

  const openAdd = () => { setEditing(null); setFormOpen(true) }
  const openEdit = (c) => { setEditing(c); setFormOpen(true) }
  const onSaved = (msg) => { setFormOpen(false); setEditing(null); setToast(msg); load() }

  async function confirmDelete() {
    if (deleteBusy) return
    setDeleteError('')
    setDeleteBusy(true)
    try {
      await api.delete(`/api/categories/${encodeURIComponent(deleting.id)}`)
      setCategories((list) => list.filter((c) => c.id !== deleting.id))
      setToast(`Kategori ${deleting.name} sudah dihapus.`)
      setDeleting(null)
      load()
    } catch (err) {
      setDeleteError(getErrorMessage(err, 'Kategori belum bisa dihapus.'))
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <>
      <Topbar title="Kategori" />
      <div className="content">
        <div className="page-head">
          <h2>Daftar Kategori</h2>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={13} /> Tambah Kategori
          </button>
        </div>

        <section className="card table-card">
          <div className="kasbon-head">
            <h3 className="head-with-icon">
              <LayoutGrid size={13} className="ico orange" /> Kategori Barang
            </h3>
          </div>

          {error ? (
            <div className="empty" role="alert">
              {error} <button className="link-btn" onClick={load}>Coba lagi</button>
            </div>
          ) : loading && categories.length === 0 ? (
            <div className="empty">Memuat data…</div>
          ) : rows.length === 0 ? (
            <div className="empty">Belum ada kategori. Klik "Tambah Kategori" untuk memulai.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>No</th><th>Nama Kategori</th><th>Jumlah Barang</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {rows.map((c, i) => (
                    <tr key={c.id}>
                      <td className="muted">{String(i + 1).padStart(2, '0')}</td>
                      <td>
                        <div className="name-cell">
                          <LayoutGrid size={12} className="ico orange" />
                          <strong>{c.name}</strong>
                        </div>
                      </td>
                      <td><span className="chip-count">{c.count} barang</span></td>
                      <td>
                        <div className="actions">
                          <button className="btn-sm btn-edit" onClick={() => openEdit(c)} aria-label={`Ubah ${c.name}`}>
                            <Pencil size={10} /> Edit
                          </button>
                          <button className="btn-sm btn-del" onClick={() => { setDeleteError(''); setDeleting(c) }} aria-label={`Hapus ${c.name}`}>
                            <Trash2 size={10} /> Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="table-note">Kategori baru akan memiliki jumlah barang 0 hingga barang ditambahkan.</p>
        </section>
      </div>

      {formOpen && (
        <CategoryFormModal
          category={editing}
          existingNames={categories.map((c) => c.name)}
          onClose={() => setFormOpen(false)}
          onSaved={onSaved}
        />
      )}

      {deleting && (
        <Modal title={rows.find((r) => r.id === deleting.id)?.count > 0 ? 'Kategori belum bisa dihapus' : 'Hapus kategori?'} onClose={() => setDeleting(null)} width={400}>
          {rows.find((r) => r.id === deleting.id)?.count > 0 ? (
            <>
              <p className="confirm-text">
                <strong>{deleting.name}</strong> masih berisi {rows.find((r) => r.id === deleting.id).count} barang.
                Pindahkan atau hapus barangnya dulu, lalu coba lagi.
              </p>
              <div className="form-actions">
                <button className="btn" onClick={() => setDeleting(null)}>Mengerti</button>
              </div>
            </>
          ) : (
            <>
              <p className="confirm-text">
                Kategori <strong>{deleting.name}</strong> akan dihapus. Tindakan ini tidak bisa dibatalkan.
              </p>
              {deleteError && <p className="field-error" role="alert">{deleteError}</p>}
              <div className="form-actions">
                <button className="btn" onClick={() => setDeleting(null)}>Batal</button>
                <button className="btn btn-danger" onClick={confirmDelete} disabled={deleteBusy}>
                  {deleteBusy ? 'Menghapus…' : 'Hapus'}
                </button>
              </div>
            </>
          )}
        </Modal>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  )
}
