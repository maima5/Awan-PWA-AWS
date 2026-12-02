import { useEffect, useState } from 'react'
import { Modal, Pager, Select, Table, TableState, rowNo } from '../../components/ui/index.js'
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

  const columns = ['No', 'Tanggal', ...(supplierId ? [] : ['Pemasok']), 'Barang', 'Jumlah', 'Harga Beli', 'Subtotal']
  const offset = meta ? (meta.page - 1) * meta.per_page : 0

  return (
    <Modal title={supplier ? `Riwayat — ${supplier.name}` : 'Semua Riwayat Pemasok'} onClose={onClose} size="lg">
      {!supplier && (
        <Select value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setPage(1) }} aria-label="Pilih pemasok">
          <option value="">Semua pemasok</option>
          {options.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      )}

      {meta && (
        <div className="tiles">
          <div className="tile"><span>Total Transaksi</span><strong>{meta.total_transactions}</strong></div>
          <div className="tile"><span>Total Barang</span><strong>{meta.total_quantity}</strong></div>
          <div className="tile"><span>Total Belanja</span><strong>{rupiah(meta.total_spent)}</strong></div>
        </div>
      )}

      {error && <p className="alert">{error}</p>}

      <div className="receipt">
        <Table columns={columns}>
          {loading && <TableState colSpan={columns.length}>Memuat...</TableState>}
          {!loading && rows.length === 0 && <TableState colSpan={columns.length}>Belum ada riwayat barang masuk.</TableState>}
          {!loading && rows.map((r, i) => (
            <tr key={r.id}>
              <td className="row-no">{rowNo(offset + i + 1)}</td>
              <td className="nowrap">{tanggal(r.date)}</td>
              {!supplierId && <td>{r.supplier_name}</td>}
              <td>{r.product_name}</td>
              <td className="nowrap">{r.quantity} {r.unit}</td>
              <td className="nowrap">{rupiah(r.buy_price)}</td>
              <td className="nowrap">{rupiah(r.subtotal)}</td>
            </tr>
          ))}
        </Table>
      </div>

      {meta && meta.total_pages > 1 && <Pager compact page={page} totalPages={meta.total_pages} onChange={setPage} />}
    </Modal>
  )
}
