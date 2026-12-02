import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { getNotifications } from '../services/notificationService.js'
import { DATA_CHANGED } from '../services/api.js'

// Satu sumber data lonceng untuk SEMUA halaman (dipasang sekali di App.jsx).
// Dimuat ulang: saat aplikasi dibuka, saat pindah halaman, setiap ada data yang
// berhasil diubah (event DATA_CHANGED dari api.js), dan lewat refresh() (mis. tombol
// "Perbarui data" di Dashboard).
const NotificationsContext = createContext({ count: 0, items: [], refresh: () => {} })

export function NotificationsProvider({ children }) {
  const [state, setState] = useState({ count: 0, items: [] })
  const { pathname } = useLocation()
  const latest = useRef(0) // abaikan balasan lama jika ada request yang lebih baru

  const refresh = useCallback(async () => {
    const ticket = ++latest.current
    try {
      const { data } = await getNotifications()
      if (ticket === latest.current) setState({ count: data.count, items: data.items })
    } catch {
      // Gagal (mis. offline): biarkan isi lonceng yang terakhir
    }
  }, [])

  useEffect(() => { refresh() }, [pathname, refresh])

  useEffect(() => {
    window.addEventListener(DATA_CHANGED, refresh)
    return () => window.removeEventListener(DATA_CHANGED, refresh)
  }, [refresh])

  return (
    <NotificationsContext.Provider value={{ ...state, refresh }}>
      {children}
    </NotificationsContext.Provider>
  )
}

export const useNotifications = () => useContext(NotificationsContext)
