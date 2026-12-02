import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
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
      onDeleted('Catatan kasbon dihapus')
    } catch (err) {
      setError(getApiError(err, 'Gagal menghapus kasbon.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal title="Hapus Kasbon" onClose={onClose}>
      <p className="pm-text">
        Hapus kasbon <strong>{debt.customer_name}</strong> — {debt.product_name} × {debt.quantity}{' '}
        ({rupiah(debt.amount)}, {tanggal(debt.date)})?
      </p>
      {error && <p className="pm-alert">{error.message}</p>}
      <div className="pm-modal-actions">
        <button className="pm-btn ghost" onClick={onClose}>Batal</button>
        <button className="pm-btn danger" onClick={remove} disabled={deleting}>{deleting ? 'Menghapus...' : 'Hapus'}</button>
      </div>
    </Modal>
  )
}
