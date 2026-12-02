// Error dengan kode HTTP. Dilempar dari controller/validator,
// lalu diubah menjadi response gagal oleh middleware errorHandler.
// code (opsional) = kode mesin untuk frontend, mis. 'NEGATIVE_STOCK'.
// items (opsional) = daftar kesalahan per baris, mis. per barang kasbon:
//   [{ index, product_id, message }]
class HttpError extends Error {
  constructor(status, message, field = null, code = null, items = null) {
    super(message)
    this.status = status
    this.field = field
    this.code = code
    this.items = items
  }
}

module.exports = {
  HttpError,
  badRequest: (message, field = null) => new HttpError(400, message, field),
  notFound: (message, field = null) => new HttpError(404, message, field),
  conflict: (message, field = null, code = null) => new HttpError(409, message, field, code)
}
