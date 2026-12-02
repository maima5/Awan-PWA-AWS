import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import { ICON_MD } from './icons.js'

// Toast hijau untuk aksi berhasil, merah untuk gagal. Hilang sendiri setelah 4 detik.
//   const [toast, showToast] = useToast()
//   showToast('Berhasil disimpan')            showToast('Gagal ...', 'danger')
//   <Toast toast={toast} />
export function useToast(duration = 4000) {
  const [toast, setToast] = useState(null)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), duration)
    return () => clearTimeout(t)
  }, [toast, duration])
  const show = useCallback((message, tone = 'success') => setToast({ message, tone, at: Date.now() }), [])
  return [toast, show]
}

export default function Toast({ toast }) {
  if (!toast) return null
  const danger = toast.tone === 'danger'
  const Icon = danger ? AlertCircle : CheckCircle2
  return (
    <div className={`toast toast--${danger ? 'danger' : 'success'}`} role={danger ? 'alert' : 'status'}>
      <Icon size={ICON_MD} aria-hidden="true" />
      <span>{toast.message}</span>
    </div>
  )
}
