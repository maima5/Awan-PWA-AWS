import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import NegativeStockWarning from './NegativeStockWarning.jsx'
import { updateStockEntry, getApiError, NEGATIVE_STOCK } from '../../services/stockEntryService.js'
import { todayISO } from '../../utils/date.js'

// Edit catatan barang masuk. Form berisi data lama; stok disesuaikan backend.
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

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    if (error) setError(null)
  }

  const save = async (force = false) => {
    setSaving(true)
    if (!force) setError(null)
    try {
      const r = await updateStockEntry(entry.id, form, { force })
      onSaved(`Catatan diperbarui. Stok ${r.data.product_name} sekarang ${r.data.current_stock} ${r.data.unit}`)
    } catch (err) {
      setError(getApiError(err, 'Gagal menyimpan perubahan.'))
    } finally {
      setSaving(false)
    }
  }

  const submit = (e) => { e.preventDefault(); save(false) }
  const negative = error?.code === NEGATIVE_STOCK
  const fieldErr = (key) => error?.field === key && <small className="pm-field-error">{error.message}</small>

  return (
    <Modal title="Edit Barang Masuk" onClose={onClose}>
      <form onSubmit={submit} noValidate className="pm-form">
        <label>
          Barang
          <select className="bm-input" value={form.product_id} onChange={set('product_id')} disabled={negative}>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {fieldErr('product_id')}
        </label>

        <label>
          Pemasok
          <select className="bm-input" value={form.supplier_id} onChange={set('supplier_id')} disabled={negative}>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {fieldErr('supplier_id')}
        </label>

        <div className="bm-two">
          <label>
            Jumlah
            <input type="number" min="1" className="bm-input" value={form.quantity} onChange={set('quantity')} disabled={negative} />
            {fieldErr('quantity')}
          </label>
          <label>
            Harga Beli
            <input type="number" min="1" className="bm-input" value={form.buy_price} onChange={set('buy_price')} disabled={negative} />
            {fieldErr('buy_price')}
          </label>
        </div>

        <label>
          Tanggal
          <input type="date" className="bm-input" value={form.date} max={todayISO()} onChange={set('date')} disabled={negative} />
          {fieldErr('date')}
        </label>

        {error && !error.field && !negative && <p className="pm-alert">{error.message}</p>}

        {negative ? (
          <NegativeStockWarning
            message={error.message}
            busy={saving}
            confirmLabel="Simpan & jadikan stok 0"
            onCancel={() => setError(null)}
            onConfirm={() => save(true)}
          />
        ) : (
          <div className="pm-modal-actions">
            <button type="button" className="pm-btn ghost" onClick={onClose}>Batal</button>
            <button type="submit" className="pm-btn primary" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        )}
      </form>
    </Modal>
  )
}
