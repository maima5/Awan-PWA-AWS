import { useState } from 'react'
import { Trash2, X, Check } from 'lucide-react'
import { Button, Modal, ModalActions } from '../../components/ui/index.js'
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
      <Modal title="Pelanggan belum bisa dihapus" onClose={onClose} size="sm">
        <p className="modal-text">
          <strong>{customer.name}</strong> masih punya kasbon belum lunas sebesar{' '}
          <strong>{rupiah(customer.unpaid_total)}</strong>. Lunasi kasbonnya dulu, lalu coba lagi.
        </p>
        <ModalActions>
          <Button icon={Check} onClick={onClose}>Mengerti</Button>
        </ModalActions>
      </Modal>
    )
  }

  return (
    <Modal title="Hapus pelanggan?" onClose={onClose} size="sm">
      <p className="modal-text">
        Yakin ingin menghapus <strong>{customer.name}</strong>? Riwayat kasbon yang sudah lunas tetap
        tersimpan. Tindakan ini tidak bisa dibatalkan.
      </p>
      {error && <p className="alert">{error}</p>}
      <ModalActions>
        <Button icon={X} onClick={onClose}>Batal</Button>
        <Button variant="danger" icon={Trash2} onClick={confirm} disabled={deleting}>{deleting ? 'Menghapus...' : 'Hapus'}</Button>
      </ModalActions>
    </Modal>
  )
}
