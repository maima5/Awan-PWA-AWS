import { Table, rowNo } from '../../components/ui/index.js'
import { rupiah, tanggal } from '../../utils/format.js'

const COLUMNS = ['No', 'Barang', { label: 'Jumlah × Harga', className: 'num' }, { label: 'Subtotal', className: 'num' }]

/**
 * Tampilan nota kasbon (modal ringkasan sebelum simpan & modal rincian).
 * items: [{ name, unit, price, quantity, subtotal }]
 */
export default function Nota({ customerName, items, amount, date, dueDate, status }) {
  return (
    <>
      <dl className="receipt-meta">
        <div><dt>Pelanggan</dt><dd>{customerName ?? '-'}</dd></div>
        {date && <div><dt>Tanggal</dt><dd>{tanggal(date)}</dd></div>}
        {dueDate && <div><dt>Jatuh tempo</dt><dd>{tanggal(dueDate)}</dd></div>}
        {status && <div><dt>Status</dt><dd>{status}</dd></div>}
      </dl>
      <div className="receipt">
        <Table
          columns={COLUMNS}
          foot={
            <tr>
              <th colSpan={3}>Total ({items.length} barang)</th>
              <th className="num">{rupiah(amount)}</th>
            </tr>
          }
        >
          {items.map((it, i) => (
            <tr key={`${it.name}-${i}`}>
              <td className="row-no">{rowNo(i + 1)}</td>
              <td>{it.name}</td>
              <td className="num">{it.quantity} {it.unit} × {rupiah(it.price)}</td>
              <td className="num">{rupiah(it.subtotal)}</td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  )
}
