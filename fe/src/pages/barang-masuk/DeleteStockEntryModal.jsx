import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import NegativeStockWarning from './NegativeStockWarning.jsx'
import { deleteStockEntry, getApiError, NEGATIVE_STOCK } from '../../services/stockEntryService.js'
import { tanggal } from '../../utils/format.js'

// Hapus catatan barang masuk -> stok barang berkurang sebanyak jumlah catatan.
export default function DeleteStockEntryModal({ entry, onClose, onDeleted }) {
  const [error, setError] = useState(null) // { message, field, code }
  const [deleting, setDeleting] = useState(false)

  const remove = async (force = false) => {
    setDeleting(true)
    if (!force) setError(null)
    try {
      const r = await deleteStockEntry(entry.id, { force })
      onDeleted(`Catatan dihapus. Stok ${r.data.product_name} sekarang ${r.data.current_stock} ${r.data.unit}`)
    } catch (err) {
      setError(getApiError(err, 'Gagal menghapus catatan barang masuk.'))
    } finally {
      setDeleting(false)
    }
  }

  const negative = error?.code === NEGATIVE_STOCK

  return (
    <Modal title="Hapus Barang Masuk" onClose={onClose}>
      <p className="pm-text">
        Hapus catatan <strong>{entry.product_name} +{entry.quantity} {entry.unit}</strong> dari{' '}
        <strong>{entry.supplier_name}</strong> ({tanggal(entry.date)})? Stok {entry.product_name} akan
        berkurang {entry.quantity} {entry.unit}.
      </p>

      {error && !negative && <p className="pm-alert">{error.message}</p>}

      {negative ? (
        <NegativeStockWarning
          message={error.message}
          busy={deleting}
          confirmLabel="Hapus & jadikan stok 0"
          onCancel={onClose}
          onConfirm={() => remove(true)}
        />
      ) : (
        <div className="pm-modal-actions">
          <button className="pm-btn ghost" onClick={onClose}>Batal</button>
          <button className="pm-btn danger" onClick={() => remove(false)} disabled={deleting}>
            {deleting ? 'Menghapus...' : 'Hapus'}
          </button>
        </div>
      )}
    </Modal>
  )
}
