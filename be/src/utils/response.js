// Format response seragam:
//   sukses: { success: true, data, meta }
//   gagal : { success: false, error: { message, field, code?, items? } }
//   code hanya ada untuk error yang perlu ditangani khusus di frontend (mis. NEGATIVE_STOCK).
//   items hanya ada untuk kesalahan per baris (mis. tiap barang di kasbon).

function ok(res, data, meta = null, status = 200) {
  return res.status(status).json({ success: true, data, meta })
}

function created(res, data, meta = null) {
  return ok(res, data, meta, 201)
}

function fail(res, status, message, field = null, code = null, items = null) {
  const error = { message, field }
  if (code) error.code = code
  if (items) error.items = items
  return res.status(status).json({ success: false, error })
}

module.exports = { ok, created, fail }
