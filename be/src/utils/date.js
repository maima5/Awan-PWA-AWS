// Helper tanggal berformat "YYYY-MM-DD". Perbandingan string aman
// karena formatnya tetap (leksikografis = kronologis).
const { TIMEZONE } = require('../config')

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// Format en-CA menghasilkan YYYY-MM-DD
const jakartaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
})

// Tanggal hari ini di zona Asia/Jakarta, dihitung setiap kali dipanggil.
// Jangan pakai toISOString(): itu UTC, jadi salah tanggal sebelum jam 07.00 WIB.
function today() {
  return jakartaDate.format(new Date())
}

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

// n hari sebelum hari ini (n negatif = hari mendatang)
const daysAgo = (n) => addDays(today(), -n)

module.exports = { today, isValidDate, addDays, daysAgo }
