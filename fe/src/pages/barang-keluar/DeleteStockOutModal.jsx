import { useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { Button, Modal, ModalActions } from '../../components/ui/index.js'
import { deleteStockOut, getApiError } from '../../services/stockOutService.js'
import { tanggal } from '../../utils/format.js'

// Hapus catatan barang keluar -> stok barang dikembalikan sebanyak jumlah catatan.
export default function DeleteStockOutModal({ entry, onClose, onDeleted }) {
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const remove = async () => {
    setDeleting(true)
    setError(null)
    try {
      const r = await deleteStockOut(entry.id)
      onDeleted(`Catatan dihapus. Stok ${r.data?.product_name ?? entry.product_name} sekarang ${r.data?.current_stock ?? '-'} ${r.data?.unit ?? entry.unit ?? ''}`.trim())
    } catch (err) {
      setError(getApiError(err, 'Gagal menghapus catatan barang keluar.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Modal title="Hapus barang keluar?" onClose={onClose} size="sm">
      <p className="modal-text">
        Hapus catatan <strong>{entry.product_name} -{entry.quantity} {entry.unit}</strong> ({tanggal(entry.date)})?
        Stok {entry.product_name} akan bertambah kembali {entry.quantity} {entry.unit}.
      </p>
      {error && <p className="alert">{error.message}</p>}
      <ModalActions>
        <Button icon={X} onClick={onClose}>Batal</Button>
        <Button variant="danger" icon={Trash2} onClick={remove} disabled={deleting}>{deleting ? 'Menghapus...' : 'Hapus'}</Button>
      </ModalActions>
    </Modal>
  )
}
