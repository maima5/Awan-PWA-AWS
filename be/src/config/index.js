// Konstanta aplikasi.
// Tanggal "hari ini" TIDAK dikunci: pakai today() dari utils/date.js (zona TIMEZONE).
module.exports = {
  TIMEZONE: 'Asia/Jakarta',
  PER_PAGE: 8,
  MAX_PER_PAGE: 100,
  DEBT_DUE_DAYS: 7, // default jatuh tempo kasbon
  MAX_DEBT_ITEMS: 20, // maksimal baris barang dalam satu nota kasbon
  ACTIVE_SUPPLIER_DAYS: 30, // pemasok aktif = punya barang masuk dalam 30 hari terakhir
  OUT_REASONS: ['sold', 'damaged', 'expired'], // alasan barang keluar yang boleh diinput user
  REASON_LABELS: {
    sold: 'Terjual',
    damaged: 'Rusak',
    expired: 'Kedaluwarsa',
    debt: 'Kasbon'
  }
}
