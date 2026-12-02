// Format response seragam:
//   sukses: { success: true, data, meta }
//   gagal : { success: false, error: { message, field } }

function ok(res, data, meta = null, status = 200) {
  return res.status(status).json({ success: true, data, meta })
}

function created(res, data, meta = null) {
  return ok(res, data, meta, 201)
}

function fail(res, status, message, field = null) {
  return res.status(status).json({ success: false, error: { message, field } })
}

module.exports = { ok, created, fail }
