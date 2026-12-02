import { useEffect, useState } from 'react'
import { Check, X, RotateCw, WifiOff } from 'lucide-react'
import { Button, Modal, ModalActions, Spinner, ICON_MD } from '../../components/ui/index.js'
import { formatJam, formatJamPendek } from './format.js'

const LOADING_STEPS = ['Mengambil data barang...', 'Menghitung kasbon...', 'Menyusun ringkasan...']
const STEP_MS = 650
const AUTO_CLOSE_MS = 4000

// Hijau = kabar baik (unchanged & updated), merah hanya untuk gagal, spinner abu.
const TITLES = {
  loading: 'Memperbarui data...',
  updated: 'Data berhasil diperbarui',
  unchanged: 'Semua data sudah terbaru',
  failed: 'Data belum bisa diperbarui'
}

// Teks bertahap selama loading (berhenti di langkah terakhir)
function LoadingSteps() {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(s + 1, LOADING_STEPS.length - 1)), STEP_MS)
    return () => clearInterval(t)
  }, [])
  return <p aria-live="polite">{LOADING_STEPS[step]}</p>
}

/**
 * state: { status: 'loading' | 'updated' | 'unchanged' | 'failed', changes?, time?, since?, error? }
 * time  : last_updated (ISO) dari data baru
 * since : last_updated (ISO) data sebelumnya = kapan terakhir dicek
 */
export default function RefreshModal({ state, onClose, onRetry }) {
  const { status } = state
  const loading = status === 'loading'
  const good = status === 'unchanged' || status === 'updated'

  // Kabar baik tertutup sendiri setelah 4 detik (tetap bisa ditutup manual)
  useEffect(() => {
    if (!good) return
    const t = setTimeout(onClose, AUTO_CLOSE_MS)
    return () => clearTimeout(t)
  }, [good, onClose, state])

  return (
    <Modal
      title={TITLES[status]}
      onClose={onClose}
      size="sm"
      closable={!loading}
      className={good ? 'rf-good' : status === 'failed' ? 'rf-failed' : ''}
    >
      <div className="rf-body" aria-busy={loading}>
        {loading && (
          <>
            <Spinner />
            <LoadingSteps />
          </>
        )}

        {good && (
          <span className="status-icon status-icon--success" aria-hidden="true"><Check size={ICON_MD} /></span>
        )}

        {status === 'unchanged' && (
          <p>Tidak ada perubahan sejak dicek pukul {formatJamPendek(state.since ?? state.time)}. Semuanya aman.</p>
        )}

        {status === 'updated' && (
          <>
            <ul className="rf-changes">
              {state.changes.map((c) => <li key={c}>{c}</li>)}
            </ul>
            <p className="rf-time">Diperbarui pukul {formatJam(state.time)}</p>
          </>
        )}

        {status === 'failed' && (
          <>
            <span className="status-icon status-icon--danger" aria-hidden="true"><WifiOff size={ICON_MD} /></span>
            <p role="alert">Periksa koneksi internet, lalu coba lagi.</p>
            <p className="rf-time">Angka yang tampil masih data sebelumnya.</p>
          </>
        )}
      </div>

      {!loading && (
        <ModalActions>
          {good ? (
            <Button variant="secondary" icon={Check} onClick={onClose} autoFocus>Oke, mengerti</Button>
          ) : (
            <>
              <Button variant="secondary" icon={X} onClick={onClose}>Tutup</Button>
              <Button variant="primary" icon={RotateCw} onClick={onRetry} autoFocus>Coba lagi</Button>
            </>
          )}
        </ModalActions>
      )}
    </Modal>
  )
}
