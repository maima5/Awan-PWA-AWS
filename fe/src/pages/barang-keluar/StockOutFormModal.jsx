import { useState } from 'react'
import { Save, X } from 'lucide-react'
import { Button, Field, Input, Modal, ModalActions, Select, Stepper } from '../../components/ui/index.js'
import { updateStockOut, getApiError, REASONS } from '../../services/stockOutService.js'
import { todayISO } from '../../utils/date.js'

// Edit catatan barang keluar. Stok disesuaikan oleh backend.
export default function StockOutFormModal({ entry, products, onClose, onSaved }) {
  const [form, setForm] = useState({
    product_id: String(entry.product_id),
    quantity: String(entry.quantity),
    date: entry.date,
    reason: entry.reason
  })
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  const setValue = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (error) setError(null)
  }
  const set = (key) => (e) => setValue(key, e.target.value)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const r = await updateStockOut(entry.id, form)
      onSaved(`Catatan diperbarui. Stok ${r.data.product_name ?? 'barang'} sekarang ${r.data.current_stock ?? '-'} ${r.data.unit ?? ''}`.trim())
    } catch (err) {
      setError(getApiError(err, 'Gagal menyimpan perubahan.'))
    } finally {
      setSaving(false)
    }
  }

  const errOf = (key) => (error?.field === key ? error.message : null)

  return (
    <Modal title="Edit Barang Keluar" onClose={onClose}>
      <form onSubmit={submit} noValidate className="form">
        <Field label="Barang" htmlFor="so-product" error={errOf('product_id')}>
          <Select id="so-product" value={form.product_id} onChange={set('product_id')}>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <div className="form-grid">
          <Field label="Jumlah" error={errOf('quantity')}>
            <Stepper value={form.quantity} onChange={(v) => setValue('quantity', v)} />
          </Field>
          <Field label="Alasan" htmlFor="so-reason" error={errOf('reason')}>
            <Select id="so-reason" value={form.reason} onChange={set('reason')}>
              {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Tanggal" htmlFor="so-date" error={errOf('date')}>
          <Input id="so-date" type="date" value={form.date} max={todayISO()} onChange={set('date')} />
        </Field>
        {error && !error.field && <p className="alert">{error.message}</p>}
        <ModalActions>
          <Button icon={X} onClick={onClose}>Batal</Button>
          <Button type="submit" variant="primary" icon={Save} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</Button>
        </ModalActions>
      </form>
    </Modal>
  )
}
