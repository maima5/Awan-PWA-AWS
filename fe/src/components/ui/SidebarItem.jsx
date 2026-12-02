import { NavLink } from 'react-router-dom'
import { ICON_MD } from './icons.js'

// Item menu samping. Aktif: latar oranye lembut, teks oranye, garis kiri 3px. Label satu baris.
export default function SidebarItem({ to, icon: Icon, label }) {
  return (
    <NavLink to={to} className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}>
      <Icon size={ICON_MD} aria-hidden="true" />
      {label}
    </NavLink>
  )
}
