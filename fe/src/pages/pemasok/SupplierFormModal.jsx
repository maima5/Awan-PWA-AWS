import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { createSupplier, updateSupplier, getApiError } from '../../services/supplierService.js'

// supplier = null -> tambah, supplier = {...} -> edit
export default function SupplierFormModal({ supplier, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: supplier?.name ?? '',
    phone: supplier?.phone ?? '',
    address: supplier?.address ?? ''
  })
  const [error, setError] = useState(null) // { message, field }
  const [saving, setSaving] = useState(false)

  const set = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value })
    if (error?.field === key) setError(null)
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      if (supplier) await updateSupplier(supplier.id, form)
      else await createSupplier(form)
      onSaved(supplier ? 'Pemasok berhasil diperbarui' : 'Pemasok berhasil ditambahkan')
    } catch (err) {
      setError(getApiError(err, 'Gagal menyimpan pemasok.'))
    } finally {
      setSaving(false)
    }
  }

  const fieldErr = (key) => error?.field === key && <small className="pm-field-error">{error.message}</small>

  return (
    <Modal title={supplier ? 'Edit Pemasok' : 'Tambah Pemasok'} onClose={onClose}>
      <form onSubmit={submit} className="pm-form">
        <label>
          Nama Pemasok
          <input value={form.name} onChange={set('name')} placeholder="mis. CV Sumber Makmur" autoFocus />
          {fieldErr('name')}
        </label>
        <label>
          No. Telepon
          <input value={form.phone} onChange={set('phone')} placeholder="mis. 0812 3344 5566" inputMode="tel" />
          {fieldErr('phone')}
        </label>
        <label>
          Alamat
          <textarea rows={3} value={form.address} onChange={set('address')} placeholder="Alamat lengkap pemasok" />
          {fieldErr('address')}
        </label>
        {error && !error.field && <p className="pm-alert">{error.message}</p>}
        <div className="pm-modal-actions">
          <button type="button" className="pm-btn ghost" onClick={onClose}>Batal</button>
          <button type="submit" className="pm-btn primary" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
