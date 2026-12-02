import { Routes, Route, Navigate } from 'react-router-dom'
import { Sidebar, NavProvider } from './components/Navbar.jsx'
import OfflineBanner from './components/OfflineBanner.jsx'
import { NotificationsProvider } from './components/Notifications.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Barang from './pages/Barang.jsx'
import Kategori from './pages/Kategori.jsx'
import Pemasok from './pages/Pemasok.jsx'
import Pelanggan from './pages/Pelanggan.jsx'
import BarangMasuk from './pages/BarangMasuk.jsx'
import BarangKeluar from './pages/BarangKeluar.jsx'
import Kasbon from './pages/Kasbon.jsx'
import RiwayatPemasok from './pages/RiwayatPemasok.jsx'
import NotFound from './pages/NotFound.jsx'

// Satu layout (Sidebar) untuk semua halaman. Rute mengikuti menu sidebar:
// /dashboard, /barang, /kategori, /pemasok, /pelanggan, /barang-masuk, /barang-keluar, /kasbon, /riwayat-pemasok
// NotificationsProvider dipasang sekali di sini supaya isi lonceng sama di semua halaman.
export default function App() {
  return (
    <NavProvider>
      <NotificationsProvider>
        <div className="layout">
          <Sidebar />
          <main className="main">
            <OfflineBanner />
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/barang" element={<Barang />} />
              <Route path="/kategori" element={<Kategori />} />
              <Route path="/pemasok" element={<Pemasok />} />
              <Route path="/pelanggan" element={<Pelanggan />} />
              <Route path="/barang-masuk" element={<BarangMasuk />} />
              <Route path="/barang-keluar" element={<BarangKeluar />} />
              <Route path="/kasbon" element={<Kasbon />} />
              <Route path="/riwayat-pemasok" element={<RiwayatPemasok />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
        </div>
      </NotificationsProvider>
    </NavProvider>
  )
}
