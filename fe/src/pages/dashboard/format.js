// Helper format khusus dashboard. Format umum (rupiah, tanggal) ada di utils/format.js.

// 427500 -> 'Rp427,5 rb', 1250000 -> 'Rp1,3 jt'
export function rupiahRingkas(n) {
  const v = Number(n || 0)
  const f = (x) => x.toLocaleString('id-ID', { maximumFractionDigits: 1 })
  if (v >= 1_000_000) return `Rp${f(v / 1_000_000)} jt`
  if (v >= 1_000) return `Rp${f(v / 1_000)} rb`
  return `Rp${v}`
}

// 'YYYY-MM-DD' -> Date lokal (hindari geser zona waktu)
const parseDate = (s) => {
  const [y, m, d] = String(s).split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const formatTanggal = (s, opts) => parseDate(s).toLocaleDateString('id-ID', opts)

// '2026-12-02T14:55:03Z' -> '21.55.03 WIB' (pakai detik supaya terlihat berubah tiap diperbarui)
export const formatJam = (iso) =>
  new Date(iso).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta'
  }) + ' WIB'

// display_status dari backend ('Lunas' | 'Lewat Tempo' | 'Belum Lunas') -> tone Badge
const STATUS_TONE = { Lunas: 'success', 'Lewat Tempo': 'danger', 'Belum Lunas': 'warn' }
export const debtStatus = (displayStatus) => ({
  label: displayStatus || 'Belum Lunas',
  tone: STATUS_TONE[displayStatus] || 'warn'
})

// '2026-12-02T15:17:03Z' -> '22.17' (jam singkat untuk kalimat, mis. "dicek pukul 22.17")
export const formatJamPendek = (iso) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' })
