import { X } from 'lucide-react'
import { Button, ModalActions, Note } from '../../components/ui/index.js'

// Peringatan saat backend membalas NEGATIVE_STOCK (stok akan minus). Merah = bahaya.
// Pengguna bisa membatalkan, atau melanjutkan dengan stok dijadikan 0 (force=true).
export default function NegativeStockWarning({ message, busy, confirmLabel, onCancel, onConfirm }) {
  return (
    <>
      <Note tone="danger" role="alert">
        <p>
          <strong>{message}.</strong> Barangnya sudah ada yang terjual / keluar. Jika dilanjutkan, stok akan dijadikan 0.
        </p>
      </Note>
      <ModalActions>
        <Button icon={X} onClick={onCancel} disabled={busy}>Batal</Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>{busy ? 'Memproses…' : confirmLabel}</Button>
      </ModalActions>
    </>
  )
}
