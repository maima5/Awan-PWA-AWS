import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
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
    <Modal title="Hapus Barang Keluar" onClose={onClose}>
      <p className="pm-text">
        Hapus catatan <strong>{entry.product_name} -{entry.quantity} {entry.unit}</strong> ({tanggal(entry.date)})?
        Stok {entry.product_name} akan bertambah kembali {entry.quantity} {entry.unit}.
      </p>
      {error && <p className="pm-alert">{error.message}</p>}
      <div className="pm-modal-actions">
        <button className="pm-btn ghost" onClick={onClose}>Batal</button>
        <button className="pm-btn danger" onClick={remove} disabled={deleting}>{deleting ? 'Menghapus...' : 'Hapus'}</button>
      </div>
    </Modal>
  )
}
