// Format response seragam:
//   sukses: { success: true, data, meta }
//   gagal : { success: false, error: { message, field, code? } }
//   code hanya ada untuk error yang perlu ditangani khusus di frontend (mis. NEGATIVE_STOCK).

function ok(res, data, meta = null, status = 200) {
  return res.status(status).json({ success: true, data, meta })
}

function created(res, data, meta = null) {
  return ok(res, data, meta, 201)
}

function fail(res, status, message, field = null, code = null) {
  const error = { message, field }
  if (code) error.code = code
  return res.status(status).json({ success: false, error })
}

module.exports = { ok, created, fail }
