import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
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
    <Modal title={editing ? 'Ubah Kategori' : 'Tambah Kategori'} onClose={onClose} width={440}>
      <form className="form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="c-name">Nama Kategori</label>
          <input
            id="c-name"
            autoFocus
            placeholder="Contoh: Makanan"
            value={name}
            onChange={(e) => { setName(e.target.value); setError('') }}
            aria-invalid={!!error}
          />
          {error && <span className="field-error" role="alert">{error}</span>}
        </div>
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>Batal</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
