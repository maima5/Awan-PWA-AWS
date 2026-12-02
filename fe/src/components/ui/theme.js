import { useCallback, useState } from 'react'

// Mode terang / malam. Pilihan disimpan di localStorage "warung-theme" = 'light' | 'dark'.
// Default 'light' (tidak mengikuti sistem). Tema dipasang sebelum aplikasi tampil oleh
// script kecil di index.html; di sini hanya membaca & mengganti atribut data-theme.
// Warna TIDAK diatur di sini: semua lewat token CSS di [data-theme="dark"].
export const THEME_KEY = 'warung-theme'

export function readTheme() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

export function useTheme() {
  const [theme, setThemeState] = useState(readTheme)
  const setTheme = useCallback((next) => {
    document.documentElement.setAttribute('data-theme', next)
    try {
      localStorage.setItem(THEME_KEY, next)
    } catch {
      // localStorage tidak tersedia (mode privat, dll.): tema tetap berlaku sampai halaman ditutup
    }
    setThemeState(next)
  }, [])
  return [theme, setTheme]
}
