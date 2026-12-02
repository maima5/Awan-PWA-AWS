import { useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import {
  IconStore, IconGrid, IconBox, IconTruck, IconUsers, IconDownload,
  IconUpload, IconWallet, IconHistory, IconBell, IconMenu
} from './Icons.jsx'
import './AppLayout.css'

// Menu sidebar. Halaman milik anggota lain akan aktif setelah route-nya dibuat di App.jsx.
const MENU = [
  { to: '/dashboard', label: 'Dashboard', icon: IconGrid },
  { to: '/barang', label: 'Barang', icon: IconBox },
  { to: '/kategori', label: 'Kategori', icon: IconGrid },
  { to: '/pemasok', label: 'Pemasok', icon: IconTruck },
  { to: '/pelanggan', label: 'Pelanggan', icon: IconUsers },
  { to: '/barang-masuk', label: 'Barang Masuk', icon: IconDownload },
  { to: '/barang-keluar', label: 'Barang Keluar', icon: IconUpload },
  { to: '/kasbon', label: 'Kasbon', icon: IconWallet }
]

export default function AppLayout({ title, children }) {
  const [open, setOpen] = useState(false)
  const { pathname, search } = useLocation()
  const riwayatActive = pathname === '/pemasok' && search.includes('riwayat=semua')

  return (
    <div className="al-shell">
      {open && <div className="al-backdrop" onClick={() => setOpen(false)} />}

      <aside className={`al-sidebar ${open ? 'is-open' : ''}`}>
        <div className="al-brand">
          <IconStore size={26} />
          <span>Warung Kita</span>
        </div>
        <div className="al-menu-label">MENU</div>
        <nav className="al-nav" onClick={() => setOpen(false)}>
          {MENU.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `al-link ${isActive && !riwayatActive ? 'active' : ''}`
              }
            >
              <Icon /> {label}
            </NavLink>
          ))}
          <Link to="/pemasok?riwayat=semua" className={`al-link ${riwayatActive ? 'active' : ''}`}>
            <IconHistory /> Riwayat Pemasok
          </Link>
        </nav>
        <div className="al-user-bottom">
          <strong>Bu Santi</strong>
          <span>Pemilik Warung</span>
        </div>
      </aside>

      <div className="al-main">
        <header className="al-topbar">
          <button className="al-burger" onClick={() => setOpen(true)} aria-label="Buka menu">
            <IconMenu />
          </button>
          <h2>{title}</h2>
          <div className="al-topbar-right">
            <button className="al-bell" aria-label="Notifikasi">
              <IconBell />
              <i className="al-dot" />
            </button>
            <div className="al-user">
              <strong>Bu Santi</strong>
              <span>Pemilik</span>
            </div>
          </div>
        </header>
        <div className="al-content">{children}</div>
      </div>
    </div>
  )
}
