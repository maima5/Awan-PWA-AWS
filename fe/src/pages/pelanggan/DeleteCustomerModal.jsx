import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { deleteCustomer, getApiError } from '../../services/customerService.js'
import { rupiah } from '../../utils/format.js'

// Pelanggan hanya bisa dihapus jika tidak punya kasbon BELUM LUNAS.
// Kasbon yang sudah lunas tetap tersimpan sebagai riwayat (dengan nama pelanggan).
export default function DeleteCustomerModal({ customer, onClose, onDeleted }) {
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const hasUnpaid = customer.unpaid_total > 0

  const confirm = async () => {
    setDeleting(true)
    setError('')
    try {
      await deleteCustomer(customer.id)
      onDeleted('Pelanggan berhasil dihapus')
    } catch (err) {
      // mis. 409: pelanggan masih punya kasbon belum lunas
      setError(getApiError(err, 'Gagal menghapus pelanggan.').message)
    } finally {
      setDeleting(false)
    }
  }

  if (hasUnpaid) {
    return (
      <Modal title="Pelanggan belum bisa dihapus" onClose={onClose}>
        <p className="pm-text">
          <strong>{customer.name}</strong> masih punya kasbon belum lunas sebesar{' '}
          <strong>{rupiah(customer.unpaid_total)}</strong>. Lunasi kasbonnya dulu, lalu coba lagi.
        </p>
        <div className="pm-modal-actions">
          <button className="pm-btn ghost" onClick={onClose}>Mengerti</button>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Hapus Pelanggan" onClose={onClose}>
      <p className="pm-text">
        Yakin ingin menghapus <strong>{customer.name}</strong>? Riwayat kasbon yang sudah lunas tetap
        tersimpan. Tindakan ini tidak bisa dibatalkan.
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
