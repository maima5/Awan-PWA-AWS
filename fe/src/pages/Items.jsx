import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search, LayoutGrid, ChevronDown, Plus, Package, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import api, { getErrorMessage, toList } from '../services/api.js'
import { Topbar } from '../components/Navbar.jsx'
import Modal from '../components/Modal.jsx'
import ItemFormModal from '../components/ItemFormModal.jsx'

const PAGE_SIZE = 8

/* ---------- Helper ---------- */
const rupiah = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID')

// Samakan bentuk data dari backend (nama field bisa sedikit berbeda)
function normalize(p, cats) {
  const stock = Number(p.stock ?? p.qty ?? p.quantity ?? 0)
  const min = Number(p.min_stock ?? p.minStock ?? 0)
  const catId = p.category_id ?? p.category?.id ?? null
  const catName =
    p.category_name ??
    p.category?.name ??
    (typeof p.category === 'string' ? p.category : null) ??
    cats.find((c) => String(c.id) === String(catId))?.name ??
    '-'
  return {
    id: p.id,
    name: p.name,
    category_id: catId,
    category_name: catName,
    unit: p.unit ?? p.satuan ?? '',
    price: Number(p.price ?? 0),
    stock,
    min_stock: min,
    low: p.is_low_stock ?? stock <= min
  }
}

function pageList(current, total) {
  return Array.from({ length: total }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === total || Math.abs(n - current) <= 1
  )
}

/* ---------- Halaman ---------- */
export default function Items() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [query, setQuery] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [page, setPage] = useState(1)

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
      const [p, c] = await Promise.all([api.get('/api/products'), api.get('/api/categories')])
      const cats = toList(c.data)
      setCategories(cats)
      setProducts(toList(p.data).map((x) => normalize(x, cats)))
    } catch {
      setError('Daftar barang belum bisa dimuat. Periksa koneksi dan server backend, lalu coba lagi.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Notifikasi sukses hilang sendiri setelah 3 detik
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter(
      (p) =>
        (!q || p.name.toLowerCase().includes(q)) &&
        (!catFilter || String(p.category_id) === catFilter)
    )
  }, [products, query, catFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const lowItems = products.filter((p) => p.low)

  const openAdd = () => { setEditing(null); setFormOpen(true) }
  const openEdit = (p) => { setEditing(p); setFormOpen(true) }
  const onSaved = () => { setFormOpen(false); setEditing(null); load() }

  async function confirmDelete() {
    if (deleteBusy) return
    setDeleteError('')
    setDeleteBusy(true)
    try {
      await api.delete(`/api/products/${encodeURIComponent(deleting.id)}`)
      setProducts((list) => list.filter((p) => p.id !== deleting.id)) // hilang langsung dari tabel
      setToast(`${deleting.name} sudah dihapus.`)
      setDeleting(null)
      load() // sinkronkan dengan server
    } catch (err) {
      setDeleteError(getErrorMessage(err, 'Barang belum bisa dihapus.'))
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <>
      <Topbar title="Barang" alertCount={lowItems.length} lowStock={lowItems} />
      <div className="content">
        <div className="page-head">
          <h2>Daftar Barang</h2>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={13} /> Tambah Barang
          </button>
        </div>

        <section className="card table-card">
          <div className="toolbar">
            <label className="search">
              <Search size={13} />
              <input
                type="search"
                placeholder="Cari nama barang..."
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1) }}
                aria-label="Cari nama barang"
              />
            </label>
            <label className="select">
              <LayoutGrid size={12} className="ico orange" />
              <select
                value={catFilter}
                onChange={(e) => { setCatFilter(e.target.value); setPage(1) }}
                aria-label="Filter kategori"
              >
                <option value="">Semua Kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <ChevronDown size={13} />
            </label>
            <span className="count">{filtered.length} barang ditemukan</span>
          </div>

          {error ? (
            <div className="empty" role="alert">
              {error} <button className="link-btn" onClick={load}>Coba lagi</button>
            </div>
          ) : loading && products.length === 0 ? (
            <div className="empty">Memuat data…</div>
          ) : rows.length === 0 ? (
            <div className="empty">
              {products.length === 0
                ? 'Belum ada barang. Klik "Tambah Barang" untuk memulai.'
                : 'Tidak ada barang yang cocok dengan pencarian.'}
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>No</th><th>Nama Barang</th><th>Kategori</th><th>Satuan</th>
                    <th>Harga</th><th>Stok</th><th>Stok Min</th><th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p, i) => (
                    <tr key={p.id} className={p.low ? 'low' : ''}>
                      <td className="muted">{String((current - 1) * PAGE_SIZE + i + 1).padStart(2, '0')}</td>
                      <td>
                        <div className="name-cell">
                          <Package size={13} className="ico orange" />
                          <div>
                            <strong>{p.name}</strong>
                            {p.low && <span className="tag-low">Stok Menipis</span>}
                          </div>
                        </div>
                      </td>
                      <td><span className="chip">{p.category_name}</span></td>
                      <td>{p.unit}</td>
                      <td className="price">{rupiah(p.price)}</td>
                      <td className={p.low ? 'stock-low' : 'stock-ok'}>{p.stock}</td>
                      <td>{p.min_stock}</td>
                      <td>
                        <div className="actions">
                          <button className="btn-sm btn-edit" onClick={() => openEdit(p)} aria-label={`Ubah ${p.name}`}>
                            <Pencil size={10} /> Edit
                          </button>
                          <button className="btn-sm btn-del" onClick={() => { setDeleteError(''); setDeleting(p) }} aria-label={`Hapus ${p.name}`}>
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

          {filtered.length > 0 && (
            <div className="table-foot">
              <span>Menampilkan {rows.length} dari {filtered.length} barang</span>
              <nav className="pager" aria-label="Halaman">
                <button disabled={current === 1} onClick={() => setPage(current - 1)} aria-label="Sebelumnya">
                  <ChevronLeft size={12} />
                </button>
                {pageList(current, totalPages).map((n) => (
                  <button key={n} className={n === current ? 'on' : ''} aria-current={n === current ? 'page' : undefined} onClick={() => setPage(n)}>
                    {n}
                  </button>
                ))}
                <button disabled={current === totalPages} onClick={() => setPage(current + 1)} aria-label="Berikutnya">
                  <ChevronRight size={12} />
                </button>
              </nav>
            </div>
          )}
        </section>
      </div>

      {formOpen && (
        <ItemFormModal item={editing} categories={categories} onClose={() => setFormOpen(false)} onSaved={onSaved} />
      )}

      {deleting && (
        <Modal title="Hapus barang?" onClose={() => setDeleting(null)} width={400}>
          <p className="confirm-text">
            <strong>{deleting.name}</strong> akan dihapus dari daftar barang. Tindakan ini tidak bisa dibatalkan.
          </p>
          {deleteError && <p className="field-error" role="alert">{deleteError}</p>}
          <div className="form-actions">
            <button className="btn" onClick={() => setDeleting(null)}>Batal</button>
            <button className="btn btn-danger" onClick={confirmDelete} disabled={deleteBusy}>
              {deleteBusy ? 'Menghapus…' : 'Hapus'}
            </button>
          </div>
        </Modal>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  )
}
