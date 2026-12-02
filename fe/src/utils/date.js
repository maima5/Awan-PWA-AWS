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
