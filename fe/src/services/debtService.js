import api, { unwrap } from './api.js'

// Daftar kasbon (terbaru dulu). Backend belum punya filter pelanggan,
// jadi halaman memuat sampai 100 baris lalu memfilter & membagi halaman di sisi klien.
export const getDebts = (params) => api.get('/api/debts', { params }).then(unwrap)

// Catat kasbon -> stok berkurang + tercatat di Barang Keluar (alasan 'debt') otomatis.
// body: { customer_id, product_id, quantity, date, due_date? }   (amount dihitung server)
// Respons: debt + stock_out_id + current_stock + is_low_stock
export const createDebt = (body) => api.post('/api/debts', body).then(unwrap)

// Tandai lunas (stok tidak berubah). 409 jika sudah lunas.
// Respons: debt + customer_unpaid_total
export const payDebt = (id) => api.patch(`/api/debts/${id}/pay`).then(unwrap)

// CATATAN: belum ada di controller backend yang ada; mengikuti pola REST (DELETE /api/debts/:id)
export const deleteDebt = (id) => api.delete(`/api/debts/${id}`).then(unwrap)

export const getCustomers = (params) => api.get('/api/customers', { params }).then(unwrap)
export const getProducts = (params) => api.get('/api/products', { params }).then(unwrap)

export const isPaid = (d) => d.status === 'paid'

export { getApiError } from './api.js'
