import { Card, ICON_MD } from '../../components/ui/index.js'

// Kartu angka ringkasan, rata kiri: label kecil, lalu ikon + angka, lalu keterangan.
// tone: 'brand' (oranye) | 'success' (hijau)
export default function StatCard({ label, icon: Icon, tone = 'brand', value, hint }) {
  return (
    <Card as="article" className="stat">
      <span className="stat-label">{label}</span>
      <div className="stat-main">
        <Icon size={ICON_MD} className={`tone-${tone}`} aria-hidden="true" />
        <span className="stat-value">{value}</span>
      </div>
      <span className="stat-hint">{hint}</span>
    </Card>
  )
}
