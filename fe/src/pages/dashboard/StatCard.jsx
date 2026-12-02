// Kartu angka ringkasan di dashboard
export default function StatCard({ label, icon: Icon, tone, value, hint }) {
  return (
    <article className="card stat">
      <span className="label">{label}</span>
      <div className="stat-body">
        <Icon size={16} className={`ico ${tone}`} />
        <span className="value">{value}</span>
      </div>
      <span className="hint">{hint}</span>
    </article>
  )
}
