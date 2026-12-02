import { useEffect } from 'react'
import { IconClose } from './Icons.jsx'

// Modal generik: klik backdrop / tekan Esc untuk menutup.
export default function Modal({ title, onClose, children, wide = false }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="pm-overlay" onMouseDown={onClose}>
      <div className={`pm-modal ${wide ? 'wide' : ''}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="pm-modal-head">
          <h3>{title}</h3>
          <button className="pm-icon-btn" onClick={onClose} aria-label="Tutup"><IconClose /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
