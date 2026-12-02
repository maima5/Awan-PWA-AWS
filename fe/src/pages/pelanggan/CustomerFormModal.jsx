import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { createCustomer, updateCustomer, getApiError } from '../../services/customerService.js'

// customer = null -> tambah, customer = {...} -> edit
export default function CustomerFormModal({ customer, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: customer?.name ?? '',
    phone: customer?.phone ?? '',
    address: customer?.address ?? ''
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
      if (customer) await updateCustomer(customer.id, form)
      else await createCustomer(form)
      onSaved(customer ? 'Pelanggan berhasil diperbarui' : 'Pelanggan berhasil ditambahkan')
    } catch (err) {
      setError(getApiError(err, 'Gagal menyimpan pelanggan.'))
    } finally {
      setSaving(false)
    }
  }

  const fieldErr = (key) => error?.field === key && <small className="pm-field-error">{error.message}</small>

  return (
    <Modal title={customer ? 'Edit Pelanggan' : 'Tambah Pelanggan'} onClose={onClose}>
      <form onSubmit={submit} className="pm-form">
        <label>
          Nama Pelanggan
          <input value={form.name} onChange={set('name')} placeholder="mis. Bu Sari" autoFocus />
          {fieldErr('name')}
        </label>
        <label>
          No. Telepon
          <input value={form.phone} onChange={set('phone')} placeholder="mis. 0812 9087 6655" inputMode="tel" />
          {fieldErr('phone')}
        </label>
        <label>
          Alamat
          <textarea rows={3} value={form.address} onChange={set('address')} placeholder="Alamat pelanggan" />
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
