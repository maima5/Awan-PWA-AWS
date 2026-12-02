import api from './api.js'

// Backend membalas { success, data, meta } -> kita ambil res.data (body) lalu pecah.
const unwrap = (res) => ({ data: res.data.data, meta: res.data.meta })

export const getSuppliers = (params) => api.get('/api/suppliers', { params }).then(unwrap)
export const createSupplier = (body) => api.post('/api/suppliers', body).then(unwrap)
export const updateSupplier = (id, body) => api.put(`/api/suppliers/${id}`, body).then(unwrap)
export const deleteSupplier = (id) => api.delete(`/api/suppliers/${id}`).then(unwrap)

// Riwayat barang masuk. Tanpa supplierId = semua pemasok.
export const getSupplierHistory = ({ supplierId, page = 1, perPage = 5 }) =>
  api
    .get('/api/supplier-history', {
      params: { page, per_page: perPage, ...(supplierId ? { supplier_id: supplierId } : {}) }
    })
    .then(unwrap)

// Ambil pesan error dari format { success:false, error:{ message, field } }.
// Satu versi untuk semua service, ada di api.js.
export { getApiError } from './api.js'
