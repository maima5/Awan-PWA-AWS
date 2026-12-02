import { useState } from 'react'
import { Save, X } from 'lucide-react'
import { Button, Field, Input, Modal, ModalActions } from '../../components/ui/index.js'
import { createCategory, updateCategory, getErrorMessage } from '../../services/categoryService.js'

// category = null -> tambah; category = {...} -> ubah
export default function CategoryFormModal({ category, existingNames, onClose, onSaved }) {
  const editing = Boolean(category)
  const [name, setName] = useState(category?.name ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const value = name.trim()
    if (!value) return setError('Nama kategori wajib diisi.')
    const dupe = existingNames.some(
      (n) => n.toLowerCase() === value.toLowerCase() && n.toLowerCase() !== (category?.name ?? '').toLowerCase()
    )
    if (dupe) return setError('Nama kategori sudah dipakai.')

    setSaving(true)
    setError('')
    try {
      if (editing) await updateCategory(category.id, { name: value })
      else await createCategory({ name: value })
      onSaved(editing ? `Kategori ${value} diperbarui.` : `Kategori ${value} ditambahkan.`)
    } catch (err) {
      setError(getErrorMessage(err, 'Kategori belum bisa disimpan.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={editing ? 'Edit Kategori' : 'Tambah Kategori'} onClose={onClose} size="sm">
      <form className="form" onSubmit={submit} noValidate>
        <Field label="Nama Kategori" htmlFor="c-name" error={error}>
          <Input
            id="c-name"
            autoFocus
            placeholder="Contoh: Makanan"
            value={name}
            onChange={(e) => { setName(e.target.value); setError('') }}
            invalid={!!error}
          />
        </Field>
        <ModalActions>
          <Button icon={X} onClick={onClose}>Batal</Button>
          <Button type="submit" variant="primary" icon={Save} disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</Button>
        </ModalActions>
      </form>
    </Modal>
  )
}
