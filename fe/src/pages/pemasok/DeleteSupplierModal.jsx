import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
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
    <Modal title="Hapus Pemasok" onClose={onClose}>
      <p className="pm-text">
        Yakin ingin menghapus <strong>{supplier.name}</strong>? Tindakan ini tidak bisa dibatalkan.
      </p>
      {error && <p className="pm-alert">{error}</p>}
      <div className="pm-modal-actions">
        <button className="pm-btn ghost" onClick={onClose}>Batal</button>
        <button className="pm-btn danger" onClick={confirm} disabled={deleting}>
          {deleting ? 'Menghapus...' : 'Hapus'}
        </button>
      </div>
    </Modal>
  )
}
