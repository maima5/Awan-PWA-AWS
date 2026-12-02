import { useState } from 'react'
import api, { getErrorMessage } from '../services/api.js'
import Modal from './Modal.jsx'

// item = null -> mode tambah; item = {...} -> mode ubah
export default function ItemFormModal({ item, categories, onClose, onSaved }) {
  const editing = Boolean(item)
  const [form, setForm] = useState({
    name: item?.name ?? '',
    category_id: String(item?.category_id ?? categories[0]?.id ?? ''),
    unit: item?.unit ?? '',
    price: item ? String(item.price) : '',
    stock: item ? String(item.stock) : '',
    min_stock: item ? String(item.min_stock) : ''
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [serverError, setServerError] = useState('')

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Nama barang wajib diisi.'
    if (!form.category_id) e.category_id = 'Pilih kategori.'
    if (!form.unit.trim()) e.unit = 'Satuan wajib diisi.'
    for (const [k, label] of [['price', 'Harga'], ['stock', 'Stok'], ['min_stock', 'Stok minimum']]) {
      const n = Number(form[k] === '' ? 0 : form[k])
      if (!Number.isFinite(n) || n < 0) e[k] = `${label} harus angka 0 atau lebih.`
    }
    return e
  }

  async function submit(ev) {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return

    // pertahankan tipe asli id kategori (angka / string)
    const cat = categories.find((c) => String(c.id) === form.category_id)
    const payload = {
      name: form.name.trim(),
      category_id: cat ? cat.id : form.category_id,
      unit: form.unit.trim(),
      price: Number(form.price || 0),
      stock: Number(form.stock || 0),
      min_stock: Number(form.min_stock || 0)
    }

    setSaving(true)
    setServerError('')
    try {
      if (editing) await api.put(`/api/products/${item.id}`, payload)
      else await api.post('/api/products', payload)
      onSaved()
    } catch (err) {
      setServerError(getErrorMessage(err, 'Barang belum bisa disimpan.'))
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
          <label htmlFor="f-price">Harga</label>
          <div className="input-prefix">
            <span>Rp</span>
            <input id="f-price" type="number" min="0" inputMode="numeric" placeholder="0" value={form.price} onChange={set('price')} aria-invalid={!!errors.price} />
          </div>
          {err('price')}
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="f-stock">Stok</label>
            <input id="f-stock" type="number" min="0" inputMode="numeric" placeholder="0" value={form.stock} onChange={set('stock')} aria-invalid={!!errors.stock} />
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
