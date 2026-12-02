import { useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { Button, Modal, ModalActions, Note } from '../../components/ui/index.js'
import NegativeStockWarning from './NegativeStockWarning.jsx'
import { deleteStockEntry, getApiError, NEGATIVE_STOCK } from '../../services/stockEntryService.js'
import { tanggal } from '../../utils/format.js'

// Hapus catatan barang masuk -> stok barang berkurang sebanyak jumlah catatan.
// product = barang terkini (untuk pratinjau stok), boleh null jika belum dimuat.
export default function DeleteStockEntryModal({ entry, product, onClose, onDeleted }) {
  const [error, setError] = useState(null) // { message, field, code }
  const [deleting, setDeleting] = useState(false)

  const remove = async (force = false) => {
    setDeleting(true)
    if (!force) setError(null)
    try {
      const r = await deleteStockEntry(entry.id, { force })
      onDeleted(`Berhasil dihapus. Stok ${r.data.product_name} sekarang ${r.data.current_stock} ${r.data.unit}.`)
    } catch (err) {
      setError(getApiError(err, 'Catatan belum bisa dihapus. Coba lagi.'))
    } finally {
      setDeleting(false)
    }
  }

  const negative = error?.code === NEGATIVE_STOCK
  const before = product?.stock
  const after = before == null ? null : before - entry.quantity
  const minus = after != null && after < 0

  return (
    <Modal title="Hapus catatan stok datang?" onClose={onClose} size="sm">
      <p className="modal-text">
        Catatan: <strong>{entry.product_name} +{entry.quantity} {entry.unit}</strong> dari {entry.supplier_name},{' '}
        {tanggal(entry.date)}.
      </p>

      <Note tone={minus ? 'danger' : 'warn'} icon={Trash2}>
        <p>
          {before == null ? (
            <>Stok {entry.product_name} akan berkurang {entry.quantity}. Lanjutkan?</>
          ) : (
            <>
              Stok <strong>{entry.product_name}</strong> akan berkurang {entry.quantity}{' '}
              (<strong>{before} → {minus ? 0 : after}</strong>). Lanjutkan?
            </>
          )}
        </p>
        {minus && <p>Stok sekarang lebih kecil dari jumlah catatan ini, jadi stok akan dijadikan 0.</p>}
      </Note>

      {error && !negative && <p className="alert" role="alert">{error.message}</p>}

      {negative ? (
        <NegativeStockWarning
          message={error.message}
          busy={deleting}
          confirmLabel="Hapus & jadikan stok 0"
          onCancel={onClose}
          onConfirm={() => remove(true)}
        />
      ) : (
        <ModalActions>
          <Button icon={X} onClick={onClose}>Batal</Button>
          <Button variant="danger" icon={Trash2} onClick={() => remove(false)} disabled={deleting}>{deleting ? 'Menghapus…' : 'Ya, hapus'}</Button>
        </ModalActions>
      )}
    </Modal>
  )
}
