import api from './api.js'

const unwrap = (res) => ({ data: res.data.data, meta: res.data.meta })

// Riwayat barang masuk (terbaru dulu)
export const getStockEntries = (params) => api.get('/api/stock-entries', { params }).then(unwrap)

// Catat barang masuk -> stok barang bertambah otomatis di backend
// body: { product_id, supplier_id, quantity, buy_price, date? }
export const createStockEntry = (body) => api.post('/api/stock-entries', body).then(unwrap)

// Daftar barang untuk dropdown
export const getProducts = (params) => api.get('/api/products', { params }).then(unwrap)

export { getApiError } from './supplierService.js'
