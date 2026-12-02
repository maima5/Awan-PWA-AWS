import { useCallback, useEffect, useState } from 'react'
import { LayoutGrid, Plus, Pencil, Trash2 } from 'lucide-react'
import { Topbar } from '../components/Navbar.jsx'
import CategoryFormModal from './kategori/CategoryFormModal.jsx'
import DeleteCategoryModal from './kategori/DeleteCategoryModal.jsx'
import { getAllCategories, getErrorMessage } from '../services/categoryService.js'
import './Kategori.css'

export default function Kategori() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // modal: null | { type: 'form' | 'delete', category }
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const r = await getAllCategories() // sudah termasuk product_count
      setCategories(r.data)
    } catch (err) {
      setError(getErrorMessage(err, 'Daftar kategori belum bisa dimuat.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])

  const afterChange = (msg) => { setModal(null); setToast(msg); load() }

  return (
    <>
      <Topbar title="Kategori" />
      <div className="content">
        <div className="page-head">
          <h2>Daftar Kategori</h2>
          <button className="btn btn-primary" onClick={() => setModal({ type: 'form', category: null })}>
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
          ) : categories.length === 0 ? (
            <div className="empty">Belum ada kategori. Klik "Tambah Kategori" untuk memulai.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>No</th><th>Nama Kategori</th><th>Jumlah Barang</th><th>Aksi</th></tr>
                </thead>
                <tbody>
                  {categories.map((c, i) => (
                    <tr key={c.id}>
                      <td className="muted">{String(i + 1).padStart(2, '0')}</td>
                      <td>
                        <div className="name-cell">
                          <LayoutGrid size={12} className="ico orange" />
                          <strong>{c.name}</strong>
                        </div>
                      </td>
                      <td><span className="chip-count">{c.product_count} barang</span></td>
                      <td>
                        <div className="actions">
                          <button className="btn-sm btn-edit" onClick={() => setModal({ type: 'form', category: c })} aria-label={`Ubah ${c.name}`}>
                            <Pencil size={10} /> Edit
                          </button>
                          <button className="btn-sm btn-del" onClick={() => setModal({ type: 'delete', category: c })} aria-label={`Hapus ${c.name}`}>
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

      {modal?.type === 'form' && (
        <CategoryFormModal
          category={modal.category}
          existingNames={categories.map((c) => c.name)}
          onClose={() => setModal(null)}
          onSaved={afterChange}
        />
      )}
      {modal?.type === 'delete' && (
        <DeleteCategoryModal category={modal.category} onClose={() => setModal(null)} onDeleted={afterChange} />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  )
}
