import { useState } from 'react'
import { Save, X } from 'lucide-react'
import { Button, Field, Input, Modal, ModalActions, Textarea } from '../../components/ui/index.js'
import { createCustomer, updateCustomer, getApiError } from '../../services/customerService.js'

// customer = null -> tambah, customer = {...} -> edit
// defaultName = isi awal nama saat tambah (mis. dari kotak pencarian di Kasbon)
// onSaved(pesan, pelangganYangDisimpan)
export default function CustomerFormModal({ customer, onClose, onSaved, defaultName = '' }) {
  const [form, setForm] = useState({
    name: customer?.name ?? defaultName,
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
      const r = customer ? await updateCustomer(customer.id, form) : await createCustomer(form)
      onSaved(customer ? 'Pelanggan berhasil diperbarui' : 'Pelanggan berhasil ditambahkan', r.data)
    } catch (err) {
      setError(getApiError(err, 'Gagal menyimpan pelanggan.'))
    } finally {
      setSaving(false)
    }
  }

  const errOf = (key) => (error?.field === key ? error.message : null)

  return (
    <Modal title={customer ? 'Edit Pelanggan' : 'Tambah Pelanggan'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <Field label="Nama Pelanggan" htmlFor="cu-name" error={errOf('name')}>
          <Input id="cu-name" value={form.name} onChange={set('name')} placeholder="mis. Bu Sari" autoFocus invalid={!!errOf('name')} />
        </Field>
        <Field label="No. Telepon" htmlFor="cu-phone" error={errOf('phone')}>
          <Input id="cu-phone" value={form.phone} onChange={set('phone')} placeholder="mis. 0812 9087 6655" inputMode="tel" invalid={!!errOf('phone')} />
        </Field>
        <Field label="Alamat" htmlFor="cu-address" error={errOf('address')}>
          <Textarea id="cu-address" rows={3} value={form.address} onChange={set('address')} placeholder="Alamat pelanggan" invalid={!!errOf('address')} />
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
