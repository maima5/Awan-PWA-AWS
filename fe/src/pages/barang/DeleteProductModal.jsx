import { useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { Button, Modal, ModalActions } from '../../components/ui/index.js'
import { deleteProduct, getErrorMessage } from '../../services/productService.js'

export default function DeleteProductModal({ product, onClose, onDeleted }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function confirm() {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      await deleteProduct(product.id)
      onDeleted(`Berhasil dihapus. ${product.name} sudah tidak ada di daftar.`)
    } catch (err) {
      // mis. 409: barang masih punya catatan barang masuk / kasbon belum lunas
      setError(getErrorMessage(err, 'Barang belum bisa dihapus. Coba lagi.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Hapus barang?" onClose={onClose} size="sm">
      <p className="modal-text">
        <strong>{product.name}</strong> akan dihapus dari daftar barang. Tindakan ini tidak bisa dibatalkan.
      </p>
      {error && <p className="alert" role="alert">{error}</p>}
      <ModalActions>
        <Button icon={X} onClick={onClose}>Batal</Button>
        <Button variant="danger" icon={Trash2} onClick={confirm} disabled={busy}>{busy ? 'Menghapus…' : 'Ya, hapus'}</Button>
      </ModalActions>
    </Modal>
  )
}
