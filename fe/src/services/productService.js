import api, { unwrap } from './api.js'

// Daftar barang (+ category_name, is_low_stock).
// params: { search, category_id, page, per_page } — yang kosong tidak dikirim.
// lowStock = true -> hanya barang stok menipis (?low_stock=true)
export const getProducts = ({ search, categoryId, lowStock, page = 1, perPage } = {}) =>
  api
    .get('/api/products', {
      params: {
        page,
        ...(perPage ? { per_page: perPage } : {}),
        ...(search ? { search } : {}),
        ...(categoryId ? { category_id: categoryId } : {}),
        ...(lowStock ? { low_stock: true } : {})
      }
    })
    .then(unwrap)

// body: { name, category_id, unit, price, min_stock }. Barang baru selalu stok 0 (stock diabaikan backend).
export const createProduct = (body) => api.post('/api/products', body).then(unwrap)

// body sama seperti create, tanpa stock (stok hanya berubah lewat barang masuk/keluar)
export const updateProduct = (id, body) => api.put(`/api/products/${id}`, body).then(unwrap)

// 409 jika barang sudah punya riwayat transaksi
export const deleteProduct = (id) => api.delete(`/api/products/${id}`).then(unwrap)

export { getApiError, getErrorMessage } from './api.js'
