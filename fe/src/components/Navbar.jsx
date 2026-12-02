import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import {
  Store, LayoutDashboard, Package, LayoutGrid, Truck, Users,
  Download, Upload, Wallet, History, Bell, Menu
} from 'lucide-react'

// Rute sama dengan branch fe-athaya (AppLayout) supaya menu tetap cocok setelah digabung
const MENU = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/barang', label: 'Barang', icon: Package },
  { to: '/kategori', label: 'Kategori', icon: LayoutGrid },
  { to: '/pemasok', label: 'Pemasok', icon: Truck },
  { to: '/pelanggan', label: 'Pelanggan', icon: Users },
  { to: '/barang-masuk', label: 'Barang Masuk', icon: Download },
  { to: '/barang-keluar', label: 'Barang Keluar', icon: Upload },
  { to: '/kasbon', label: 'Kasbon', icon: Wallet }
]
const RIWAYAT_PEMASOK = '/pemasok?riwayat=semua'

/* Status buka/tutup menu di layar kecil */
const NavContext = createContext({ open: false, setOpen: () => {} })

export function NavProvider({ children }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  return <NavContext.Provider value={{ open, setOpen }}>{children}</NavContext.Provider>
}

// Teks stok untuk satu barang (field mengikuti productView di backend)
export const stockLabel = (p) => {
  const q = p.stock ?? p.qty ?? p.quantity
  return q == null ? '' : `${q}${p.unit ? ' ' + p.unit : ''}`
}

export function Sidebar() {
  const { open, setOpen } = useContext(NavContext)
  const { pathname, search } = useLocation()
  // "Riwayat Pemasok" = halaman Pemasok + ?riwayat=semua; jangan sorot dua menu sekaligus
  const riwayatActive = pathname === '/pemasok' && search.includes('riwayat=semua')

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  return (
    <>
      <aside className={`sidebar${open ? ' open' : ''}`} id="sidebar">
        <div className="brand">
          <Store size={18} />
          Warung Kita
        </div>
        <nav className="menu" aria-label="Menu utama">
          <p className="menu-label">MENU</p>
          {MENU.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => (isActive && !(to === '/pemasok' && riwayatActive) ? 'active' : '')}
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
          <Link to={RIWAYAT_PEMASOK} className={riwayatActive ? 'active' : ''}>
            <History size={15} />
            Riwayat Pemasok
          </Link>
        </nav>
        <div className="sidebar-user">
          <strong>Bu Santi</strong>
          <span>Pemilik Warung</span>
        </div>
      </aside>
      {open && <div className="backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
    </>
  )
}

/**
 * alertCount : jumlah barang stok menipis (low_stock_count)
 * lowStock   : daftar barang stok menipis (low_stock_products)
 */
export function Topbar({ title, alertCount = 0, lowStock = [] }) {
  const { open, setOpen } = useContext(NavContext)
  const [show, setShow] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!show) return
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setShow(false)
    const onKey = (e) => e.key === 'Escape' && setShow(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [show])

  const shown = lowStock.slice(0, 5)

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="icon-btn menu-btn"
          aria-label="Buka menu"
          aria-expanded={open}
          aria-controls="sidebar"
          onClick={() => setOpen(true)}
        >
          <Menu size={14} />
        </button>
        <h1>{title}</h1>
      </div>

      <div className="topbar-right">
        <div className="bell" ref={ref}>
          <button
            className="icon-btn"
            aria-haspopup="true"
            aria-expanded={show}
            aria-label={alertCount > 0 ? `Notifikasi, ${alertCount} barang stok menipis` : 'Notifikasi'}
            onClick={() => setShow((v) => !v)}
          >
            <Bell size={14} />
            {alertCount > 0 && <span className="dot" />}
          </button>

          {show && (
            <div className="popover" role="dialog" aria-label="Notifikasi">
              {alertCount === 0 ? (
                <p className="pop-empty">Belum ada notifikasi.</p>
              ) : (
                <>
                  <p className="pop-title">Stok menipis ({alertCount})</p>
                  <ul>
                    {shown.map((p) => (
                      <li key={p.id}>
                        <span>{p.name}</span>
                        <b>{stockLabel(p)}</b>
                      </li>
                    ))}
                  </ul>
                  {alertCount > shown.length && (
                    <p className="pop-more">+{alertCount - shown.length} barang lainnya</p>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="profile">
          <strong>Bu Santi</strong>
          <span>Pemilik</span>
        </div>
      </div>
    </header>
  )
}

export default Sidebar
