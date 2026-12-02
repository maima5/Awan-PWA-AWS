import axios from 'axios'

// Satu-satunya pintu ke backend. Jangan fetch dengan URL hardcode.
// URL backend diambil dari fe/.env (VITE_API_URL), default ke backend lokal.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 10000
})

// Semua response backend berbentuk { success, data, meta }.
// Kalau bukan, biasanya VITE_API_URL salah dan request nyasar ke server Vite (balasannya index.html).
// Nama event yang dikirim setiap kali data berhasil diubah (POST/PUT/PATCH/DELETE).
// Didengar oleh NotificationsProvider supaya lonceng ikut diperbarui tanpa reload halaman.
export const DATA_CHANGED = 'warung:data-changed'

api.interceptors.response.use((res) => {
  if (res.data && typeof res.data === 'object' && 'success' in res.data) {
    const method = (res.config?.method || 'get').toLowerCase()
    if (method !== 'get' && res.data.success) window.dispatchEvent(new Event(DATA_CHANGED))
    return res
  }
  const err = new Error('Respons bukan dari backend Warung Kita')
  err.code = 'BAD_SHAPE'
  err.config = res.config
  return Promise.reject(err)
})

// { success, data, meta } -> { data, meta }
export const unwrap = (res) => ({ data: res.data.data, meta: res.data.meta })

// Ambil error dari format backend { success: false, error: { message, field, code? } }.
// Selalu mengembalikan { message, field, code } supaya form bisa menandai field yang salah
// dan halaman bisa menangani error khusus (mis. code 'NEGATIVE_STOCK').
export function getApiError(err, fallback = 'Terjadi kesalahan, coba lagi.') {
  const body = err?.response?.data
  if (body?.error?.message) {
    return { message: body.error.message, field: body.error.field ?? null, code: body.error.code ?? null }
  }
  if (err?.code === 'BAD_SHAPE') {
    return {
      message:
        'Respons bukan dari backend Warung Kita. Pastikan VITE_API_URL di fe/.env mengarah ke server backend (mis. http://localhost:3000), lalu jalankan ulang npm run dev.',
      field: null
    }
  }
  if (err?.code === 'ECONNABORTED' || err?.code === 'ETIMEDOUT') {
    return { message: 'Server tidak merespons dalam 10 detik. Periksa koneksi atau server backend.', field: null }
  }
  if (!err?.response) {
    return { message: 'Tidak dapat terhubung ke server. Pastikan backend menyala dan VITE_API_URL benar.', field: null }
  }
  return { message: `${fallback} (kode ${err.response.status})`, field: null }
}

// Versi singkat: hanya pesan error (string)
export const getErrorMessage = (err, fallback) => getApiError(err, fallback).message

export default api
