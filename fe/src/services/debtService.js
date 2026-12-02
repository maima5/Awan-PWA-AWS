import api, { unwrap } from './api.js'

// Satu kasbon = satu nota berisi beberapa barang:
//   { id, customer_id, customer_name, date, due_date, status, display_status, amount,
//     items: [{ product_id, product_name, unit, price, quantity, subtotal }],
//     item_count, total_quantity, items_summary ("Minyak Goreng, Kopi +1 lainnya") }

// Daftar kasbon (terbaru dulu). Backend belum punya filter pelanggan,
// jadi halaman memuat sampai 100 baris lalu memfilter & membagi halaman di sisi klien.
export const getDebts = (params) => api.get('/api/debts', { params }).then(unwrap)

// Catat kasbon -> stok tiap barang berkurang + tercatat di Barang Keluar (alasan 'debt') per barang.
// body: { customer_id, items: [{ product_id, quantity }], date?, due_date? }   (harga & total dihitung server)
// Respons: nota + stock_out_ids + products: [{ id, name, unit, current_stock, is_low_stock }]
// Gagal per barang: error.code 'ITEM_ERRORS', error.items: [{ index, product_id, message }]
export const createDebt = (body) => api.post('/api/debts', body).then(unwrap)

// Tandai lunas (stok tidak berubah). 409 jika sudah lunas.
// Respons: nota + customer_unpaid_total
export const payDebt = (id) => api.patch(`/api/debts/${id}/pay`).then(unwrap)

// CATATAN: belum ada di controller backend yang ada; mengikuti pola REST (DELETE /api/debts/:id)
export const deleteDebt = (id) => api.delete(`/api/debts/${id}`).then(unwrap)

export const getCustomers = (params) => api.get('/api/customers', { params }).then(unwrap)
export const getProducts = (params) => api.get('/api/products', { params }).then(unwrap)

export const isPaid = (d) => d.status === 'paid'
export const ITEM_ERRORS = 'ITEM_ERRORS'

// display_status -> tone Badge: Lunas hijau, Lewat Tempo merah, Belum Lunas oranye (peringatan ringan)
export const statusTone = (d) =>
  d.display_status === 'Lunas' || isPaid(d) ? 'success' : d.display_status === 'Lewat Tempo' ? 'danger' : 'warn'

export { getApiError } from './api.js'
