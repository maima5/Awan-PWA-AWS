import { useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { Button, Modal, ModalActions } from '../../components/ui/index.js'
import { deleteDebt, getApiError } from '../../services/debtService.js'
import { rupiah, tanggal } from '../../utils/format.js'

export default function DeleteDebtModal({ debt, onClose, onDeleted }) {
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const remove = async () => {
    setDeleting(true)
    setError(null)
    try {
      await deleteDebt(debt.id)
      onDeleted('Berhasil dihapus. Catatan kasbon sudah tidak ada di daftar.')
    } catch (err) {
      setError(getApiError(err, 'Kasbon belum bisa dihapus. Coba lagi.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal title="Hapus kasbon?" onClose={onClose} size="sm">
      <p className="modal-text">
        Hapus kasbon <strong>{debt.customer_name}</strong>: {debt.items_summary} ({rupiah(debt.amount)}, {tanggal(debt.date)})?
        Tindakan ini tidak bisa dibatalkan.
      </p>
      {error && <p className="alert" role="alert">{error.message}</p>}
      <ModalActions>
        <Button icon={X} onClick={onClose}>Batal</Button>
        <Button variant="danger" icon={Trash2} onClick={remove} disabled={deleting}>{deleting ? 'Menghapus…' : 'Ya, hapus'}</Button>
      </ModalActions>
    </Modal>
  )
}
