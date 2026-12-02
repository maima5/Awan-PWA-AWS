import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { deleteCustomer, getApiError } from '../../services/customerService.js'

export default function DeleteCustomerModal({ customer, onClose, onDeleted }) {
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const confirm = async () => {
    setDeleting(true)
    setError('')
    try {
      await deleteCustomer(customer.id)
      onDeleted('Pelanggan berhasil dihapus')
    } catch (err) {
      // mis. 409: pelanggan masih punya data kasbon
      setError(getApiError(err, 'Gagal menghapus pelanggan.').message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal title="Hapus Pelanggan" onClose={onClose}>
      <p className="pm-text">
        Yakin ingin menghapus <strong>{customer.name}</strong>? Tindakan ini tidak bisa dibatalkan.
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
