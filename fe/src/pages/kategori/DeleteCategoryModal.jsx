import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { deleteCategory, getErrorMessage } from '../../services/categoryService.js'

// Kategori yang masih punya barang tidak bisa dihapus (backend juga menolak dengan 409).
export default function DeleteCategoryModal({ category, onClose, onDeleted }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const used = category.product_count > 0

  async function confirm() {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      await deleteCategory(category.id)
      onDeleted(`Kategori ${category.name} sudah dihapus.`)
    } catch (err) {
      setError(getErrorMessage(err, 'Kategori belum bisa dihapus.'))
    } finally {
      setBusy(false)
    }
  }

  if (used) {
    return (
      <Modal title="Kategori belum bisa dihapus" onClose={onClose} width={400}>
        <p className="confirm-text">
          <strong>{category.name}</strong> masih berisi {category.product_count} barang.
          Pindahkan atau hapus barangnya dulu, lalu coba lagi.
        </p>
        <div className="form-actions">
          <button className="btn" onClick={onClose}>Mengerti</button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Hapus kategori?" onClose={onClose} width={400}>
      <p className="confirm-text">
        Kategori <strong>{category.name}</strong> akan dihapus. Tindakan ini tidak bisa dibatalkan.
      </p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="btn" onClick={onClose}>Batal</button>
        <button className="btn btn-danger" onClick={confirm} disabled={busy}>
          {busy ? 'Menghapus…' : 'Hapus'}
        </button>
      </div>
    </Modal>
  )
}
