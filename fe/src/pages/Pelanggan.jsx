import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Wallet, Plus, Pencil, Trash2, Users, ChevronRight } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import { Avatar, Badge, Button, Card, PageHeader, Pager, Table, TableState, Toast, useToast, rowNo, ICON_SM } from '../components/ui/index.js'
import CustomerFormModal from './pelanggan/CustomerFormModal.jsx'
import DeleteCustomerModal from './pelanggan/DeleteCustomerModal.jsx'
import CustomerDebtModal from './pelanggan/CustomerDebtModal.jsx'
import { getCustomers, getApiError } from '../services/customerService.js'
import { rupiah } from '../utils/format.js'

const COLUMNS = ['No', 'Nama', 'No. Telepon', 'Alamat', 'Kasbon Belum Lunas', 'Aksi']

export default function Pelanggan() {
  const [customers, setCustomers] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 8, total: 0, total_pages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, showToast] = useToast()
  const [modal, setModal] = useState(null) // { type: 'form' | 'delete' | 'debt', customer }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getCustomers({ page })
      if (r.data.length === 0 && page > 1) return setPage(page - 1)
      setCustomers(r.data)
      setMeta(r.meta)
      setError('')
    } catch (err) {
      setError(getApiError(err, 'Gagal memuat data pelanggan.').message)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { load() }, [load])

  const afterChange = (msg) => { showToast(msg); setModal(null); load() }
  const offset = (meta.page - 1) * meta.per_page

  return (
    <AppLayout title="Pelanggan">
      <PageHeader
        title="Daftar Pelanggan"
        actions={<Button variant="primary" icon={Plus} onClick={() => setModal({ type: 'form', customer: null })}>Tambah Pelanggan</Button>}
      />

      <Card
        title="Pelanggan Warung Kita"
        icon={Users}
        clip
        actions={meta.total_unpaid_all !== undefined && (
          <Button as={Link} to="/kasbon" variant="edit" icon={Wallet}>
            Total kasbon {rupiah(meta.total_unpaid_all)} <ChevronRight size={ICON_SM} aria-hidden="true" />
          </Button>
        )}
        footer={
          <>
            <span>Menampilkan {customers.length} dari {meta.total} pelanggan</span>
            <Pager page={page} totalPages={meta.total_pages} onChange={setPage} />
          </>
        }
      >
        {error && <p className="alert">{error}</p>}
        <Table columns={COLUMNS}>
          {loading && <TableState colSpan={6}>Memuat data...</TableState>}
          {!loading && !error && customers.length === 0 && (
            <TableState colSpan={6}>Belum ada pelanggan. Klik “Tambah Pelanggan”.</TableState>
          )}
          {!loading && customers.map((c, i) => (
            <tr key={c.id}>
              <td className="row-no">{rowNo(offset + i + 1)}</td>
              <td><span className="cell-name"><Avatar name={c.name} />{c.name}</span></td>
              <td className="nowrap">{c.phone}</td>
              <td className="muted">{c.address}</td>
              <td>
                {c.unpaid_total > 0 ? (
                  <Badge as="button" tone="warn" width="md" money icon={Wallet} title="Lihat rincian kasbon" onClick={() => setModal({ type: 'debt', customer: c })}>
                    {rupiah(c.unpaid_total)}
                  </Badge>
                ) : (
                  <Badge tone="success" width="md">Tidak Ada</Badge>
                )}
              </td>
              <td>
                <div className="actions">
                  <Button variant="edit" icon={Pencil} onClick={() => setModal({ type: 'form', customer: c })}>Edit</Button>
                  <Button variant="delete" icon={Trash2} onClick={() => setModal({ type: 'delete', customer: c })}>Hapus</Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      {modal?.type === 'form' && <CustomerFormModal customer={modal.customer} onClose={() => setModal(null)} onSaved={afterChange} />}
      {modal?.type === 'delete' && <DeleteCustomerModal customer={modal.customer} onClose={() => setModal(null)} onDeleted={afterChange} />}
      {modal?.type === 'debt' && <CustomerDebtModal customer={modal.customer} onClose={() => setModal(null)} />}
      <Toast toast={toast} />
    </AppLayout>
  )
}
