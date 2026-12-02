import { useCallback, useEffect, useState } from 'react'
import { Search, LayoutGrid, ChevronDown, Plus, Package, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { Topbar } from '../components/Navbar.jsx'
import ProductFormModal from './barang/ProductFormModal.jsx'
import DeleteProductModal from './barang/DeleteProductModal.jsx'
import { getProducts, getErrorMessage } from '../services/productService.js'
import { getAllCategories } from '../services/categoryService.js'
import { getDashboard } from '../services/dashboardService.js'
import { rupiah } from '../utils/format.js'
import './Barang.css'

// Nomor halaman yang ditampilkan: 1, halaman sekitar, dan halaman terakhir
function pageList(current, total) {
  return Array.from({ length: total }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === total || Math.abs(n - current) <= 1
  )
}

export default function Barang() {
  const [products, setProducts] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 8, total: 0, total_pages: 1 })
  const [categories, setCategories] = useState([])
  const [lowStock, setLowStock] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('') // query setelah jeda mengetik
  const [catFilter, setCatFilter] = useState('')
  const [page, setPage] = useState(1)

  // modal: null | { type: 'form' | 'delete', product }
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')

  // Kirim pencarian ke backend 300 ms setelah berhenti mengetik
  useEffect(() => {
    const t = setTimeout(() => { setSearch(query.trim()); setPage(1) }, 300)
    return () => clearTimeout(t)
  }, [query])

  // Kategori untuk filter & form (cukup sekali)
  useEffect(() => {
    getAllCategories().then((r) => setCategories(r.data)).catch(() => {})
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [p, d] = await Promise.all([
        getProducts({ search, categoryId: catFilter, page }),
        getDashboard().catch(() => null) // hanya untuk notifikasi stok menipis
      ])
      // Halaman terakhir kosong (mis. setelah hapus) -> mundur 1 halaman
      if (p.data.length === 0 && page > 1) return setPage(page - 1)
      setProducts(p.data)
      setMeta(p.meta)
      if (d) setLowStock(d.data.low_stock_products)
    } catch (err) {
      setError(getErrorMessage(err, 'Daftar barang belum bisa dimuat.'))
    } finally {
      setLoading(false)
    }
  }, [search, catFilter, page])

  useEffect(() => { load() }, [load])

  // Notifikasi sukses hilang sendiri setelah 3 detik
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(t)
  }, [toast])

  const afterChange = (msg) => { setModal(null); setToast(msg); load() }
  const offset = (meta.page - 1) * meta.per_page
  const filtering = Boolean(search || catFilter)

  return (
    <>
      <Topbar title="Barang" alertCount={lowStock.length} lowStock={lowStock} />
      <div className="content">
        <div className="page-head">
          <h2>Daftar Barang</h2>
          <button className="btn btn-primary" onClick={() => setModal({ type: 'form', product: null })}>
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
                onChange={(e) => setQuery(e.target.value)}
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
            <span className="count">{meta.total} barang ditemukan</span>
          </div>

          {error ? (
            <div className="empty" role="alert">
              {error} <button className="link-btn" onClick={load}>Coba lagi</button>
            </div>
          ) : loading && products.length === 0 ? (
            <div className="empty">Memuat data…</div>
          ) : products.length === 0 ? (
            <div className="empty">
              {filtering
                ? 'Tidak ada barang yang cocok dengan pencarian.'
                : 'Belum ada barang. Klik "Tambah Barang" untuk memulai.'}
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
                  {products.map((p, i) => (
                    <tr key={p.id} className={p.is_low_stock ? 'low' : ''}>
                      <td className="muted">{String(offset + i + 1).padStart(2, '0')}</td>
                      <td>
                        <div className="name-cell">
                          <Package size={13} className="ico orange" />
                          <div>
                            <strong>{p.name}</strong>
                            {p.is_low_stock && <span className="tag-low">Stok Menipis</span>}
                          </div>
                        </div>
                      </td>
                      <td><span className="chip">{p.category_name ?? '-'}</span></td>
                      <td>{p.unit}</td>
                      <td className="price">{rupiah(p.price)}</td>
                      <td className={p.is_low_stock ? 'stock-low' : 'stock-ok'}>{p.stock}</td>
                      <td>{p.min_stock}</td>
                      <td>
                        <div className="actions">
                          <button className="btn-sm btn-edit" onClick={() => setModal({ type: 'form', product: p })} aria-label={`Ubah ${p.name}`}>
                            <Pencil size={10} /> Edit
                          </button>
                          <button className="btn-sm btn-del" onClick={() => setModal({ type: 'delete', product: p })} aria-label={`Hapus ${p.name}`}>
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

          {meta.total > 0 && (
            <div className="table-foot">
              <span>Menampilkan {products.length} dari {meta.total} barang</span>
              <nav className="pager" aria-label="Halaman">
                <button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Sebelumnya">
                  <ChevronLeft size={12} />
                </button>
                {pageList(page, meta.total_pages).map((n) => (
                  <button key={n} className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} onClick={() => setPage(n)}>
                    {n}
                  </button>
                ))}
                <button disabled={page >= meta.total_pages} onClick={() => setPage(page + 1)} aria-label="Berikutnya">
                  <ChevronRight size={12} />
                </button>
              </nav>
            </div>
          )}
        </section>
      </div>

      {modal?.type === 'form' && (
        <ProductFormModal product={modal.product} categories={categories} onClose={() => setModal(null)} onSaved={afterChange} />
      )}
      {modal?.type === 'delete' && (
        <DeleteProductModal product={modal.product} onClose={() => setModal(null)} onDeleted={afterChange} />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  )
}
