import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Banknote, ChevronRight, ClipboardList, PenLine, Trash2 } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import {
  Avatar, Badge, Button, Card, PageHeader, Pager, Select, Table, TableState, Tabs, Toast, useToast, rowNo, ICON_SM
} from '../components/ui/index.js'
import DebtForm from './kasbon/DebtForm.jsx'
import DebtDetailModal from './kasbon/DebtDetailModal.jsx'
import DeleteDebtModal from './kasbon/DeleteDebtModal.jsx'
import PayDebtModal from './kasbon/PayDebtModal.jsx'
import { getDebts, getCustomers, getProducts, getApiError, isPaid, statusTone } from '../services/debtService.js'
import { rupiah, tanggal } from '../utils/format.js'

const PER_PAGE = 8
// ?status= (mis. dari lonceng) -> filter status di daftar kasbon
const STATUS_FILTERS = {
  'belum-lunas': (d) => !isPaid(d),
  'lewat-tempo': (d) => d.display_status === 'Lewat Tempo',
  lunas: (d) => isPaid(d)
}
const COLUMNS = ['No', 'Tanggal', 'Pelanggan', 'Barang', 'Total', 'Status', 'Aksi']

export default function Kasbon() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = STATUS_FILTERS[searchParams.get('status')] ? searchParams.get('status') : ''
  const [tab, setTab] = useState(status ? 'daftar' : 'catat') // 'catat' | 'daftar'
  // Dibuka dari lonceng (?status=...) saat sudah di halaman Kasbon -> langsung ke tab daftar
  useEffect(() => { if (status) { setTab('daftar'); setPage(1) } }, [status])
  const setStatus = (value) => {
    setPage(1)
    setSearchParams(value ? { status: value } : {}, { replace: true })
  }
  const [toast, showToast] = useToast()

  // ----- data pilihan -----
  const [customers, setCustomers] = useState([])
  const [products, setProducts] = useState([])
  const [optionsError, setOptionsError] = useState('')

  // ----- daftar kasbon -----
  const [debts, setDebts] = useState([])
  const [loading, setLoading] = useState(true)
  const [listError, setListError] = useState('')
  const [filter, setFilter] = useState('') // customer_id
  const [page, setPage] = useState(1)
  const [payModal, setPayModal] = useState(null) // kasbon yang akan ditandai lunas
  const [detail, setDetail] = useState(null)
  const [delModal, setDelModal] = useState(null)

  const loadOptions = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([getCustomers({ per_page: 100 }), getProducts({ per_page: 100 })])
      setCustomers(c.data)
      setProducts(p.data)
      setOptionsError('')
    } catch (err) {
      setOptionsError(getApiError(err, 'Daftar pelanggan / barang belum bisa dimuat. Periksa koneksi, lalu muat ulang halaman.').message)
    }
  }, [])

  const loadDebts = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getDebts({ per_page: 100 })
      setDebts(r.data)
      setListError('')
    } catch (err) {
      setListError(getApiError(err, 'Daftar kasbon belum bisa dimuat.').message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadOptions(); loadDebts() }, [loadOptions, loadDebts])

  const afterSaved = (nota) => {
    const low = (nota.products ?? []).filter((p) => p.is_low_stock).map((p) => p.name)
    showToast(
      `Berhasil disimpan. Kasbon ${nota.customer_name} ${rupiah(nota.amount)} (${nota.item_count} barang).` +
      (low.length ? ` Stok menipis: ${low.join(', ')}.` : '')
    )
    loadDebts()
    loadOptions() // stok barang berubah
  }

  // ----- daftar -----
  const unpaidCount = debts.filter((d) => !isPaid(d)).length
  const filtered = useMemo(
    () => debts
      .filter((d) => !filter || String(d.customer_id) === String(filter))
      .filter((d) => !status || STATUS_FILTERS[status](d)),
    [debts, filter, status]
  )
  const unpaidTotal = filtered.filter((d) => !isPaid(d)).reduce((s, d) => s + (d.amount || 0), 0)
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const rows = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE)

  // Setelah konfirmasi berhasil: status jadi "Lunas", slot tombol kosong
  const afterPaid = (d) => {
    setPayModal(null)
    showToast(`Kasbon ${d.customer_name} sudah lunas`)
    loadDebts()
  }

  const tabs = [
    { value: 'catat', label: 'Catat Kasbon', icon: PenLine },
    { value: 'daftar', label: 'Daftar Kasbon', icon: ClipboardList, extra: <Badge tone="warn">{unpaidCount}</Badge> }
  ]

  return (
    <AppLayout title="Kasbon">
      <PageHeader title="Kasbon" subtitle="Catat barang yang diambil pelanggan dan dibayar nanti." />

      <Tabs tabs={tabs} value={tab} onChange={setTab} label="Kasbon" />

      {optionsError && <p className="alert" role="alert">{optionsError}</p>}

      {tab === 'catat' && (
        <DebtForm customers={customers} products={products} onSaved={afterSaved} onCustomerAdded={loadOptions} />
      )}

      {tab === 'daftar' && (
        <Card
          clip
          footer={
            <>
              <span>Menampilkan {rows.length} dari {filtered.length} nota kasbon</span>
              <Pager page={safePage} totalPages={totalPages} onChange={setPage} />
            </>
          }
        >
          <div className="debt-filter">
            <Select value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1) }} aria-label="Pilih pelanggan">
              <option value="">Semua Pelanggan</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Pilih status">
              <option value="">Semua Status</option>
              <option value="belum-lunas">Belum Lunas</option>
              <option value="lewat-tempo">Lewat Tempo</option>
              <option value="lunas">Lunas</option>
            </Select>
            <div className="debt-sum">
              <small>Total Utang Belum Lunas</small>
              <strong>{rupiah(unpaidTotal)}</strong>
            </div>
          </div>

          {listError && <p className="alert">{listError}</p>}
          <Table columns={COLUMNS}>
            {loading && <TableState colSpan={COLUMNS.length}>Memuat data...</TableState>}
            {!loading && !listError && rows.length === 0 && <TableState colSpan={COLUMNS.length}>Belum ada kasbon.</TableState>}
            {!loading && rows.map((d, i) => (
              <tr key={d.id}>
                <td className="row-no">{rowNo((safePage - 1) * PER_PAGE + i + 1)}</td>
                <td>
                  <div className="cell-stack">
                    <span className="nowrap">{tanggal(d.date)}</span>
                    <small className="cell-muted">Jatuh tempo {tanggal(d.due_date)}</small>
                  </div>
                </td>
                <td><span className="cell-name"><Avatar name={d.customer_name} />{d.customer_name ?? 'Pelanggan dihapus'}</span></td>
                <td>
                  <button type="button" className="items-link" onClick={() => setDetail(d)} aria-label={`Lihat rincian kasbon ${d.customer_name}`}>
                    <span>{d.items_summary}</span>
                    <small>Lihat rincian <ChevronRight size={ICON_SM} aria-hidden="true" /></small>
                  </button>
                </td>
                <td className="nowrap strong">{rupiah(d.amount)}</td>
                <td><Badge tone={statusTone(d)} width="sm">{d.display_status}</Badge></td>
                <td>
                  <div className="actions">
                    {/* Slot tetap: kosong jika sudah lunas, supaya tombol Hapus tidak bergeser */}
                    <span className="action-slot action-slot--pay">
                      {!isPaid(d) && (
                        <Button variant="primary" size="sm" icon={Banknote} onClick={() => setPayModal(d)}>Tandai Lunas</Button>
                      )}
                    </span>
                    <Button variant="delete" icon={Trash2} aria-label={`Hapus kasbon ${d.customer_name}`} onClick={() => setDelModal(d)}>Hapus</Button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      {payModal && <PayDebtModal debt={payModal} onClose={() => setPayModal(null)} onPaid={afterPaid} />}
      {detail && <DebtDetailModal debt={detail} onClose={() => setDetail(null)} />}
      {delModal && (
        <DeleteDebtModal
          debt={delModal}
          onClose={() => setDelModal(null)}
          onDeleted={(msg) => { setDelModal(null); showToast(msg); loadDebts(); loadOptions() }}
        />
      )}
      <Toast toast={toast} />
    </AppLayout>
  )
}
