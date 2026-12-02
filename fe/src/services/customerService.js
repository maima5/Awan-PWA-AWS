import api from './api.js'

const unwrap = (res) => ({ data: res.data.data, meta: res.data.meta })

export const getCustomers = (params) => api.get('/api/customers', { params }).then(unwrap)
export const createCustomer = (body) => api.post('/api/customers', body).then(unwrap)
export const updateCustomer = (id, body) => api.put(`/api/customers/${id}`, body).then(unwrap)
export const deleteCustomer = (id) => api.delete(`/api/customers/${id}`).then(unwrap)

// Kasbon belum lunas milik 1 pelanggan -> data: { customer, total_unpaid, rows }
export const getCustomerDebts = (id) => api.get(`/api/customers/${id}/debts`).then(unwrap)

export { getApiError } from './supplierService.js'
