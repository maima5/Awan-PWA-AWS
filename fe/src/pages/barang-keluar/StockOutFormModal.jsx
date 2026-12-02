import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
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

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    if (error) setError(null)
  }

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

  const fieldErr = (key) => error?.field === key && <small className="pm-field-error">{error.message}</small>

  return (
    <Modal title="Edit Barang Keluar" onClose={onClose}>
      <form onSubmit={submit} noValidate className="pm-form">
        <label>
          Barang
          <select className="bm-input" value={form.product_id} onChange={set('product_id')}>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {fieldErr('product_id')}
        </label>
        <div className="bm-two">
          <label>
            Jumlah
            <input type="number" min="1" className="bm-input" value={form.quantity} onChange={set('quantity')} />
            {fieldErr('quantity')}
          </label>
          <label>
            Alasan
            <select className="bm-input" value={form.reason} onChange={set('reason')}>
              {REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
            {fieldErr('reason')}
          </label>
        </div>
        <label>
          Tanggal
          <input type="date" className="bm-input" value={form.date} max={todayISO()} onChange={set('date')} />
          {fieldErr('date')}
        </label>
        {error && !error.field && <p className="pm-alert">{error.message}</p>}
        <div className="pm-modal-actions">
          <button type="button" className="pm-btn ghost" onClick={onClose}>Batal</button>
          <button type="submit" className="pm-btn primary" disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
        </div>
      </form>
    </Modal>
  )
}
