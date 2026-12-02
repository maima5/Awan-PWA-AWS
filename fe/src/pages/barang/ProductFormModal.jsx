import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { createProduct, updateProduct, getApiError } from '../../services/productService.js'

const FIELDS = ['name', 'category_id', 'unit', 'price', 'stock', 'min_stock']

// product = null -> mode tambah; product = {...} -> mode ubah
export default function ProductFormModal({ product, categories, onClose, onSaved }) {
  const editing = Boolean(product)
  const [form, setForm] = useState({
    name: product?.name ?? '',
    category_id: String(product?.category_id ?? categories[0]?.id ?? ''),
    unit: product?.unit ?? '',
    price: product ? String(product.price) : '',
    stock: product ? String(product.stock) : '',
    min_stock: product ? String(product.min_stock) : ''
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }

  // Validasi ringan di browser. Aturan lengkap tetap dicek backend.
  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Nama barang wajib diisi.'
    if (!form.category_id) e.category_id = 'Pilih kategori.'
    if (!form.unit.trim()) e.unit = 'Satuan wajib diisi.'
    const rules = [['price', 'Harga', 1], ['min_stock', 'Stok minimum', 0]]
    if (!editing) rules.push(['stock', 'Stok', 0])
    for (const [k, label, min] of rules) {
      const n = Number(form[k])
      if (form[k] === '' || !Number.isInteger(n) || n < min) e[k] = `${label} harus bilangan bulat minimal ${min}.`
    }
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
      min_stock: Number(form.min_stock),
      // Stok hanya dikirim saat tambah. Saat edit, stok berubah lewat Barang Masuk / Keluar.
      ...(editing ? {} : { stock: Number(form.stock) })
    }

    setSaving(true)
    setServerError('')
    try {
      if (editing) await updateProduct(product.id, payload)
      else await createProduct(payload)
      onSaved(editing ? `Barang ${payload.name} diperbarui.` : `Barang ${payload.name} ditambahkan.`)
    } catch (err) {
      const apiErr = getApiError(err, 'Barang belum bisa disimpan.')
      // Tampilkan di bawah field yang salah kalau backend menyebutkan field-nya
      if (FIELDS.includes(apiErr.field)) setErrors({ [apiErr.field]: apiErr.message })
      else setServerError(apiErr.message)
    } finally {
      setSaving(false)
    }
  }

  const err = (k) => errors[k] && <span className="field-error">{errors[k]}</span>

  return (
    <Modal title={editing ? 'Ubah Barang' : 'Tambah Barang'} onClose={onClose}>
      <form className="form" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="f-name">Nama Barang</label>
          <input id="f-name" autoFocus placeholder="Contoh: Tepung Terigu 1 kg" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} />
          {err('name')}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="f-cat">Kategori</label>
            <select id="f-cat" value={form.category_id} onChange={set('category_id')} aria-invalid={!!errors.category_id}>
              {categories.length === 0 && <option value="">Belum ada kategori</option>}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {err('category_id')}
          </div>
          <div className="field">
            <label htmlFor="f-unit">Satuan</label>
            <input id="f-unit" placeholder="Pcs, bungkus, botol…" value={form.unit} onChange={set('unit')} aria-invalid={!!errors.unit} />
            {err('unit')}
          </div>
        </div>

        <div className="field">
          <label htmlFor="f-price">Harga Jual</label>
          <div className="input-prefix">
            <span>Rp</span>
            <input id="f-price" type="number" min="1" inputMode="numeric" placeholder="0" value={form.price} onChange={set('price')} aria-invalid={!!errors.price} />
          </div>
          {err('price')}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="f-stock">{editing ? 'Stok Saat Ini' : 'Stok Awal'}</label>
            <input
              id="f-stock"
              type="number"
              min="0"
              inputMode="numeric"
              placeholder="0"
              value={form.stock}
              onChange={set('stock')}
              disabled={editing}
              aria-invalid={!!errors.stock}
            />
            {editing && <span className="field-hint">Ubah stok lewat Barang Masuk / Barang Keluar.</span>}
            {err('stock')}
          </div>
          <div className="field">
            <label htmlFor="f-min">Stok Minimum</label>
            <input id="f-min" type="number" min="0" inputMode="numeric" placeholder="0" value={form.min_stock} onChange={set('min_stock')} aria-invalid={!!errors.min_stock} />
            {err('min_stock')}
          </div>
        </div>

        {serverError && <p className="field-error" role="alert">{serverError}</p>}

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>Batal</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
