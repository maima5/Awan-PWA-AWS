import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Plus, Package, Pencil, Trash2, PackagePlus, Clock, Check } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import {
  Badge, Button, Card, IconInput, Modal, ModalActions, PageHeader, Pager, Select, Table, TableState,
  Toast, useToast, rowNo, ICON_SM, ICON_MD
} from '../components/ui/index.js'
import ProductFormModal from './barang/ProductFormModal.jsx'
import DeleteProductModal from './barang/DeleteProductModal.jsx'
import { getProducts, getErrorMessage } from '../services/productService.js'
import { getAllCategories } from '../services/categoryService.js'
import { rupiah } from '../utils/format.js'

// Satuan tampil bersama angka stok ("24 Karung"), jadi tidak perlu kolom sendiri
const COLUMNS = ['No', 'Nama Barang', 'Kategori', 'Harga Jual', 'Stok Sekarang', 'Stok Min', 'Aksi']

export default function Barang() {
  const [products, setProducts] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 8, total: 0, total_pages: 1 })
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('') // query setelah jeda mengetik
  const [catFilter, setCatFilter] = useState('')
  const [page, setPage] = useState(1)

  // modal: null | { type: 'form' | 'delete' | 'next', product }
  //   'next' = tanya setelah barang baru disimpan: mau langsung catat stok?
  const [modal, setModal] = useState(null)
  const [toast, showToast] = useToast()
  const navigate = useNavigate()
  // ?filter=stok-menipis (mis. dari lonceng) -> hanya barang stok menipis. URL = sumber kebenaran,
  // jadi klik lonceng saat sudah di halaman Barang juga langsung memfilter.
  const [searchParams, setSearchParams] = useSearchParams()
  const lowOnly = searchParams.get('filter') === 'stok-menipis'
  const setLowOnly = (on) => {
    setPage(1)
    setSearchParams(on ? { filter: 'stok-menipis' } : {}, { replace: true })
  }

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
      const p = await getProducts({ search, categoryId: catFilter, lowStock: lowOnly, page })
      // Halaman terakhir kosong (mis. setelah hapus) -> mundur 1 halaman
      if (p.data.length === 0 && page > 1) return setPage(page - 1)
      setProducts(p.data)
      setMeta(p.meta)
    } catch (err) {
      setError(getErrorMessage(err, 'Daftar barang belum bisa dimuat.'))
    } finally {
      setLoading(false)
    }
  }, [search, catFilter, lowOnly, page])

  useEffect(() => { load() }, [load])

  const afterChange = (msg) => { setModal(null); showToast(msg); load() }

  // Barang baru tersimpan -> tawarkan langsung catat stok yang datang
  const afterSave = (msg, saved, isNew) => {
    load()
    showToast(msg)
    setModal(isNew && saved ? { type: 'next', product: saved } : null)
  }

  // Buka Barang Masuk dengan barang ini sudah terpilih
  const addStock = (p) => navigate(`/barang-masuk?product_id=${p.id}`)

  const offset = (meta.page - 1) * meta.per_page
  const filtering = Boolean(search || catFilter || lowOnly)

  return (
    <AppLayout title="Barang">
      <PageHeader
        title="Daftar Barang"
        subtitle="Nama barang dan harga jual. Stok bertambah lewat Barang Masuk."
        actions={<Button variant="primary" icon={Plus} onClick={() => setModal({ type: 'form', product: null })}>Tambah Barang</Button>}
      />

      <Card
        clip
        footer={meta.total > 0 && (
          <>
            <span>Menampilkan {products.length} dari {meta.total} barang</span>
            <Pager page={page} totalPages={meta.total_pages} onChange={setPage} />
          </>
        )}
      >
        <div className="toolbar">
          <IconInput
            icon={Search}
            type="search"
            placeholder="Cari nama barang..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari nama barang"
          />
          <Select value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1) }} aria-label="Filter kategori">
            <option value="">Semua Kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select value={lowOnly ? 'stok-menipis' : ''} onChange={(e) => setLowOnly(e.target.value === 'stok-menipis')} aria-label="Filter stok">
            <option value="">Semua Stok</option>
            <option value="stok-menipis">Stok Menipis</option>
          </Select>
          <span className="toolbar-count">{meta.total} barang ditemukan</span>
        </div>

        {error && (
          <p className="alert" role="alert">
            {error} <Button variant="link" onClick={load}>Coba lagi</Button>
          </p>
        )}

        <Table columns={COLUMNS}>
          {loading && products.length === 0 && <TableState colSpan={COLUMNS.length}>Memuat data…</TableState>}
          {!loading && !error && products.length === 0 && (
            <TableState colSpan={COLUMNS.length}>
              {filtering ? 'Tidak ada barang yang cocok dengan pencarian.' : 'Belum ada barang. Klik "Tambah Barang" untuk memulai.'}
            </TableState>
          )}
          {products.map((p, i) => {
            const empty = p.stock === 0
            const low = !empty && p.is_low_stock
            return (
              <tr key={p.id} className={empty || low ? 'has-badge' : ''}>
                <td className="row-no">{rowNo(offset + i + 1)}</td>
                <td>
                  <div className="cell-stack">
                    <span className="cell-name"><Package size={ICON_SM} />{p.name}</span>
                    {empty && <Badge width="sm">Belum ada stok</Badge>}
                    {low && <Badge tone="warn" width="sm">Stok menipis</Badge>}
                  </div>
                </td>
                <td><Badge width="sm">{p.category_name ?? '-'}</Badge></td>
                <td className="nowrap strong">{rupiah(p.price)}</td>
                <td className="nowrap strong">{p.stock} {p.unit}</td>
                <td>{p.min_stock}</td>
                <td>
                  <div className="actions">
                    <Button variant="edit" icon={PackagePlus} onClick={() => addStock(p)} aria-label={`Tambah stok ${p.name}`}>Tambah Stok</Button>
                    <Button variant="edit" icon={Pencil} onClick={() => setModal({ type: 'form', product: p })} aria-label={`Edit ${p.name}`}>Edit</Button>
                    <Button variant="delete" icon={Trash2} onClick={() => setModal({ type: 'delete', product: p })} aria-label={`Hapus ${p.name}`}>Hapus</Button>
                  </div>
                </td>
              </tr>
            )
          })}
        </Table>
      </Card>

      {modal?.type === 'form' && (
        <ProductFormModal product={modal.product} categories={categories} onClose={() => setModal(null)} onSaved={afterSave} />
      )}
      {modal?.type === 'delete' && (
        <DeleteProductModal product={modal.product} onClose={() => setModal(null)} onDeleted={afterChange} />
      )}
      {modal?.type === 'next' && (
        <Modal title="Barang tersimpan" onClose={() => setModal(null)} size="sm" className="rf-good">
          <div className="rf-body">
            <span className="status-icon status-icon--success" aria-hidden="true"><Check size={ICON_MD} /></span>
            <p className="modal-text">
              <strong>{modal.product.name}</strong> sudah masuk daftar barang dengan stok 0.
              Mau langsung catat stok yang datang?
            </p>
          </div>
          <ModalActions>
            <Button icon={Clock} onClick={() => setModal(null)}>Nanti saja</Button>
            <Button variant="primary" icon={PackagePlus} onClick={() => addStock(modal.product)} autoFocus>Catat stok sekarang</Button>
          </ModalActions>
        </Modal>
      )}
      <Toast toast={toast} />
    </AppLayout>
  )
}
