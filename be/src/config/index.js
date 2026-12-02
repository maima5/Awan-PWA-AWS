// Konstanta aplikasi.
// TODAY sengaja dibuat tetap agar cocok dengan data contoh (seed).
module.exports = {
  TODAY: '2024-05-20',
  PER_PAGE: 8,
  MAX_PER_PAGE: 100,
  DEBT_DUE_DAYS: 7, // default jatuh tempo kasbon
  ACTIVE_SUPPLIER_DAYS: 30, // pemasok aktif = punya barang masuk dalam 30 hari terakhir
  OUT_REASONS: ['sold', 'damaged', 'expired'], // alasan barang keluar yang boleh diinput user
  REASON_LABELS: {
    sold: 'Terjual',
    damaged: 'Rusak',
    expired: 'Kedaluwarsa',
    debt: 'Kasbon'
  }
}
