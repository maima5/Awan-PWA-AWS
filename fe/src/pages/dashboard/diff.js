// Bandingkan data dashboard lama vs baru -> daftar perubahan yang bisa dibaca.
// last_updated sengaja TIDAK dibandingkan (selalu berubah tiap request).
import { rupiah } from '../../utils/format.js'

const NUMBER_FIELDS = [
  ['total_products', 'Total Barang'],
  ['total_categories', 'Total Kategori'],
  ['total_suppliers', 'Total Pemasok'],
  ['active_suppliers', 'Pemasok Aktif'],
  ['total_unpaid', 'Total Kasbon Belum Lunas', rupiah],
  ['debtor_count', 'Pelanggan Berutang']
]

// Kasbon terbaru: kasbon baru, kasbon yang hilang dari daftar, atau status/nominal yang berubah
function diffRecentDebts(oldList = [], newList = []) {
  const oldById = new Map(oldList.map((d) => [d.id, d]))
  const newIds = new Set(newList.map((d) => d.id))
  const added = newList.filter((d) => !oldById.has(d.id))
  const removed = oldList.filter((d) => !newIds.has(d.id))
  const changed = newList.filter((d) => {
    const o = oldById.get(d.id)
    return o && (o.display_status !== d.display_status || o.amount !== d.amount || o.customer_name !== d.customer_name)
  })

  const out = []
  if (added.length) {
    const who = added.map((d) => `${d.customer_name ?? '-'} ${rupiah(d.amount)}`).join(', ')
    out.push(`Kasbon Terbaru: ${added.length} kasbon baru (${who})`)
  }
  if (removed.length && !added.length) out.push(`Kasbon Terbaru: ${removed.length} kasbon tidak lagi tampil`)
  for (const d of changed) {
    const o = oldById.get(d.id)
    if (o.display_status !== d.display_status) {
      out.push(`Kasbon ${d.customer_name ?? '-'}: ${o.display_status} → ${d.display_status}`)
    } else {
      out.push(`Kasbon ${d.customer_name ?? '-'}: data berubah`)
    }
  }
  return out
}

// Stok menipis: jumlah barang, barang yang masuk/keluar daftar, dan sisa stok yang berubah
function diffLowStock(oldList = [], newList = []) {
  const oldById = new Map(oldList.map((p) => [p.id, p]))
  const newById = new Map(newList.map((p) => [p.id, p]))
  const added = newList.filter((p) => !oldById.has(p.id)).map((p) => p.name)
  const removed = oldList.filter((p) => !newById.has(p.id)).map((p) => p.name)
  const stockChanged = newList.filter((p) => oldById.has(p.id) && oldById.get(p.id).stock !== p.stock)

  const out = []
  if (added.length || removed.length) {
    const detail = [...added.map((n) => `+ ${n}`), ...removed.map((n) => `− ${n}`)].join(', ')
    out.push(`Stok Menipis: ${oldList.length} → ${newList.length} barang (${detail})`)
  }
  for (const p of stockChanged) {
    out.push(`Stok ${p.name}: ${oldById.get(p.id).stock} → ${p.stock}`)
  }
  return out
}

export function diffDashboard(oldData, newData) {
  if (!oldData) return []
  const changes = []
  for (const [key, label, fmt = String] of NUMBER_FIELDS) {
    if (oldData[key] !== newData[key]) changes.push(`${label}: ${fmt(oldData[key])} → ${fmt(newData[key])}`)
  }
  changes.push(...diffRecentDebts(oldData.recent_debts, newData.recent_debts))
  changes.push(...diffLowStock(oldData.low_stock_products, newData.low_stock_products))
  return changes
}
