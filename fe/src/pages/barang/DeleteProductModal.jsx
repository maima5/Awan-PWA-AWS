import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { deleteProduct, getErrorMessage } from '../../services/productService.js'

export default function DeleteProductModal({ product, onClose, onDeleted }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function confirm() {
    if (busy) return
    setError('')
    setBusy(true)
    try {
      await deleteProduct(product.id)
      onDeleted(`${product.name} sudah dihapus.`)
    } catch (err) {
      // mis. 409: barang sudah punya riwayat barang masuk / keluar / kasbon
      setError(getErrorMessage(err, 'Barang belum bisa dihapus.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Hapus barang?" onClose={onClose} width={400}>
      <p className="confirm-text">
        <strong>{product.name}</strong> akan dihapus dari daftar barang. Tindakan ini tidak bisa dibatalkan.
      </p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="form-actions">
        <button className="btn" onClick={onClose}>Batal</button>
        <button className="btn btn-danger" onClick={confirm} disabled={busy}>
          {busy ? 'Menghapus…' : 'Hapus'}
        </button>
      </div>
    </Modal>
  )
}
