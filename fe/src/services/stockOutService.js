import api, { unwrap } from './api.js'

// Riwayat barang keluar (terbaru dulu). params: { page, per_page }
export const getStockOuts = (params) => api.get('/api/stock-outs', { params }).then(unwrap)

// Catat barang keluar -> stok barang berkurang otomatis di backend.
// body: { product_id, quantity, date, reason }
// Respons: record + product_name/unit (dari stockOutView) + current_stock + is_low_stock
export const createStockOut = (body) => api.post('/api/stock-outs', body).then(unwrap)

// Ubah / hapus catatan (baris Kasbon tidak boleh diubah di sini, hanya lewat menu Kasbon).
// CATATAN: controller backend yang ada baru punya list & create; kedua endpoint ini
// mengikuti pola Barang Masuk (PUT/DELETE /api/stock-outs/:id).
export const updateStockOut = (id, body) => api.put(`/api/stock-outs/${id}`, body).then(unwrap)
export const deleteStockOut = (id) => api.delete(`/api/stock-outs/${id}`).then(unwrap)

// Daftar barang untuk dropdown (ada stok terkini)
export const getProducts = (params) => api.get('/api/products', { params }).then(unwrap)

// Alasan yang boleh dipilih di form ('debt' sengaja tidak ada: dicatat otomatis lewat menu Kasbon).
// Nilai (value) harus sama dengan OUT_REASONS di be/src/config.
export const REASONS = [
  { value: 'sold', label: 'Terjual' },
  { value: 'damaged', label: 'Rusak' },
  { value: 'expired', label: 'Kedaluwarsa' }
]
const LABELS = { ...Object.fromEntries(REASONS.map((r) => [r.value, r.label])), debt: 'Kasbon' }
export const reasonLabel = (row) => row.reason_label || LABELS[row.reason] || row.reason
export const isDebtRow = (row) => row.reason === 'debt' || row.debt_id != null

export { getApiError } from './api.js'
