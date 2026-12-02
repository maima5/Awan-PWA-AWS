import { Routes, Route, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import OfflineBanner from './components/OfflineBanner.jsx'
import Home from './pages/Home.jsx'
import Items from './pages/Items.jsx'
import NotFound from './pages/NotFound.jsx'
import Pemasok from './pages/Pemasok.jsx'
import Pelanggan from './pages/Pelanggan.jsx'
import BarangMasuk from './pages/BarangMasuk.jsx'

// Halaman yang memakai layout sidebar (AppLayout) sendiri.
// Halaman baru cukup ditambahkan di sini.
const SIDEBAR_PAGES = [
  { path: '/pemasok', element: <Pemasok /> },
  { path: '/pelanggan', element: <Pelanggan /> },
  { path: '/barang-masuk', element: <BarangMasuk /> }
]

export default function App() {
  const { pathname } = useLocation()

  // Halaman ber-sidebar tidak memakai Navbar & container bawaan template
  if (SIDEBAR_PAGES.some((p) => p.path === pathname)) {
    return (
      <>
        <OfflineBanner />
        <Routes>
          {SIDEBAR_PAGES.map((p) => <Route key={p.path} path={p.path} element={p.element} />)}
        </Routes>
      </>
    )
  }

  return (
    <>
      <OfflineBanner />
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/items" element={<Items />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  )
}
