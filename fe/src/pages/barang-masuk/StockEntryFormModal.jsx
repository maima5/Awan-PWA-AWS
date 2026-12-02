import { useMemo, useState } from 'react'
import { Save, X } from 'lucide-react'
import { Button, Field, Input, Modal, ModalActions, MoneyInput, SearchSelect, Select, Stepper } from '../../components/ui/index.js'
import NegativeStockWarning from './NegativeStockWarning.jsx'
import { ChangeList } from './StockPreview.jsx'
import { editPreview } from './stockMath.js'
import { updateStockEntry, getApiError, NEGATIVE_STOCK } from '../../services/stockEntryService.js'
import { todayISO } from '../../utils/date.js'

// Ubah catatan barang masuk. Form berisi data lama; stok disesuaikan backend.
// Pratinjau menunjukkan perubahan stok SEBELUM disimpan.
export default function StockEntryFormModal({ entry, products, suppliers, onClose, onSaved }) {
  const [form, setForm] = useState({
    product_id: String(entry.product_id),
    supplier_id: String(entry.supplier_id),
    quantity: String(entry.quantity),
    buy_price: String(entry.buy_price),
    date: entry.date
  })
  const [error, setError] = useState(null) // { message, field, code }
  const [saving, setSaving] = useState(false)

  const setValue = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (error) setError(null)
  }

  const byId = (id) => products.find((p) => String(p.id) === String(id)) || null
  const changes = editPreview({
    oldProduct: byId(entry.product_id),
    newProduct: byId(form.product_id),
    oldQty: entry.quantity,
    newQty: form.quantity
  })
  const options = useMemo(
    () => products.map((p) => ({ value: p.id, label: p.name, hint: `Stok: ${p.stock} ${p.unit}` })),
    [products]
  )

  const save = async (force = false) => {
    setSaving(true)
    if (!force) setError(null)
    try {
      const r = await updateStockEntry(entry.id, form, { force })
      onSaved(`Berhasil disimpan. Stok ${r.data.product_name} sekarang ${r.data.current_stock} ${r.data.unit}.`)
    } catch (err) {
      setError(getApiError(err, 'Perubahan belum bisa disimpan. Periksa isian, lalu coba lagi.'))
    } finally {
      setSaving(false)
    }
  }

  const submit = (e) => { e.preventDefault(); save(false) }
  const negative = error?.code === NEGATIVE_STOCK
  const errOf = (key) => (error?.field === key ? error.message : null)

  return (
    <Modal title="Edit Catatan Stok Datang" onClose={onClose}>
      <form onSubmit={submit} noValidate className="form">
        <Field label="Barang" htmlFor="edit-product" error={errOf('product_id')}>
          <SearchSelect
            id="edit-product"
            ariaLabel="Cari barang"
            value={form.product_id}
            options={options}
            onChange={(v) => setValue('product_id', String(v))}
            disabled={negative}
          />
        </Field>

        <Field label="Pemasok" htmlFor="edit-supplier" error={errOf('supplier_id')}>
          <Select id="edit-supplier" value={form.supplier_id} onChange={(e) => setValue('supplier_id', e.target.value)} disabled={negative}>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>

        <div className="form-grid">
          <Field label="Jumlah datang" error={errOf('quantity')}>
            <Stepper value={form.quantity} onChange={(v) => setValue('quantity', v)} disabled={negative} />
          </Field>
          <Field label="Harga beli" error={errOf('buy_price')}>
            <MoneyInput value={form.buy_price} onChange={(v) => setValue('buy_price', v)} disabled={negative} />
          </Field>
        </div>

        <Field label="Tanggal datang" htmlFor="edit-date" error={errOf('date')}>
          <Input id="edit-date" type="date" value={form.date} max={todayISO()} onChange={(e) => setValue('date', e.target.value)} disabled={negative} />
        </Field>

        <ChangeList changes={changes} />

        {error && !error.field && !negative && <p className="alert" role="alert">{error.message}</p>}

        {negative ? (
          <NegativeStockWarning
            message={error.message}
            busy={saving}
            confirmLabel="Simpan & jadikan stok 0"
            onCancel={() => setError(null)}
            onConfirm={() => save(true)}
          />
        ) : (
          <ModalActions>
            <Button icon={X} onClick={onClose}>Batal</Button>
            <Button type="submit" variant="primary" icon={Save} disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan Perubahan'}</Button>
          </ModalActions>
        )}
      </form>
    </Modal>
  )
}
