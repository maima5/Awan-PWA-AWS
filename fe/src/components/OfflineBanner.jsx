import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'
import { ICON_SM } from './ui/icons.js'

export default function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine)

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  if (online) return null
  return (
    <div className="offline-banner" role="status">
      <WifiOff size={ICON_SM} />
      Kamu sedang offline. Data yang tampil bisa jadi bukan yang terbaru.
    </div>
  )
}
