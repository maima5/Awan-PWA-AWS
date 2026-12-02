import { useState } from 'react'
import { Save, X } from 'lucide-react'
import { Button, Field, Input, Modal, ModalActions, MoneyInput, Note, Select, Stepper } from '../../components/ui/index.js'
import { createProduct, updateProduct, getApiError } from '../../services/productService.js'

const FIELDS = ['name', 'category_id', 'unit', 'price', 'min_stock']

// product = null -> mode tambah; product = {...} -> mode ubah.
// Stok TIDAK diisi di sini: barang baru stok 0, stok bertambah lewat Barang Masuk.
// onSaved(pesan, barangYangDisimpan, apakahBaru)
export default function ProductFormModal({ product, categories, onClose, onSaved }) {
  const editing = Boolean(product)
  const [form, setForm] = useState({
    name: product?.name ?? '',
    category_id: String(product?.category_id ?? categories[0]?.id ?? ''),
    unit: product?.unit ?? '',
    price: product ? String(product.price) : '',
    min_stock: product ? String(product.min_stock) : '10'
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')

  const setValue = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }
  const set = (k) => (e) => setValue(k, e.target.value)

  // Validasi ringan di browser. Aturan lengkap tetap dicek backend.
  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Tulis nama barangnya, mis. "Tepung Terigu 1 kg".'
    if (!form.category_id) e.category_id = 'Pilih kategori barang.'
    if (!form.unit.trim()) e.unit = 'Tulis satuannya, mis. Bungkus, Botol, atau Karung.'
    if (!(Number(form.price) >= 1)) e.price = 'Isi harga jual, mis. 18.500.'
    if (form.min_stock === '' || !(Number(form.min_stock) >= 0)) e.min_stock = 'Isi stok minimum (boleh 0).'
    return e
  }

  async function submit(ev) {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return

    const payload = {
      name: form.name.trim(),
      category_id: Number(form.category_id),
      unit: form.unit.trim(),
      price: Number(form.price),
      min_stock: Number(form.min_stock)
    }

    setSaving(true)
    setServerError('')
    try {
      const r = editing ? await updateProduct(product.id, payload) : await createProduct(payload)
      onSaved(editing ? `Berhasil disimpan. ${payload.name} diperbarui.` : 'Berhasil disimpan', r.data, !editing)
    } catch (err) {
      const apiErr = getApiError(err, 'Barang belum bisa disimpan. Periksa isian lalu coba lagi.')
      if (FIELDS.includes(apiErr.field)) setErrors({ [apiErr.field]: apiErr.message })
      else setServerError(apiErr.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={editing ? 'Edit Barang' : 'Tambah Barang'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <Field label="Nama Barang" htmlFor="f-name" error={errors.name}>
          <Input id="f-name" autoFocus placeholder="Contoh: Tepung Terigu 1 kg" value={form.name} onChange={set('name')} invalid={!!errors.name} />
        </Field>

        <div className="form-grid">
          <Field label="Kategori" htmlFor="f-cat" error={errors.category_id}>
            <Select id="f-cat" value={form.category_id} onChange={set('category_id')} invalid={!!errors.category_id}>
              {categories.length === 0 && <option value="">Belum ada kategori</option>}
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Satuan" htmlFor="f-unit" error={errors.unit}>
            <Input id="f-unit" placeholder="Bungkus, botol, karung…" value={form.unit} onChange={set('unit')} invalid={!!errors.unit} />
          </Field>
          <Field label="Harga Jual" htmlFor="f-price" error={errors.price}>
            <MoneyInput id="f-price" value={form.price} onChange={(v) => setValue('price', v)} invalid={!!errors.price} />
          </Field>
          <Field label="Stok Minimum" htmlFor="f-min" error={errors.min_stock}>
            <Stepper id="f-min" min={0} label="Stok minimum" value={form.min_stock} onChange={(v) => setValue('min_stock', v)} invalid={!!errors.min_stock} />
          </Field>
        </div>

        <Note>
          {editing ? (
            <p>
              Stok sekarang: <strong>{product.stock} {product.unit}</strong>. Stok tidak diubah di sini.
              Untuk menambah stok, catat di menu <strong>Barang Masuk</strong>.
            </p>
          ) : (
            <p>Stok awal 0. Untuk menambah stok, catat di menu <strong>Barang Masuk</strong>.</p>
          )}
        </Note>

        {serverError && <p className="alert" role="alert">{serverError}</p>}

        <ModalActions>
          <Button icon={X} onClick={onClose}>Batal</Button>
          <Button type="submit" variant="primary" icon={Save} disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan'}</Button>
        </ModalActions>
      </form>
    </Modal>
  )
}
