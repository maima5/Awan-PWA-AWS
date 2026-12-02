import { useState } from 'react'
import { Banknote, X } from 'lucide-react'
import { Button, Modal, ModalActions } from '../../components/ui/index.js'
import { payDebt, getApiError } from '../../services/debtService.js'
import { rupiah } from '../../utils/format.js'

// Konfirmasi sebelum menandai kasbon lunas. onPaid(debt) dipanggil setelah berhasil.
export default function PayDebtModal({ debt, onClose, onPaid }) {
  const [error, setError] = useState('')
  const [paying, setPaying] = useState(false)

  const confirm = async () => {
    setPaying(true)
    setError('')
    try {
      await payDebt(debt.id)
      onPaid(debt)
    } catch (err) {
      setError(getApiError(err, 'Kasbon belum bisa ditandai lunas. Coba lagi.').message)
    } finally {
      setPaying(false)
    }
  }

  return (
    <Modal title="Tandai sudah lunas?" onClose={onClose} size="sm" closable={!paying}>
      <p className="modal-text">
        Tandai kasbon <strong>{debt.customer_name}</strong> <strong>{rupiah(debt.amount)}</strong> sebagai lunas?
      </p>
      {error && <p className="alert" role="alert">{error}</p>}
      <ModalActions>
        <Button icon={X} onClick={onClose} disabled={paying}>Batal</Button>
        <Button variant="primary" icon={Banknote} onClick={confirm} disabled={paying} autoFocus>
          {paying ? 'Menyimpan…' : 'Ya, sudah dibayar'}
        </Button>
      </ModalActions>
    </Modal>
  )
}
