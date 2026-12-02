import { useState } from 'react'
import { Save, X } from 'lucide-react'
import { Button, Field, Input, Modal, ModalActions, Textarea } from '../../components/ui/index.js'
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

  const errOf = (key) => (error?.field === key ? error.message : null)

  return (
    <Modal title={supplier ? 'Edit Pemasok' : 'Tambah Pemasok'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <Field label="Nama Pemasok" htmlFor="s-name" error={errOf('name')}>
          <Input id="s-name" value={form.name} onChange={set('name')} placeholder="mis. CV Sumber Makmur" autoFocus invalid={!!errOf('name')} />
        </Field>
        <Field label="No. Telepon" htmlFor="s-phone" error={errOf('phone')}>
          <Input id="s-phone" value={form.phone} onChange={set('phone')} placeholder="mis. 0812 3344 5566" inputMode="tel" invalid={!!errOf('phone')} />
        </Field>
        <Field label="Alamat" htmlFor="s-address" error={errOf('address')}>
          <Textarea id="s-address" rows={3} value={form.address} onChange={set('address')} placeholder="Alamat lengkap pemasok" invalid={!!errOf('address')} />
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
