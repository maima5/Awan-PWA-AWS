import axios from 'axios'

// Satu-satunya pintu ke backend. Jangan fetch dengan URL hardcode.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 10000
})

// Ubah error axios jadi pesan yang menjelaskan penyebabnya.
export function getErrorMessage(err, fallback = 'Permintaan gagal.') {
  const res = err.response
  if (!res) {
    return 'Tidak ada respons dari server. Pastikan backend menyala dan CORS mengizinkan metode ini (DELETE/PUT).'
  }
  const msg = res.data?.message || res.data?.error
  if (msg) return msg
  const route = `${String(err.config?.method || '').toUpperCase()} ${err.config?.url || ''}`.trim()
  if (res.status === 404 || res.status === 405) {
    return `Backend belum punya route ini (${route}, kode ${res.status}).`
  }
  return `${fallback} (kode ${res.status})`
}

// Terima array polos, { data: [...] }, atau { items: [...] }
export const toList = (body) => {
  const v = body?.data ?? body
  if (Array.isArray(v)) return v
  if (Array.isArray(v?.items)) return v.items
  return []
}

export default api
