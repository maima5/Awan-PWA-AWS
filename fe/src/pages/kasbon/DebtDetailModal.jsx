import { X } from 'lucide-react'
import { Button, Modal, ModalActions } from '../../components/ui/index.js'
import Nota from './Nota.jsx'

// Rincian satu nota kasbon (dibuka dari daftar kasbon)
export default function DebtDetailModal({ debt, onClose }) {
  const items = (debt.items ?? []).map((i) => ({
    name: i.product_name, unit: i.unit, price: i.price, quantity: i.quantity, subtotal: i.subtotal
  }))
  return (
    <Modal title="Rincian Kasbon" onClose={onClose} size="lg">
      <Nota
        customerName={debt.customer_name ?? 'Pelanggan dihapus'}
        items={items}
        amount={debt.amount}
        date={debt.date}
        dueDate={debt.due_date}
        status={debt.display_status}
      />
      <ModalActions>
        <Button icon={X} onClick={onClose} autoFocus>Tutup</Button>
      </ModalActions>
    </Modal>
  )
}
