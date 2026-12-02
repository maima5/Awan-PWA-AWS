import api, { unwrap } from './api.js'

// Riwayat barang masuk (terbaru dulu)
export const getStockEntries = (params) => api.get('/api/stock-entries', { params }).then(unwrap)

// Catat barang masuk -> stok barang bertambah otomatis di backend
// body: { product_id | new_product, supplier_id, quantity, buy_price, date? }
// new_product: { name, category_id, unit, price, min_stock } -> barang dibuat sekaligus (stok 0 + quantity).
// Jika ada isian yang salah, barang baru TIDAK dibuat. Field error barang baru: 'new_product.<field>'.
// Respons: entry + stock_before + current_stock + is_low_stock + new_product_created + product
export const createStockEntry = (body) => api.post('/api/stock-entries', body).then(unwrap)

// Ubah catatan barang masuk -> stok disesuaikan backend (jumlah lama dibatalkan, jumlah baru diterapkan).
// Jika stok akan minus, backend membalas 409 dengan error.code 'NEGATIVE_STOCK'.
// force = true -> stok yang minus dijadikan 0.
export const updateStockEntry = (id, body, { force = false } = {}) =>
  api.put(`/api/stock-entries/${id}`, body, { params: force ? { force: true } : {} }).then(unwrap)

// Hapus catatan barang masuk -> stok barang dikurangi jumlah catatan. force sama seperti di atas.
export const deleteStockEntry = (id, { force = false } = {}) =>
  api.delete(`/api/stock-entries/${id}`, { params: force ? { force: true } : {} }).then(unwrap)

// Daftar barang untuk dropdown
export const getProducts = (params) => api.get('/api/products', { params }).then(unwrap)

export const NEGATIVE_STOCK = 'NEGATIVE_STOCK'

export { getApiError } from './api.js'
