import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import AppLayout from '../components/AppLayout.jsx'
import { IconBox, IconHistory } from '../components/Icons.jsx'
import { getAllSuppliers, getSupplierHistory, getApiError } from '../services/supplierService.js'
import { rupiah, tanggal } from '../utils/format.js'
import './RiwayatPemasok.css'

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

  return (
    <AppLayout title="Riwayat Pemasok">
      <h1 className="rp-title">Riwayat Pemasok</h1>

      <div className="rp-top">
        <section className="rp-card rp-pick">
          <label className="rp-field">
            <span>Pilih Pemasok</span>
            <select value={supplierId} onChange={onSelect}>
              <option value="">Semua pemasok</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <p className="rp-hint">
            Pilih nama pemasok untuk menampilkan informasi kontak dan semua barang yang pernah dibeli.
          </p>
        </section>

        <section className="rp-card rp-total">
          <IconHistory size={20} />
          <div>
            <span className="rp-label">Total Pembelian</span>
            <strong>{rupiah(meta?.total_spent)}</strong>
            <small>{meta?.total_transactions ?? 0} transaksi · {meta?.total_quantity ?? 0} barang</small>
          </div>
        </section>
      </div>

      {optionsError && <p className="rp-alert">{optionsError}</p>}

      {supplier && (
        <section className="rp-card rp-info">
          <div className="rp-info-name">
            <span className="rp-eyebrow">Informasi Pemasok</span>
            <strong>{supplier.name}</strong>
          </div>
          <div className="rp-info-item">
            <span className="rp-label">No. Telepon</span>
            <b>{supplier.phone}</b>
          </div>
          <div className="rp-info-item">
            <span className="rp-label">Alamat</span>
            <b>{supplier.address}</b>
          </div>
        </section>
      )}

      <section className="rp-card rp-list">
        <div className="rp-list-head">
          <h3>{supplierName ? `Daftar Pembelian dari ${supplierName}` : 'Daftar Pembelian dari Semua Pemasok'}</h3>
          <span className="rp-badge">{meta?.total_transactions ?? 0} transaksi</span>
        </div>

        {error && <p className="rp-alert">{error}</p>}

        <div className="rp-scroll">
          <table className="rp-table">
            <thead>
              <tr>
                <th>TANGGAL</th>
                {!supplierId && <th>PEMASOK</th>}
                <th>BARANG</th>
                <th>JUMLAH</th>
                <th>HARGA BELI</th>
                <th>TOTAL</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="rp-empty">Memuat riwayat...</td></tr>}
              {!loading && !error && rows.length === 0 && (
                <tr><td colSpan={6} className="rp-empty">Belum ada riwayat barang masuk.</td></tr>
              )}
              {!loading && rows.map((r) => (
                <tr key={r.id}>
                  <td>{tanggal(r.date)}</td>
                  {!supplierId && <td>{r.supplier_name}</td>}
                  <td className="rp-product"><IconBox size={14} /> <b>{r.product_name}</b></td>
                  <td><span className="rp-qty" title={r.unit ? `${r.quantity} ${r.unit}` : undefined}>+{r.quantity}</span></td>
                  <td>{rupiah(r.buy_price)}</td>
                  <td><b>{rupiah(r.subtotal)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rp-foot">
          <span className="rp-muted">
            {totalPages <= 1
              ? `Menampilkan seluruh riwayat ${supplierName || 'semua pemasok'}`
              : `Menampilkan ${from}–${to} dari ${meta.total} transaksi`}
          </span>
          <div className="rp-pager">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Halaman sebelumnya">‹</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button key={n} className={n === page ? 'on' : ''} onClick={() => setPage(n)}>{n}</button>
            ))}
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} aria-label="Halaman berikutnya">›</button>
          </div>
        </div>
      </section>
    </AppLayout>
  )
}
