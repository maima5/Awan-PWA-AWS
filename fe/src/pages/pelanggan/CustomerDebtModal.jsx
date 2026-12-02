import { useEffect, useState } from 'react'
import { Badge, Modal, Table, TableState, rowNo } from '../../components/ui/index.js'
import { getCustomerDebts, getApiError } from '../../services/customerService.js'
import { statusTone } from '../../services/debtService.js'
import { rupiah, tanggal } from '../../utils/format.js'

const COLUMNS = ['No', 'Tanggal', 'Barang', 'Jumlah', 'Jatuh Tempo', 'Nominal', 'Status']

// Daftar kasbon BELUM LUNAS milik satu pelanggan
export default function CustomerDebtModal({ customer, onClose }) {
  const [result, setResult] = useState(null) // { total_unpaid, rows }
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getCustomerDebts(customer.id)
      .then((r) => setResult(r.data))
      .catch((err) => setError(getApiError(err, 'Gagal memuat kasbon.').message))
      .finally(() => setLoading(false))
  }, [customer.id])

  const rows = result?.rows ?? []

  return (
    <Modal title={`Kasbon — ${customer.name}`} onClose={onClose} size="lg">
      {result && (
        <div className="tiles">
          <div className="tile"><span>Kasbon Belum Lunas</span><strong>{rows.length}</strong></div>
          <div className="tile"><span>Total Tagihan</span><strong>{rupiah(result.total_unpaid)}</strong></div>
          <div className="tile"><span>No. Telepon</span><strong>{customer.phone}</strong></div>
        </div>
      )}
      {error && <p className="alert">{error}</p>}

      <div className="receipt">
        <Table columns={COLUMNS}>
          {loading && <TableState colSpan={7}>Memuat...</TableState>}
          {!loading && !error && rows.length === 0 && <TableState colSpan={7}>Tidak ada kasbon yang belum lunas.</TableState>}
          {rows.map((d, i) => (
            <tr key={d.id}>
              <td className="row-no">{rowNo(i + 1)}</td>
              <td className="nowrap">{tanggal(d.date)}</td>
              {/* Satu kasbon = satu nota berisi beberapa barang */}
              <td title={(d.items ?? []).map((it) => `${it.product_name} × ${it.quantity}`).join(', ')}>{d.items_summary}</td>
              <td className="nowrap">{d.item_count} barang</td>
              <td className="nowrap">{tanggal(d.due_date)}</td>
              <td className="nowrap strong">{rupiah(d.amount)}</td>
              <td><Badge tone={statusTone(d)} width="sm">{d.display_status}</Badge></td>
            </tr>
          ))}
        </Table>
      </div>
    </Modal>
  )
}
