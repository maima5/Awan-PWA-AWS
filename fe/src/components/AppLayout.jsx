import { Topbar } from './Navbar.jsx'

// Pembungkus halaman (Pemasok, Pelanggan, Barang Masuk).
// Sidebar sudah dipasang sekali di App.jsx, jadi di sini cukup Topbar + area konten.
export default function AppLayout({ title, children }) {
  return (
    <>
      <Topbar title={title} />
      <div className="content">{children}</div>
    </>
  )
}
