import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pencil, Trash2, Save, Download } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import {
  Badge, Button, Card, Field, Input, MoneyInput, Note, PageHeader, Pager, SearchSelect, Select, Stepper,
  Table, TableState, Toast, useToast, rowNo
} from '../components/ui/index.js'
import StockEntryFormModal from './barang-masuk/StockEntryFormModal.jsx'
import DeleteStockEntryModal from './barang-masuk/DeleteStockEntryModal.jsx'
import { AddPreviewBox } from './barang-masuk/StockPreview.jsx'
import { addPreview } from './barang-masuk/stockMath.js'
import { getStockEntries, createStockEntry, getProducts, getApiError } from '../services/stockEntryService.js'
import { getSuppliers } from '../services/supplierService.js'
import { getAllCategories } from '../services/categoryService.js'
import { rupiah, tanggal } from '../utils/format.js'
import { todayISO } from '../utils/date.js'

const COLUMNS = ['No', 'Tanggal', 'Barang', 'Pemasok', 'Jumlah', 'Harga Beli', 'Subtotal', 'Aksi']

// Tanggal default = hari ini (WIB). product_id awal bisa dari URL (?product_id=3), mis. dari tombol
// "Tambah Stok" di halaman Barang.
const emptyForm = (productId = '') => ({ product_id: productId, supplier_id: '', quantity: '1', buy_price: '', date: todayISO() })
// Stok minimum default 10, sama seperti data lain
const emptyNewProduct = (name = '', categoryId = '') => ({ name, category_id: categoryId, unit: '', price: '', min_stock: '10' })

export default function BarangMasuk() {
  const [params, setParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(() => emptyForm(params.get('product_id') || ''))
  // newProduct = null -> pilih barang yang sudah ada; {...} -> isi barang baru di form yang sama
  const [newProduct, setNewProduct] = useState(null)
  const [error, setError] = useState(null) // { message, field }
  const [saving, setSaving] = useState(false)
  const [toast, showToast] = useToast()

  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 8, total: 0, total_pages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')

  // modal: null | { type: 'edit' | 'delete', entry }
  const [modal, setModal] = useState(null)

  // Daftar barang, pemasok, kategori (dimuat ulang setelah stok berubah)
  const loadOptions = useCallback(async () => {
    try {
      const [p, s, c] = await Promise.all([
        getProducts({ per_page: 100 }),
        getSuppliers({ per_page: 100 }),
        getAllCategories()
      ])
      setProducts(p.data)
      setSuppliers(s.data)
      setCategories(c.data)
      // Pemasok awal = yang pertama (sama seperti sebelumnya). Barang TIDAK dipilih otomatis.
      setForm((f) => ({ ...f, supplier_id: f.supplier_id || (s.data[0]?.id ?? '') }))
    } catch (err) {
      setError(getApiError(err, 'Daftar barang / pemasok belum bisa dimuat. Periksa koneksi, lalu muat ulang halaman.'))
    }
  }, [])

  useEffect(() => { loadOptions() }, [loadOptions])

  // product_id dari URL sudah dipakai -> hapus dari URL supaya tidak terpilih lagi setelah simpan
  useEffect(() => {
    if (params.get('product_id')) setParams({}, { replace: true })
  }, [params, setParams])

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
      setListError(getApiError(err, 'Riwayat barang masuk belum bisa dimuat.').message)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { loadHistory() }, [loadHistory])

  const setValue = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (error) setError(null)
  }
  const setNew = (key, value) => {
    setNewProduct((np) => ({ ...np, [key]: value }))
    if (error) setError(null)
  }

  const selected = products.find((p) => String(p.id) === String(form.product_id)) || null
  const productOptions = useMemo(
    () => products.map((p) => ({ value: p.id, label: p.name, hint: `Stok: ${p.stock} ${p.unit}` })),
    [products]
  )

  const startNewProduct = (typed = '') => {
    setNewProduct(emptyNewProduct(typed, String(categories[0]?.id ?? '')))
    setValue('product_id', '')
  }

  // Pratinjau: barang lama -> stok sekarang; barang baru -> mulai dari 0
  const preview = newProduct
    ? addPreview({ name: newProduct.name.trim(), unit: newProduct.unit.trim() || 'satuan', stock: 0 }, form.quantity)
    : selected
      ? addPreview(selected, form.quantity)
      : null

  // Cek ringan di browser dengan pesan yang menjelaskan apa yang harus dilakukan
  function check() {
    if (newProduct) {
      if (!newProduct.name.trim()) return { field: 'new_product.name', message: 'Tulis nama barang barunya.' }
      if (!newProduct.category_id) return { field: 'new_product.category_id', message: 'Pilih kategori barang baru.' }
      if (!newProduct.unit.trim()) return { field: 'new_product.unit', message: 'Tulis satuannya, mis. Bungkus atau Karung.' }
      if (!(Number(newProduct.price) >= 1)) return { field: 'new_product.price', message: 'Isi harga jual barang baru.' }
    } else if (!form.product_id) {
      return { field: 'product_id', message: 'Pilih barang dulu. Jika belum ada di daftar, klik "+ Barang belum ada? Tambah barang baru".' }
    }
    if (!form.supplier_id) return { field: 'supplier_id', message: 'Pilih pemasok yang mengirim barang.' }
    if (!(Number(form.quantity) >= 1)) return { field: 'quantity', message: 'Jumlah minimal 1.' }
    if (!(Number(form.buy_price) >= 1)) return { field: 'buy_price', message: 'Isi harga beli per satuan, mis. 65.000.' }
    return null
  }

  const submit = async (e) => {
    e.preventDefault()
    const problem = check()
    if (problem) return setError(problem)

    setSaving(true)
    setError(null)
    try {
      const body = {
        supplier_id: Number(form.supplier_id),
        quantity: Number(form.quantity),
        buy_price: Number(form.buy_price),
        ...(form.date ? { date: form.date } : {}), // kosong -> backend pakai hari ini
        ...(newProduct
          ? {
              new_product: {
                name: newProduct.name.trim(),
                category_id: Number(newProduct.category_id),
                unit: newProduct.unit.trim(),
                price: Number(newProduct.price),
                min_stock: Number(newProduct.min_stock) || 0
              }
            }
          : { product_id: Number(form.product_id) })
      }
      const { data: d } = await createStockEntry(body)
      showToast(
        (d.new_product_created ? `Barang ${d.product_name} tersimpan. ` : '') +
        `Stok ${d.product_name} bertambah ${d.quantity}. Sekarang ${d.current_stock} ${d.unit}.`
      )
      setForm((f) => ({ ...emptyForm(), supplier_id: f.supplier_id }))
      setNewProduct(null)
      if (page === 1) loadHistory()
      else setPage(1)
      loadOptions()
    } catch (err) {
      setError(getApiError(err, 'Stok datang belum bisa disimpan. Periksa isian, lalu coba lagi.'))
    } finally {
      setSaving(false)
    }
  }

  // Setelah edit / hapus: muat ulang riwayat dan daftar barang
  const afterChange = (msg) => {
    setModal(null)
    showToast(msg)
    loadHistory()
    loadOptions()
  }

  const errOf = (key) => (error?.field === key ? error.message : null)
  const productOf = (entry) => products.find((p) => p.id === entry.product_id) || null
  const unitLabel = selected?.unit?.toLowerCase() || newProduct?.unit?.trim().toLowerCase() || 'satuan'

  return (
    <AppLayout title="Barang Masuk">
      <PageHeader title="Barang Masuk" subtitle="Catat stok yang datang dari pemasok. Stok barang akan bertambah otomatis." />

      {/* ====== Form catat stok datang ====== */}
      <Card title="Catat Stok Datang" icon={Download}>
        <form onSubmit={submit} noValidate className="form entry-form">
          {newProduct ? (
            <div className="group">
              <div className="group-head">
                <span className="group-title">Data barang baru</span>
                <Button variant="link" onClick={() => setNewProduct(null)}>Pilih barang yang sudah ada</Button>
              </div>
              <div className="form-grid">
                <Field label="Nama barang" htmlFor="bm-product" error={errOf('new_product.name')} className="span-all">
                  <Input id="bm-product" autoFocus placeholder="Contoh: Teh Celup Sariwangi" value={newProduct.name} onChange={(e) => setNew('name', e.target.value)} invalid={!!errOf('new_product.name')} />
                </Field>
                <Field label="Kategori" htmlFor="bm-cat" error={errOf('new_product.category_id')}>
                  <Select id="bm-cat" value={newProduct.category_id} onChange={(e) => setNew('category_id', e.target.value)} invalid={!!errOf('new_product.category_id')}>
                    {categories.length === 0 && <option value="">Belum ada kategori</option>}
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                </Field>
                <Field label="Satuan" htmlFor="bm-unit" error={errOf('new_product.unit')}>
                  <Input id="bm-unit" placeholder="Bungkus, botol, karung…" value={newProduct.unit} onChange={(e) => setNew('unit', e.target.value)} invalid={!!errOf('new_product.unit')} />
                </Field>
                <Field label="Harga jual" error={errOf('new_product.price')}>
                  <MoneyInput value={newProduct.price} onChange={(v) => setNew('price', v)} invalid={!!errOf('new_product.price')} />
                </Field>
                <Field label="Stok minimum" error={errOf('new_product.min_stock')}>
                  <Stepper min={0} label="Stok minimum" value={newProduct.min_stock} onChange={(v) => setNew('min_stock', v)} />
                </Field>
              </div>
            </div>
          ) : (
            <Field label="Barang yang datang" htmlFor="bm-product" error={errOf('product_id')}>
              <SearchSelect
                id="bm-product"
                ariaLabel="Cari barang"
                placeholder="Ketik nama barang, mis. beras"
                value={form.product_id}
                options={productOptions}
                onChange={(v) => setValue('product_id', v)}
                invalid={!!errOf('product_id')}
                emptyText="Barang tidak ditemukan."
                action={{ label: '+ Barang belum ada? Tambah barang baru', onSelect: startNewProduct }}
              />
            </Field>
          )}

          <div className="form-grid">
            <Field label="Pemasok" htmlFor="bm-supplier" error={errOf('supplier_id')}>
              <Select id="bm-supplier" value={form.supplier_id} onChange={(e) => setValue('supplier_id', e.target.value)} invalid={!!errOf('supplier_id')}>
                <option value="">Pilih pemasok</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
            <Field label="Tanggal datang" htmlFor="bm-date" error={errOf('date')}>
              <Input id="bm-date" type="date" value={form.date} max={todayISO()} onChange={(e) => setValue('date', e.target.value)} />
            </Field>
            <Field label="Jumlah datang" error={errOf('quantity')}>
              <Stepper value={form.quantity} onChange={(v) => setValue('quantity', v)} invalid={!!errOf('quantity')} />
            </Field>
            <Field label={`Harga beli per ${unitLabel}`} error={errOf('buy_price')}>
              <MoneyInput value={form.buy_price} onChange={(v) => setValue('buy_price', v)} invalid={!!errOf('buy_price')} />
            </Field>
          </div>

          {preview ? (
            <AddPreviewBox preview={preview} isNew={Boolean(newProduct)} />
          ) : (
            <Note><p>Pilih barang untuk melihat stok sekarang dan stok setelah disimpan.</p></Note>
          )}

          <div className="entry-foot">
            {error && !error.field && <p className="alert" role="alert">{error.message}</p>}
            <Button type="submit" variant="primary" icon={Save} disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan Stok Datang'}</Button>
          </div>
        </form>
      </Card>

      {/* ====== Riwayat barang masuk ====== */}
      <Card
        title="Riwayat Stok Datang"
        clip
        actions={<Badge tone="warn">{meta.total} catatan</Badge>}
        footer={
          <>
            <span>Menampilkan {rows.length} dari {meta.total} catatan</span>
            <Pager page={page} totalPages={meta.total_pages} onChange={setPage} />
          </>
        }
      >
        {listError && <p className="alert">{listError}</p>}
        <Table columns={COLUMNS}>
          {loading && <TableState colSpan={COLUMNS.length}>Memuat data...</TableState>}
          {!loading && !listError && rows.length === 0 && (
            <TableState colSpan={COLUMNS.length}>Belum ada stok datang yang dicatat.</TableState>
          )}
          {!loading && rows.map((r, i) => (
            <tr key={r.id}>
              <td className="row-no">{rowNo((meta.page - 1) * meta.per_page + i + 1)}</td>
              <td className="nowrap">{tanggal(r.date)}</td>
              <td className="strong">{r.product_name}</td>
              <td>{r.supplier_name}</td>
              <td><Badge tone="success" width="sm">+{r.quantity} {r.unit}</Badge></td>
              <td className="nowrap">{rupiah(r.buy_price)}</td>
              <td className="nowrap">{rupiah(r.subtotal)}</td>
              <td>
                <div className="actions">
                  <Button variant="edit" icon={Pencil} aria-label={`Edit catatan ${r.product_name}`} onClick={() => setModal({ type: 'edit', entry: r })}>Edit</Button>
                  <Button variant="delete" icon={Trash2} aria-label={`Hapus catatan ${r.product_name}`} onClick={() => setModal({ type: 'delete', entry: r })}>Hapus</Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Card>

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
        <DeleteStockEntryModal
          entry={modal.entry}
          product={productOf(modal.entry)}
          onClose={() => setModal(null)}
          onDeleted={afterChange}
        />
      )}
      <Toast toast={toast} />
    </AppLayout>
  )
}
