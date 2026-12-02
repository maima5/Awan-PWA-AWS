import { useEffect } from 'react'
import { X } from 'lucide-react'
import { ICON_MD } from './icons.js'

/**
 * Kerangka modal: Esc / klik latar / tombol X untuk menutup.
 * size     : 'sm' (440px) | 'md' (560px, default) | 'lg' (760px)
 * closable : false -> tidak bisa ditutup (mis. saat proses berjalan)
 * className: kelas tambahan pada kotak modal
 * Tombol diletakkan di <ModalActions> (kanan bawah: sekunder lalu utama).
 */
export default function Modal({ title, onClose, children, size = 'md', closable = true, className = '' }) {
  useEffect(() => {
    if (!closable) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose, closable])

  const onBackdrop = (e) => closable && e.target === e.currentTarget && onClose()

  return (
    <div className="modal-backdrop" onMouseDown={onBackdrop}>
      <div className={['modal', size !== 'md' && `modal--${size}`, className].filter(Boolean).join(' ')} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-head">
          <h2 id="modal-title" className="modal-title">{title}</h2>
          {closable && (
            <button type="button" className="modal-close" aria-label="Tutup" onClick={onClose}>
              <X size={ICON_MD} />
            </button>
          )}
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export function ModalActions({ children }) {
  return <div className="modal-actions">{children}</div>
}
