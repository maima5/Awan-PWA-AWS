import { useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { Button, Modal, ModalActions } from '../../components/ui/index.js'
import { deleteSupplier, getApiError } from '../../services/supplierService.js'

export default function DeleteSupplierModal({ supplier, onClose, onDeleted }) {
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const confirm = async () => {
    setDeleting(true)
    setError('')
    try {
      await deleteSupplier(supplier.id)
      onDeleted('Pemasok berhasil dihapus')
    } catch (err) {
      // mis. 409: pemasok masih punya riwayat barang masuk
      setError(getApiError(err, 'Gagal menghapus pemasok.').message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal title="Hapus pemasok?" onClose={onClose} size="sm">
      <p className="modal-text">
        Yakin ingin menghapus <strong>{supplier.name}</strong>? Tindakan ini tidak bisa dibatalkan.
      </p>
      {error && <p className="alert">{error}</p>}
      <ModalActions>
        <Button icon={X} onClick={onClose}>Batal</Button>
        <Button variant="danger" icon={Trash2} onClick={confirm} disabled={deleting}>{deleting ? 'Menghapus...' : 'Hapus'}</Button>
      </ModalActions>
    </Modal>
  )
}
