// Helper validasi dan akses data generik.
// Semua helper melempar HttpError jika gagal, sehingga controller cukup
// memanggilnya berurutan SEBELUM mengubah data apa pun.
const { PER_PAGE, MAX_PER_PAGE } = require('../config')
const { badRequest, notFound } = require('./httpError')
const { isValidDate, today } = require('./date')

function isBlank(value) {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '')
}

// Ubah angka / string angka menjadi integer. Selain itu -> NaN.
function toInt(value) {
  if (typeof value === 'number') return Number.isSafeInteger(value) ? value : NaN
  if (typeof value === 'string' && /^\s*-?\d+\s*$/.test(value)) {
    const n = Number(value)
    return Number.isSafeInteger(n) ? n : NaN
  }
  return NaN
}

// max(id) + 1, atau 1 jika list kosong
function nextId(list) {
  return list.length ? Math.max(...list.map((item) => item.id)) + 1 : 1
}

// Cari item berdasarkan id (dari URL). Tidak ketemu / id tidak valid -> 404.
function findById(list, id, label, field = 'id') {
  const n = toInt(id)
  const item = Number.isInteger(n) ? list.find((x) => x.id === n) : undefined
  if (!item) throw notFound(`${label} tidak ditemukan`, field)
  return item
}

// Referensi id dari body (mis. product_id). Kosong/format salah -> 400, tidak ada -> 404.
function requireRef(list, value, field, label) {
  if (isBlank(value)) throw badRequest(`${label} wajib dipilih`, field)
  if (!Number.isInteger(toInt(value))) throw badRequest(`${label} tidak valid`, field)
  return findById(list, value, label, field)
}

function requireText(value, field, label) {
  if (value !== undefined && value !== null && typeof value !== 'string') {
    throw badRequest(`${label} harus berupa teks`, field)
  }
  const text = (value || '').trim()
  if (!text) throw badRequest(`${label} wajib diisi`, field)
  return text
}

function requireInt(value, min, field, label) {
  if (isBlank(value)) throw badRequest(`${label} wajib diisi`, field)
  const n = toInt(value)
  if (!Number.isInteger(n)) throw badRequest(`${label} harus berupa bilangan bulat`, field)
  if (n < min) throw badRequest(`${label} minimal ${min}`, field)
  return n
}

// Tanggal transaksi: kosong -> hari ini, format YYYY-MM-DD, tidak boleh melebihi hari ini.
// today() dihitung per request (zona Asia/Jakarta).
function requireDate(value, field = 'date', label = 'Tanggal') {
  const now = today()
  if (isBlank(value)) return now
  if (!isValidDate(value)) throw badRequest(`${label} harus berformat YYYY-MM-DD`, field)
  if (value > now) throw badRequest(`${label} tidak boleh melebihi hari ini (${now})`, field)
  return value
}

// Tanggal opsional tanpa batas hari ini (mis. jatuh tempo). Kosong -> null.
function optionalDate(value, field, label) {
  if (isBlank(value)) return null
  if (!isValidDate(value)) throw badRequest(`${label} harus berformat YYYY-MM-DD`, field)
  return value
}

// Nomor telepon: hanya angka dan spasi, 9-15 digit.
function requirePhone(value, field = 'phone', label = 'Nomor telepon') {
  const text = requireText(value, field, label)
  if (!/^[0-9 ]+$/.test(text)) throw badRequest(`${label} hanya boleh berisi angka dan spasi`, field)
  const digits = text.replace(/ /g, '').length
  if (digits < 9 || digits > 15) throw badRequest(`${label} harus terdiri dari 9 sampai 15 digit`, field)
  return text.replace(/ +/g, ' ')
}

// Body request harus berupa objek JSON (boleh kosong).
function getBody(req) {
  const body = req.body
  if (body === undefined || body === null) return {}
  if (typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Body request harus berupa objek JSON')
  }
  return body
}

// Baca ?page= dan ?per_page= dari query string.
function parsePagination(query = {}) {
  const page = isBlank(query.page) ? 1 : requireInt(query.page, 1, 'page', 'Halaman')
  const perPage = isBlank(query.per_page)
    ? PER_PAGE
    : requireInt(query.per_page, 1, 'per_page', 'Jumlah data per halaman')
  if (perPage > MAX_PER_PAGE) {
    throw badRequest(`Jumlah data per halaman maksimal ${MAX_PER_PAGE}`, 'per_page')
  }
  return { page, perPage }
}

function paginate(list, page = 1, perPage = PER_PAGE) {
  const total = list.length
  return {
    items: list.slice((page - 1) * perPage, page * perPage),
    meta: {
      page,
      per_page: perPage,
      total,
      total_pages: Math.max(1, Math.ceil(total / perPage))
    }
  }
}

module.exports = {
  isBlank,
  toInt,
  nextId,
  findById,
  requireRef,
  requireText,
  requireInt,
  requireDate,
  optionalDate,
  requirePhone,
  getBody,
  parsePagination,
  paginate
}
