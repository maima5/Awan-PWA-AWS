import { useState } from 'react'
import { Trash2, X, Check } from 'lucide-react'
import { Button, Modal, ModalActions } from '../../components/ui/index.js'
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
      <Modal title="Kategori belum bisa dihapus" onClose={onClose} size="sm">
        <p className="modal-text">
          <strong>{category.name}</strong> masih berisi {category.product_count} barang.
          Pindahkan atau hapus barangnya dulu, lalu coba lagi.
        </p>
        <ModalActions>
          <Button icon={Check} onClick={onClose}>Mengerti</Button>
        </ModalActions>
      </Modal>
    )
  }

  return (
    <Modal title="Hapus kategori?" onClose={onClose} size="sm">
      <p className="modal-text">
        Kategori <strong>{category.name}</strong> akan dihapus. Tindakan ini tidak bisa dibatalkan.
      </p>
      {error && <p className="alert" role="alert">{error}</p>}
      <ModalActions>
        <Button icon={X} onClick={onClose}>Batal</Button>
        <Button variant="danger" icon={Trash2} onClick={confirm} disabled={busy}>{busy ? 'Menghapus…' : 'Hapus'}</Button>
      </ModalActions>
    </Modal>
  )
}
