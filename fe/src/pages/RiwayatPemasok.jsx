import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Package, History } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import { Badge, Card, Field, PageHeader, Pager, Select, Table, TableState, rowNo, ICON_SM, ICON_MD } from '../components/ui/index.js'
import { getAllSuppliers, getSupplierHistory, getApiError } from '../services/supplierService.js'
import { rupiah, tanggal } from '../utils/format.js'

const PER_PAGE = 8

// Fitur 9: riwayat barang masuk per pemasok.
// URL: /riwayat-pemasok?supplier_id=2  (tanpa supplier_id = semua pemasok)
export default function RiwayatPemasok() {
  const [searchParams, setSearchParams] = useSearchParams()
  const supplierId = searchParams.get('supplier_id') || ''

  const [suppliers, setSuppliers] = useState([])
  const [optionsError, setOptionsError] = useState('')
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getAllSuppliers()
      .then(setSuppliers)
      .catch((err) => setOptionsError(getApiError(err, 'Gagal memuat daftar pemasok.').message))
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getSupplierHistory({ supplierId, page, perPage: PER_PAGE })
      .then((r) => {
        if (cancelled) return
        setRows(r.data)
        setMeta(r.meta)
        setError('')
      })
      .catch((err) => {
        if (cancelled) return
        setRows([])
        setMeta(null)
        setError(getApiError(err, 'Gagal memuat riwayat pemasok.').message)
      })
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [supplierId, page])

  const supplier = useMemo(
    () => suppliers.find((s) => String(s.id) === String(supplierId)) || null,
    [suppliers, supplierId]
  )
  const supplierName = supplier?.name ?? meta?.supplier?.name ?? ''

  const onSelect = (e) => {
    setPage(1)
    setSearchParams(e.target.value ? { supplier_id: e.target.value } : {}, { replace: true })
  }

  const totalPages = meta?.total_pages ?? 1
  const from = meta && meta.total > 0 ? (meta.page - 1) * meta.per_page + 1 : 0
  const to = meta ? from + rows.length - (rows.length ? 1 : 0) : 0
  const columns = ['No', 'Tanggal', ...(supplierId ? [] : ['Pemasok']), 'Barang', 'Jumlah', 'Harga Beli', 'Total']

  return (
    <AppLayout title="Riwayat Pemasok">
      <PageHeader title="Riwayat Pemasok" />

      <div className="history-top">
        <Card className="card-body history-pick">
          <Field label="Pilih Pemasok" htmlFor="rp-supplier">
            <Select id="rp-supplier" value={supplierId} onChange={onSelect}>
              <option value="">Semua pemasok</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <p>Pilih nama pemasok untuk menampilkan informasi kontak dan semua barang yang pernah dibeli.</p>
        </Card>

        <Card className="card-body history-total">
          <History size={ICON_MD} />
          <div>
            <span>Total Pembelian</span>
            <strong>{rupiah(meta?.total_spent)}</strong>
            <small>{meta?.total_transactions ?? 0} transaksi · {meta?.total_quantity ?? 0} barang</small>
          </div>
        </Card>
      </div>

      {optionsError && <p className="alert">{optionsError}</p>}

      {supplier && (
        <Card className="card-body supplier-info">
          <div><span>Informasi Pemasok</span><strong>{supplier.name}</strong></div>
          <div><span>No. Telepon</span><b>{supplier.phone}</b></div>
          <div><span>Alamat</span><b>{supplier.address}</b></div>
        </Card>
      )}

      <Card
        title={supplierName ? `Daftar Pembelian dari ${supplierName}` : 'Daftar Pembelian dari Semua Pemasok'}
        clip
        actions={<Badge tone="warn">{meta?.total_transactions ?? 0} transaksi</Badge>}
        footer={
          <>
            <span>
              {totalPages <= 1
                ? `Menampilkan seluruh riwayat ${supplierName || 'semua pemasok'}`
                : `Menampilkan ${from}–${to} dari ${meta.total} transaksi`}
            </span>
            <Pager page={page} totalPages={totalPages} onChange={setPage} />
          </>
        }
      >
        {error && <p className="alert">{error}</p>}
        <Table columns={columns}>
          {loading && <TableState colSpan={columns.length}>Memuat riwayat...</TableState>}
          {!loading && !error && rows.length === 0 && <TableState colSpan={columns.length}>Belum ada riwayat barang masuk.</TableState>}
          {!loading && rows.map((r, i) => (
            <tr key={r.id}>
              <td className="row-no">{rowNo(from + i)}</td>
              <td className="nowrap">{tanggal(r.date)}</td>
              {!supplierId && <td>{r.supplier_name}</td>}
              <td><span className="cell-name"><Package size={ICON_SM} />{r.product_name}</span></td>
              <td><Badge tone="success" width="sm" title={r.unit ? `${r.quantity} ${r.unit}` : undefined}>+{r.quantity}</Badge></td>
              <td className="nowrap">{rupiah(r.buy_price)}</td>
              <td className="nowrap strong">{rupiah(r.subtotal)}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </AppLayout>
  )
}
