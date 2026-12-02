import api, { unwrap } from './api.js'

// Ringkasan dashboard -> data: {
//   today, total_products, total_categories, total_suppliers, active_suppliers,
//   total_unpaid, debtor_count, recent_debts[], low_stock_count, low_stock_products[], last_updated
// }
export const getDashboard = () => api.get('/api/dashboard').then(unwrap)

export { getApiError, getErrorMessage } from './api.js'
