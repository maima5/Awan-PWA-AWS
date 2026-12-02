import { Topbar } from './Navbar.jsx'

// Pembungkus halaman. Sidebar dipasang sekali di App.jsx, jadi di sini cukup Topbar + area konten.
// Isi lonceng diambil Topbar sendiri dari NotificationsProvider (sama di semua halaman).
export default function AppLayout({ title, children }) {
  return (
    <>
      <Topbar title={title} />
      <div className="content">{children}</div>
    </>
  )
}
