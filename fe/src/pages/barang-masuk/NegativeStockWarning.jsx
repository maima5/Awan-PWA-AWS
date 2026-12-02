// Peringatan saat backend membalas NEGATIVE_STOCK (stok akan minus).
// Pengguna bisa membatalkan, atau melanjutkan dengan stok dijadikan 0 (force=true).
export default function NegativeStockWarning({ message, busy, confirmLabel, onCancel, onConfirm }) {
  return (
    <div className="bm-warn" role="alert">
      <p>
        <strong>{message}.</strong> Jika dilanjutkan, stok akan dijadikan 0.
      </p>
      <div className="pm-modal-actions">
        <button type="button" className="pm-btn ghost" onClick={onCancel} disabled={busy}>Batal</button>
        <button type="button" className="pm-btn danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Memproses...' : confirmLabel}
        </button>
      </div>
    </div>
  )
}
