import { useEffect, useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { getSupplierHistory, getSuppliers, getApiError } from '../../services/supplierService.js'
import { rupiah, tanggal } from '../../utils/format.js'

// supplier = objek pemasok -> riwayat 1 pemasok. supplier = null -> semua riwayat (ada filter).
export default function SupplierHistoryModal({ supplier, onClose }) {
  const [supplierId, setSupplierId] = useState(supplier?.id ?? '')
  const [options, setOptions] = useState([])
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Daftar pemasok untuk dropdown filter (hanya di mode "semua riwayat")
  useEffect(() => {
    if (supplier) return
    getSuppliers({ per_page: 100 }).then((r) => setOptions(r.data)).catch(() => {})
  }, [supplier])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getSupplierHistory({ supplierId, page })
      .then((r) => {
        if (cancelled) return
        setRows(r.data)
        setMeta(r.meta)
        setError('')
      })
      .catch((err) => !cancelled && setError(getApiError(err, 'Gagal memuat riwayat.').message))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [supplierId, page])

  return (
    <Modal title={supplier ? `Riwayat — ${supplier.name}` : 'Semua Riwayat Pemasok'} onClose={onClose} wide>
      {!supplier && (
        <select
          className="pm-select"
          value={supplierId}
          onChange={(e) => { setSupplierId(e.target.value); setPage(1) }}
        >
          <option value="">Semua pemasok</option>
          {options.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      )}

      {meta && (
        <div className="pm-summary">
          <div><span>Total Transaksi</span><strong>{meta.total_transactions}</strong></div>
          <div><span>Total Barang</span><strong>{meta.total_quantity}</strong></div>
          <div><span>Total Belanja</span><strong>{rupiah(meta.total_spent)}</strong></div>
        </div>
      )}

      {error && <p className="pm-alert">{error}</p>}

      <div className="pm-table-scroll">
        <table className="pm-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              {!supplierId && <th>Pemasok</th>}
              <th>Barang</th>
              <th>Jumlah</th>
              <th>Harga Beli</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="pm-empty">Memuat...</td></tr>}
            {!loading && rows.length === 0 && <tr><td colSpan={6} className="pm-empty">Belum ada riwayat barang masuk.</td></tr>}
            {!loading && rows.map((r) => (
              <tr key={r.id}>
                <td>{tanggal(r.date)}</td>
                {!supplierId && <td>{r.supplier_name}</td>}
                <td>{r.product_name}</td>
                <td>{r.quantity} {r.unit}</td>
                <td>{rupiah(r.buy_price)}</td>
                <td>{rupiah(r.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta && meta.total_pages > 1 && (
        <div className="pm-pager" style={{ marginTop: 12 }}>
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</button>
          <span className="pm-page-num">{page} / {meta.total_pages}</span>
          <button disabled={page >= meta.total_pages} onClick={() => setPage(page + 1)}>›</button>
        </div>
      )}
    </Modal>
  )
}
