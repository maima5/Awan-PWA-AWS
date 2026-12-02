// Alur tombol "Perbarui data": ambil data baru + jeda minimal, lalu tentukan status modal.
import { getDashboard, getErrorMessage } from '../../services/dashboardService.js'
import { diffDashboard } from './diff.js'

export const MIN_LOADING_MS = 2000

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Hasil:
//   { status: 'updated',   data, changes }  -> ada perbedaan
//   { status: 'unchanged', data, changes: [] }
//   { status: 'failed',    error }           -> data lama jangan diganti
export async function refreshDashboard(oldData, { fetchDashboard = getDashboard, minDelay = MIN_LOADING_MS } = {}) {
  // Request & jeda berjalan BERSAMAAN. allSettled: kalau request gagal cepat, tetap tunggu jedanya.
  const [result] = await Promise.allSettled([fetchDashboard(), wait(minDelay)])

  if (result.status === 'rejected') {
    return { status: 'failed', error: getErrorMessage(result.reason, 'Data dashboard belum bisa dimuat.') }
  }
  const data = result.value.data
  const changes = diffDashboard(oldData, data)
  return { status: changes.length ? 'updated' : 'unchanged', data, changes }
}
