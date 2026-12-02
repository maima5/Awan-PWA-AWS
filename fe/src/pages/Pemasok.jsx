import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Truck, History, Plus, Pencil, Trash2 } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import { Button, Card, PageHeader, Pager, Table, TableState, Toast, useToast, rowNo, ICON_SM } from '../components/ui/index.js'
import SupplierFormModal from './pemasok/SupplierFormModal.jsx'
import DeleteSupplierModal from './pemasok/DeleteSupplierModal.jsx'
import { getSuppliers, getApiError } from '../services/supplierService.js'

const COLUMNS = ['No', 'Nama Pemasok', 'No. Telepon', 'Alamat', 'Aksi']

export default function Pemasok() {
  const [suppliers, setSuppliers] = useState([])
  const [meta, setMeta] = useState({ page: 1, per_page: 8, total: 0, total_pages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, showToast] = useToast()

  // modal: null | { type: 'form' | 'delete', supplier }
  const [modal, setModal] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await getSuppliers({ page })
      // Kalau halaman terakhir kosong setelah hapus, mundur 1 halaman
      if (r.data.length === 0 && page > 1) return setPage(page - 1)
      setSuppliers(r.data)
      setMeta(r.meta)
      setError('')
    } catch (err) {
      setError(getApiError(err, 'Gagal memuat data pemasok.').message)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { load() }, [load])

  const closeModal = () => setModal(null)
  const afterChange = (msg) => { showToast(msg); setModal(null); load() }

  const offset = (meta.page - 1) * meta.per_page

  return (
    <AppLayout title="Pemasok">
      <PageHeader
        title="Daftar Pemasok"
        actions={<Button variant="primary" icon={Plus} onClick={() => setModal({ type: 'form', supplier: null })}>Tambah Pemasok</Button>}
      />

      <Card
        title="Pemasok Warung Kita"
        icon={Truck}
        clip
        actions={<Button as={Link} to="/riwayat-pemasok" icon={History}>Semua Riwayat</Button>}
        footer={
          <>
            <span>Menampilkan {suppliers.length} dari {meta.total} pemasok</span>
            <Pager page={page} totalPages={meta.total_pages} onChange={setPage} />
          </>
        }
      >
        {error && <p className="alert">{error}</p>}
        <Table columns={COLUMNS}>
          {loading && <TableState colSpan={5}>Memuat data...</TableState>}
          {!loading && !error && suppliers.length === 0 && (
            <TableState colSpan={5}>Belum ada pemasok. Klik “Tambah Pemasok”.</TableState>
          )}
          {!loading && suppliers.map((s, i) => (
            <tr key={s.id}>
              <td className="row-no">{rowNo(offset + i + 1)}</td>
              <td><span className="cell-name"><Truck size={ICON_SM} />{s.name}</span></td>
              <td className="nowrap">{s.phone}</td>
              <td className="muted">{s.address}</td>
              <td>
                <div className="actions">
                  <Button as={Link} variant="edit" icon={History} to={`/riwayat-pemasok?supplier_id=${s.id}`}>Riwayat</Button>
                  <Button variant="edit" icon={Pencil} aria-label={`Edit ${s.name}`} onClick={() => setModal({ type: 'form', supplier: s })}>Edit</Button>
                  <Button variant="delete" icon={Trash2} aria-label={`Hapus ${s.name}`} onClick={() => setModal({ type: 'delete', supplier: s })}>Hapus</Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </Card>

      {modal?.type === 'form' && <SupplierFormModal supplier={modal.supplier} onClose={closeModal} onSaved={afterChange} />}
      {modal?.type === 'delete' && <DeleteSupplierModal supplier={modal.supplier} onClose={closeModal} onDeleted={afterChange} />}
      <Toast toast={toast} />
    </AppLayout>
  )
}
