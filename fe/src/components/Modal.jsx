import { useEffect } from 'react'
import { X } from 'lucide-react'

// Kerangka modal reusable: Esc / klik latar / tombol X untuk menutup.
// width = lebar maksimal (px). wide = pintasan untuk modal lebar (mis. tabel riwayat).
export default function Modal({ title, onClose, children, width = 520, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" style={{ maxWidth: wide ? 760 : width }}>
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
          <button className="modal-x" aria-label="Tutup" onClick={onClose}>
            <X size={12} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}
