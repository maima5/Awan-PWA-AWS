import { Check, Pencil } from 'lucide-react'
import { Button, Modal, ModalActions } from '../../components/ui/index.js'
import Nota from './Nota.jsx'

// Ringkasan seperti nota sebelum kasbon disimpan: [Periksa lagi] [Ya, simpan kasbon]
export default function DebtSummaryModal({ customer, lines, amount, date, dueDate, saving, onBack, onConfirm }) {
  const items = lines
    .filter((l) => l.product)
    .map((l) => ({ name: l.product.name, unit: l.product.unit, price: l.price, quantity: l.qty, subtotal: l.subtotal }))

  return (
    <Modal title="Periksa kasbon sebelum disimpan" onClose={onBack} size="lg" closable={!saving}>
      <Nota customerName={customer?.name} items={items} amount={amount} date={date} dueDate={dueDate} />
      <p className="field-hint">Stok barang di atas akan berkurang setelah kasbon disimpan.</p>
      <ModalActions>
        <Button icon={Pencil} onClick={onBack} disabled={saving}>Periksa lagi</Button>
        <Button variant="primary" icon={Check} onClick={onConfirm} disabled={saving} autoFocus>
          {saving ? 'Menyimpan…' : 'Ya, simpan kasbon'}
        </Button>
      </ModalActions>
    </Modal>
  )
}
