// Helper tanggal berformat "YYYY-MM-DD". Perbandingan string aman
// karena formatnya tetap (leksikografis = kronologis).
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  // Tolak tanggal yang tidak ada, misalnya 2024-02-30
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

function addDays(value, days) {
  const d = new Date(`${value}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

module.exports = { isValidDate, addDays }
