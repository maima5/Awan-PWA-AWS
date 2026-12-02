import api, { unwrap } from './api.js'

// Isi lonceng di header -> data: { count, items: [{ id, type, title, message, link }] }
// type: 'overdue' (kasbon lewat tempo) | 'due_soon' (jatuh tempo hari ini/besok) | 'low_stock'
// Selalu ambil dari server (tanpa cache) supaya angka di lonceng terbaru.
export const getNotifications = () =>
  api
    .get('/api/notifications', { adapter: 'fetch', fetchOptions: { cache: 'no-store' } })
    .then(unwrap)
