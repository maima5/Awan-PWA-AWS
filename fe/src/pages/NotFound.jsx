import { Link } from 'react-router-dom'
import { Topbar } from '../components/Navbar.jsx'

export default function NotFound() {
  return (
    <>
      <Topbar title="Halaman tidak ditemukan" />
      <div className="content">
        <div className="card empty">
          Halaman ini belum tersedia. <Link to="/">Kembali ke Dashboard</Link>
        </div>
      </div>
    </>
  )
}
