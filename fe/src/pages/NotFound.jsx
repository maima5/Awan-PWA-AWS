import { Link } from 'react-router-dom'
import AppLayout from '../components/AppLayout.jsx'
import { Card } from '../components/ui/index.js'

export default function NotFound() {
  return (
    <AppLayout title="Halaman tidak ditemukan">
      <Card className="empty-state">
        Halaman ini belum tersedia. <Link className="btn btn--link" to="/">Kembali ke Dashboard</Link>
      </Card>
    </AppLayout>
  )
}
