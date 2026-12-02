// Tanggal hari ini (zona Asia/Jakarta) dalam format YYYY-MM-DD, sama seperti backend.
// Dipakai untuk nilai awal & batas maksimal input tanggal (<input type="date" max=...>).
// Jangan pakai toISOString(): itu UTC, jadi salah tanggal sebelum jam 07.00 WIB.
const jakartaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
})

export const todayISO = () => jakartaDate.format(new Date())

// '2026-12-03' + 7 -> '2026-12-10' (hitung di UTC supaya tidak bergeser zona waktu)
export const addDaysISO = (iso, days) => {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
