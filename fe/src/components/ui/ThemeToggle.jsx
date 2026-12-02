import { Moon, Sun } from 'lucide-react'
import { ICON_MD } from './icons.js'
import { useTheme } from './theme.js'
import Toast, { useToast } from './Toast.jsx'

// Tombol sekunder 40px: ikon + teks. Di layar < 768px hanya ikon (teks disembunyikan CSS).
export default function ThemeToggle() {
  const [theme, setTheme] = useTheme()
  const [toast, showToast] = useToast(2000)
  const dark = theme === 'dark'
  const label = dark ? 'Mode Terang' : 'Mode Malam'
  const Icon = dark ? Sun : Moon

  const toggle = () => {
    setTheme(dark ? 'light' : 'dark')
    showToast(dark ? 'Mode terang aktif' : 'Mode malam aktif')
  }

  return (
    <>
      <button type="button" className="theme-toggle" onClick={toggle} aria-label={label} title={label}>
        <Icon size={ICON_MD} aria-hidden="true" />
        <span>{label}</span>
      </button>
      <Toast toast={toast} />
    </>
  )
}
