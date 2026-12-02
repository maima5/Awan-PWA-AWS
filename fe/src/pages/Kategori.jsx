import { useCallback, useEffect, useState } from 'react'
import { LayoutGrid, Plus, Pencil, Trash2 } from 'lucide-react'
import AppLayout from '../components/AppLayout.jsx'
import { Badge, Button, Card, PageHeader, Table, TableState, Toast, useToast, rowNo, ICON_SM } from '../components/ui/index.js'
import CategoryFormModal from './kategori/CategoryFormModal.jsx'
import DeleteCategoryModal from './kategori/DeleteCategoryModal.jsx'
import { getAllCategories, getErrorMessage } from '../services/categoryService.js'

export default function Kategori() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // modal: null | { type: 'form' | 'delete', category }
  const [modal, setModal] = useState(null)
  const [toast, showToast] = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const r = await getAllCategories() // sudah termasuk product_count
      setCategories(r.data)
    } catch (err) {
      setError(getErrorMessage(err, 'Daftar kategori belum bisa dimuat.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const afterChange = (msg) => { setModal(null); showToast(msg); load() }

  return (
    <AppLayout title="Kategori">
      <PageHeader
        title="Daftar Kategori"
        actions={<Button variant="primary" icon={Plus} onClick={() => setModal({ type: 'form', category: null })}>Tambah Kategori</Button>}
      />

      <Card title="Kategori Barang" icon={LayoutGrid} clip>
        {error && (
          <p className="alert" role="alert">
            {error} <Button variant="link" onClick={load}>Coba lagi</Button>
          </p>
        )}
        <Table columns={['No', 'Nama Kategori', 'Jumlah Barang', 'Aksi']}>
          {loading && categories.length === 0 && <TableState colSpan={4}>Memuat data…</TableState>}
          {!loading && !error && categories.length === 0 && (
            <TableState colSpan={4}>Belum ada kategori. Klik "Tambah Kategori" untuk memulai.</TableState>
          )}
          {categories.map((c, i) => (
            <tr key={c.id}>
              <td className="row-no">{rowNo(i + 1)}</td>
              <td><span className="cell-name"><LayoutGrid size={ICON_SM} />{c.name}</span></td>
              <td><Badge width="sm">{c.product_count} barang</Badge></td>
              <td>
                <div className="actions">
                  <Button variant="edit" icon={Pencil} onClick={() => setModal({ type: 'form', category: c })} aria-label={`Edit ${c.name}`}>Edit</Button>
                  <Button variant="delete" icon={Trash2} onClick={() => setModal({ type: 'delete', category: c })} aria-label={`Hapus ${c.name}`}>Hapus</Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
        <p className="card-note">Kategori baru akan memiliki jumlah barang 0 hingga barang ditambahkan.</p>
      </Card>

      {modal?.type === 'form' && (
        <CategoryFormModal
          category={modal.category}
          existingNames={categories.map((c) => c.name)}
          onClose={() => setModal(null)}
          onSaved={afterChange}
        />
      )}
      {modal?.type === 'delete' && (
        <DeleteCategoryModal category={modal.category} onClose={() => setModal(null)} onDeleted={afterChange} />
      )}
      <Toast toast={toast} />
    </AppLayout>
  )
}
