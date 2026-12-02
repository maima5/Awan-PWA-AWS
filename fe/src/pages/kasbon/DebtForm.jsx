import { useMemo, useState } from 'react'
import { ChevronRight, Plus, Save, Trash2, UserPlus, AlertCircle } from 'lucide-react'
import { Button, Card, Field, Input, SearchSelect, Stepper, ICON_SM } from '../../components/ui/index.js'
import CustomerFormModal from '../pelanggan/CustomerFormModal.jsx'
import DebtSummaryModal from './DebtSummaryModal.jsx'
import { describeLines, notaTotal, newLine, toItemsPayload, mapItemErrors } from './debtMath.js'
import { createDebt, getApiError, ITEM_ERRORS } from '../../services/debtService.js'
import { rupiah } from '../../utils/format.js'
import { todayISO, addDaysISO } from '../../utils/date.js'

const DUE_DAYS = 7 // sama dengan DEBT_DUE_DAYS di backend
const MAX_LINES = 20 // sama dengan MAX_DEBT_ITEMS di backend

/**
 * Form "Catat Kasbon" berbentuk nota: pelanggan, daftar barang, total, pengaturan lain, simpan.
 * onSaved(nota) dipanggil setelah kasbon tersimpan. onCustomerAdded() untuk memuat ulang pelanggan.
 */
export default function DebtForm({ customers, products, onSaved, onCustomerAdded }) {
  const [customerId, setCustomerId] = useState('')
  const [lines, setLines] = useState(() => [newLine()])
  const [date, setDate] = useState(todayISO)
  const [dueDate, setDueDate] = useState(() => addDaysISO(todayISO(), DUE_DAYS))
  const [dueTouched, setDueTouched] = useState(false)

  const [error, setError] = useState(null) // { message, field }
  const [lineErrors, setLineErrors] = useState({}) // { [line.key]: pesan }
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newCustomer, setNewCustomer] = useState(null) // null | { name }

  const described = useMemo(() => describeLines(lines, products), [lines, products])
  const { amount, count } = notaTotal(described)
  const hasStockProblem = described.some((l) => l.overStock)
  const customer = customers.find((c) => String(c.id) === String(customerId)) || null

  const customerOptions = useMemo(
    () => customers.map((c) => ({ value: c.id, label: c.name, hint: c.unpaid_total ? `Utang ${rupiah(c.unpaid_total)}` : '' })),
    [customers]
  )
  // Barang yang sudah dipilih di baris lain tidak ditampilkan lagi (ubah jumlahnya saja)
  const optionsFor = (line) => {
    const taken = new Set(lines.filter((l) => l.key !== line.key && l.product_id).map((l) => String(l.product_id)))
    return products
      .filter((p) => !taken.has(String(p.id)))
      .map((p) => ({ value: p.id, label: p.name, hint: `${rupiah(p.price)} · Stok ${p.stock}` }))
  }

  const clearErrors = (key) => {
    if (error) setError(null)
    if (key && lineErrors[key]) setLineErrors(({ [key]: _, ...rest }) => rest)
  }
  const updateLine = (key, patch) => {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)))
    clearErrors(key)
  }
  const removeLine = (key) => {
    setLines((ls) => (ls.length === 1 ? [newLine()] : ls.filter((l) => l.key !== key)))
    clearErrors(key)
  }
  const addLine = () => setLines((ls) => [...ls, newLine()])

  const onDateChange = (value) => {
    setDate(value)
    if (!dueTouched && value) setDueDate(addDaysISO(value, DUE_DAYS)) // jatuh tempo ikut bergeser
    clearErrors()
  }

  // Cek sebelum membuka ringkasan. Pesan menjelaskan apa yang harus dilakukan.
  function check() {
    if (!customerId) return { field: 'customer_id', message: 'Pilih pelanggan dulu. Jika belum ada, klik "Pelanggan baru".' }
    const empty = {}
    for (const l of described) if (!l.product) empty[l.key] = 'Pilih barangnya, atau hapus baris ini.'
    if (Object.keys(empty).length) {
      setLineErrors(empty)
      return { field: 'items', message: 'Ada baris yang belum dipilih barangnya.' }
    }
    if (hasStockProblem) return { field: 'items', message: 'Ada barang yang stoknya kurang. Lihat pesan merah di daftar barang.' }
    if (dueDate && date && dueDate < date) return { field: 'due_date', message: 'Jatuh tempo tidak boleh sebelum tanggal kasbon.' }
    return null
  }

  const openSummary = (e) => {
    e.preventDefault()
    const problem = check()
    if (problem) return setError(problem)
    setConfirming(true)
  }

  const save = async () => {
    setSaving(true)
    try {
      const { data } = await createDebt({
        customer_id: Number(customerId),
        items: toItemsPayload(lines),
        ...(date ? { date } : {}),
        ...(dueDate ? { due_date: dueDate } : {})
      })
      setConfirming(false)
      setCustomerId('')
      setLines([newLine()])
      setDate(todayISO())
      setDueDate(addDaysISO(todayISO(), DUE_DAYS))
      setDueTouched(false)
      onSaved(data)
    } catch (err) {
      const apiErr = getApiError(err, 'Kasbon belum bisa disimpan. Periksa isian, lalu coba lagi.')
      const items = err?.response?.data?.error?.items
      setConfirming(false)
      if (apiErr.code === ITEM_ERRORS && items) {
        setLineErrors(mapItemErrors(lines, items))
        setError({ field: 'items', message: 'Ada barang yang perlu diperbaiki. Lihat pesan merah di daftar barang.' })
      } else {
        setError(apiErr)
      }
    } finally {
      setSaving(false)
    }
  }

  const errOf = (key) => (error?.field === key ? error.message : null)
  const single = lines.length === 1

  return (
    <Card>
      <form onSubmit={openSummary} noValidate className="nota-form">
        {/* 1. Pelanggan */}
        <div className="nota-block">
          <label className="section-title" htmlFor="ks-customer">1. Pelanggan</label>
          <div className="customer-pick">
            <SearchSelect
              id="ks-customer"
              ariaLabel="Cari pelanggan"
              placeholder="Ketik nama pelanggan, mis. Bu Sari"
              value={customerId}
              options={customerOptions}
              onChange={(v) => { setCustomerId(String(v)); clearErrors() }}
              invalid={!!errOf('customer_id')}
              emptyText="Pelanggan tidak ditemukan."
              action={{ label: '+ Pelanggan baru', onSelect: (typed) => setNewCustomer({ name: typed }) }}
            />
            <Button icon={UserPlus} onClick={() => setNewCustomer({ name: '' })}>Pelanggan baru</Button>
          </div>
          {errOf('customer_id') && <small className="field-error" role="alert">{errOf('customer_id')}</small>}
        </div>

        {/* 2. Daftar barang seperti nota */}
        <div className="nota-block">
          <span className="section-title">2. Barang yang diambil</span>
          <ol className="debt-lines">
            {described.map((l, i) => {
              const message = lineErrors[l.key] || l.problem
              return (
                <li key={l.key} className={`debt-line${message ? ' bad' : ''}`}>
                  <span className="debt-line-no" aria-hidden="true">{i + 1}</span>
                  <div className="debt-line-product">
                    <SearchSelect
                      ariaLabel={`Barang baris ${i + 1}`}
                      placeholder="Cari barang..."
                      value={l.product_id}
                      options={optionsFor(l)}
                      onChange={(v) => updateLine(l.key, { product_id: String(v) })}
                      invalid={Boolean(message)}
                      emptyText="Barang tidak ditemukan."
                    />
                    {l.product && (
                      <small className={`stock-hint${l.overStock ? ' bad' : ''}`}>Stok: {l.product.stock} {l.product.unit}</small>
                    )}
                  </div>
                  <Stepper
                    label={`Jumlah baris ${i + 1}`}
                    value={l.quantity}
                    onChange={(v) => updateLine(l.key, { quantity: v })}
                    invalid={l.overStock}
                  />
                  <div className="debt-line-money">
                    {l.product && <small>× {rupiah(l.price)}</small>}
                    <strong>= {rupiah(l.subtotal)}</strong>
                  </div>
                  {!single && (
                    <Button variant="delete" icon={Trash2} onClick={() => removeLine(l.key)} aria-label={`Hapus baris ${i + 1}`}>Hapus</Button>
                  )}
                  {message && (
                    <p className="debt-line-error" role="alert"><AlertCircle size={ICON_SM} aria-hidden="true" /> {message}</p>
                  )}
                </li>
              )
            })}
          </ol>
          <div>
            <Button icon={Plus} onClick={addLine} disabled={lines.length >= MAX_LINES}>Tambah barang lain</Button>
          </div>
          {lines.length >= MAX_LINES && <small className="field-hint">Satu kasbon paling banyak {MAX_LINES} barang.</small>}
        </div>

        {/* 3. Total */}
        <div className="grand-total" aria-live="polite">
          <span>Total Kasbon</span>
          <em>({count} barang)</em>
          <strong>{rupiah(amount)}</strong>
        </div>

        {/* 4. Pengaturan lain */}
        <details className="details">
          <summary><ChevronRight size={ICON_SM} /> Pengaturan lain (tanggal &amp; jatuh tempo)</summary>
          <div className="details-body details-grid">
            <Field label="Tanggal kasbon" htmlFor="ks-date" error={errOf('date')}>
              <Input id="ks-date" type="date" value={date} max={todayISO()} onChange={(e) => onDateChange(e.target.value)} />
            </Field>
            <Field label="Jatuh tempo" htmlFor="ks-due" error={errOf('due_date')}>
              <Input id="ks-due" type="date" value={dueDate} min={date || undefined} onChange={(e) => { setDueDate(e.target.value); setDueTouched(true); clearErrors() }} />
            </Field>
          </div>
        </details>

        {/* 5. Simpan */}
        <div className="nota-foot">
          {error && !['customer_id', 'date', 'due_date'].includes(error.field) && (
            <p className="alert" role="alert">{error.message}</p>
          )}
          {hasStockProblem && !error && (
            <small className="field-error">Perbaiki baris yang merah dulu, baru bisa disimpan.</small>
          )}
          <Button type="submit" variant="primary" icon={Save} disabled={hasStockProblem || saving}>Simpan Kasbon</Button>
        </div>
      </form>

      {confirming && (
        <DebtSummaryModal
          customer={customer}
          lines={described}
          amount={amount}
          date={date}
          dueDate={dueDate}
          saving={saving}
          onBack={() => setConfirming(false)}
          onConfirm={save}
        />
      )}
      {newCustomer && (
        <CustomerFormModal
          customer={null}
          defaultName={newCustomer.name}
          onClose={() => setNewCustomer(null)}
          onSaved={(_, saved) => {
            setNewCustomer(null)
            if (saved) setCustomerId(String(saved.id))
            clearErrors()
            onCustomerAdded?.()
          }}
        />
      )}
    </Card>
  )
}
