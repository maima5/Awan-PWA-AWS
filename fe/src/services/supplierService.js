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

// Semua pemasok (untuk dropdown). Mengikuti total_pages dari backend, jadi tetap lengkap
// walaupun backend membatasi per_page.
export async function getAllSuppliers() {
  const first = await getSuppliers({ page: 1, per_page: 100 })
  let all = first.data
  for (let p = 2; p <= (first.meta?.total_pages ?? 1); p++) {
    all = all.concat((await getSuppliers({ page: p, per_page: 100 })).data)
  }
  return all
}
