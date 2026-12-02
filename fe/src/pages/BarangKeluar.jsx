import { useCallback, useEffect, useState } from 'react'
import { Upload, Package, Wallet, Pencil, Trash2, Save } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import {
  Badge, Button, Card, Field, Input, PageHeader, Pager, Select, Stepper, Table, TableState, Toast, useToast, rowNo, ICON_SM
} from '../components/ui/index.js'
import StockOutFormModal from './barang-keluar/StockOutFormModal.jsx'
import DeleteStockOutModal from './barang-keluar/DeleteStockOutModal.jsx'
import {
  getStockOuts, createStockOut, getProducts, getApiError, REASONS, reasonLabel, isDebtRow
} from '../services/stockOutService.js'
import { tanggal } from '../utils/format.js'
import { todayISO } from '../utils/date.js'

const COLUMNS = ['No', 'Tanggal', 'Barang', 'Jumlah', 'Alasan', 'Aksi']
// Warna alasan: terjual = sukses, rusak/kedaluwarsa = bahaya, kasbon & lainnya = netral
const REASON_TONE = { sold: 'success', damaged: 'danger', expired: 'danger' }

const emptyForm = () => ({ product_id: '', quantity: '1', date: todayISO(), reason: REASONS[0].value })

export default function BarangKeluar() {
  const [products, setProducts] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState(null) // { message, field }
  const [saving, setSaving] = useState(false)
  const [toast, showToast] = useToast()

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

  const selected = products.find((p) => String(p.id) === String(form.product_id))

  const setValue = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (error?.field === key || (error && !error.field)) setError(null)
  }
  const set = (key) => (e) => setValue(key, e.target.value)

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
      showToast(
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
    showToast(msg)
    loadHistory()
    loadOptions()
  }

  const errOf = (key) => (error?.field === key ? error.message : null)
  const lowSelected = selected && selected.stock <= (selected.min_stock ?? 0)

  return (
    <AppLayout title="Barang Keluar">
      <PageHeader title="Barang Keluar" subtitle="Catat barang yang terjual, rusak, atau kedaluwarsa. Stok barang akan berkurang otomatis." />

      {/* ====== Form catat barang keluar ====== */}
      <Card title="Catat Barang Keluar" icon={Upload}>
        <form onSubmit={submit} noValidate className="form entry-form">
          <div className="out-form">
            <Field
              label="Barang"
              htmlFor="bk-product"
              error={errOf('product_id')}
              hint={selected && <>Stok saat ini: <strong className={lowSelected ? 'stock-left' : ''}>{selected.stock}</strong></>}
            >
              <Select id="bk-product" value={form.product_id} onChange={set('product_id')}>
                <option value="">Pilih barang</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name} — stok {p.stock}</option>)}
              </Select>
            </Field>
            <Field label="Jumlah" error={errOf('quantity')}>
              <Stepper value={form.quantity} onChange={(v) => setValue('quantity', v)} invalid={!!errOf('quantity')} />
            </Field>
            <Field label="Tanggal" htmlFor="bk-date" error={errOf('date')}>
              <Input id="bk-date" type="date" value={form.date} max={todayISO()} onChange={set('date')} />
            </Field>
            <Field label="Alasan" htmlFor="bk-reason" error={errOf('reason')}>
              <Select id="bk-reason" value={form.reason} onChange={set('reason')}>
                {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </Select>
            </Field>
          </div>
          <div className="entry-foot">
            {error && !error.field && <p className="alert">{error.message}</p>}
            <Button type="submit" variant="primary" icon={Save} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
          </div>
        </form>
      </Card>

      {/* ====== Riwayat barang keluar ====== */}
      <Card
        title="Riwayat Barang Keluar"
        clip
        actions={<Badge tone="warn">{meta.total} catatan</Badge>}
        footer={
          <>
            <span>Baris Kasbon hanya bisa diubah dari menu Kasbon</span>
            <Pager page={page} totalPages={meta.total_pages} onChange={setPage} />
          </>
        }
      >
        {listError && <p className="alert">{listError}</p>}
        <Table columns={COLUMNS}>
          {loading && <TableState colSpan={COLUMNS.length}>Memuat data...</TableState>}
          {!loading && !listError && rows.length === 0 && <TableState colSpan={COLUMNS.length}>Belum ada barang keluar.</TableState>}
          {!loading && rows.map((r, i) => {
            const debt = isDebtRow(r)
            const Icon = debt ? Wallet : Package
            return (
              <tr key={r.id}>
                <td className="row-no">{rowNo((meta.page - 1) * meta.per_page + i + 1)}</td>
                <td className="nowrap">{tanggal(r.date)}</td>
                <td><span className="cell-name"><Icon size={ICON_SM} />{r.product_name}</span></td>
                <td><Badge tone="danger" width="sm">-{r.quantity}</Badge></td>
                <td><Badge tone={debt ? 'neutral' : REASON_TONE[r.reason] ?? 'neutral'} width="sm">{reasonLabel(r)}</Badge></td>
                <td>
                  {debt ? (
                    <span className="cell-muted">Ubah lewat menu Kasbon</span>
                  ) : (
                    <div className="actions">
                      <Button variant="edit" icon={Pencil} aria-label={`Edit barang keluar ${r.product_name}`} onClick={() => setModal({ type: 'edit', entry: r })}>Edit</Button>
                      <Button variant="delete" icon={Trash2} aria-label={`Hapus barang keluar ${r.product_name}`} onClick={() => setModal({ type: 'delete', entry: r })}>Hapus</Button>
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </Table>
      </Card>

      {modal?.type === 'edit' && (
        <StockOutFormModal entry={modal.entry} products={products} onClose={() => setModal(null)} onSaved={afterChange} />
      )}
      {modal?.type === 'delete' && (
        <DeleteStockOutModal entry={modal.entry} onClose={() => setModal(null)} onDeleted={afterChange} />
      )}
      <Toast toast={toast} />
    </AppLayout>
  )
}
