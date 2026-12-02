import { useEffect, useState } from 'react'
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react'
import Modal from '../../components/Modal.jsx'
import { formatJam } from './format.js'

const LOADING_STEPS = ['Mengambil data barang...', 'Menghitung kasbon...', 'Menyusun ringkasan...']
const STEP_MS = 650

const TITLES = {
  loading: 'Memperbarui data...',
  updated: 'Data berhasil diperbarui',
  unchanged: 'Data sudah yang terbaru',
  failed: 'Data belum diperbarui'
}

// Teks bertahap selama loading (berhenti di langkah terakhir)
function LoadingSteps() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, LOADING_STEPS.length - 1)), STEP_MS)
    return () => clearInterval(t)
  }, [])
  return <p className="rf-text" aria-live="polite">{LOADING_STEPS[step]}</p>
}

/**
 * state: { status: 'loading' | 'updated' | 'unchanged' | 'failed', changes?, time?, error? }
 * time  : last_updated (ISO) dari data baru
 */
export default function RefreshModal({ state, onClose, onRetry }) {
  const { status } = state
  const loading = status === 'loading'

  return (
    <Modal title={TITLES[status]} onClose={onClose} width={420} closable={!loading}>
      <div className={`rf-body rf-${status}`} aria-busy={loading}>
        {loading && (
          <>
            <span className="rf-spinner" aria-hidden="true" />
            <LoadingSteps />
          </>
        )}

        {status === 'updated' && (
          <>
            <CheckCircle2 size={36} className="rf-icon" aria-hidden="true" />
            <ul className="rf-changes">
              {state.changes.map((c) => <li key={c}>{c}</li>)}
            </ul>
            <p className="rf-time">Diperbarui pukul {formatJam(state.time)}</p>
          </>
        )}

        {status === 'unchanged' && (
          <>
            <Info size={36} className="rf-icon" aria-hidden="true" />
            <p className="rf-text">Tidak ada perubahan sejak pembaruan terakhir.</p>
            <p className="rf-time">Dicek pukul {formatJam(state.time)}</p>
          </>
        )}

        {status === 'failed' && (
          <>
            <AlertTriangle size={36} className="rf-icon" aria-hidden="true" />
            <p className="rf-text" role="alert">{state.error}</p>
            <p className="rf-time">Angka yang tampil masih data sebelumnya.</p>
          </>
        )}
      </div>

      {!loading && (
        <div className="form-actions rf-actions">
          {status === 'failed' && (
            <button className="btn btn-primary" onClick={onRetry}>Coba lagi</button>
          )}
          <button className="btn" onClick={onClose} autoFocus>Tutup</button>
        </div>
      )}
    </Modal>
  )
}
