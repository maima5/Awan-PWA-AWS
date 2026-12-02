import { useEffect, useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { getCustomerDebts, getApiError } from '../../services/customerService.js'
import { rupiah, tanggal } from '../../utils/format.js'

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
    <Modal title={`Kasbon — ${customer.name}`} onClose={onClose} wide>
      {result && (
        <div className="pm-summary">
          <div><span>Kasbon Belum Lunas</span><strong>{rows.length}</strong></div>
          <div><span>Total Tagihan</span><strong>{rupiah(result.total_unpaid)}</strong></div>
          <div><span>No. Telepon</span><strong>{customer.phone}</strong></div>
        </div>
      )}
      {error && <p className="pm-alert">{error}</p>}

      <div className="pm-table-scroll">
        <table className="pm-table">
          <thead>
            <tr><th>Tanggal</th><th>Barang</th><th>Jumlah</th><th>Jatuh Tempo</th><th>Nominal</th><th>Status</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="pm-empty">Memuat...</td></tr>}
            {!loading && !error && rows.length === 0 && (
              <tr><td colSpan={6} className="pm-empty">Tidak ada kasbon yang belum lunas.</td></tr>
            )}
            {rows.map((d) => (
              <tr key={d.id}>
                <td>{tanggal(d.date)}</td>
                <td>{d.product_name}</td>
                <td>{d.quantity} {d.unit}</td>
                <td>{tanggal(d.due_date)}</td>
                <td>{rupiah(d.amount)}</td>
                <td>
                  <span className={`pm-badge ${d.display_status === 'Lewat Tempo' ? 'late' : 'wait'}`}>
                    {d.display_status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  )
}
