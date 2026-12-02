// Mengubah semua error menjadi format: { success: false, error: { message, field } }
const { HttpError } = require('../utils/httpError')
const { fail } = require('../utils/response')

// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return fail(res, err.status, err.message, err.field, err.code, err.items)
  }
  // Error dari express.json()
  if (err.type === 'entity.parse.failed') {
    return fail(res, 400, 'Format JSON tidak valid')
  }
  if (err.type === 'entity.too.large') {
    return fail(res, 413, 'Ukuran data terlalu besar')
  }
  console.error(err)
  return fail(res, 500, 'Terjadi kesalahan pada server')
}
