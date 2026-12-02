import api, { unwrap } from './api.js'

// Daftar kategori (+ product_count). params: { page, per_page }
export const getCategories = (params) => api.get('/api/categories', { params }).then(unwrap)

// Semua kategori sekaligus, mis. untuk dropdown
export const getAllCategories = () => getCategories({ per_page: 100 })

// body: { name }
export const createCategory = (body) => api.post('/api/categories', body).then(unwrap)
export const updateCategory = (id, body) => api.put(`/api/categories/${id}`, body).then(unwrap)

// 409 jika kategori masih dipakai barang
export const deleteCategory = (id) => api.delete(`/api/categories/${id}`).then(unwrap)

export { getApiError, getErrorMessage } from './api.js'
