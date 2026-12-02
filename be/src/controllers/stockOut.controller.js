// Fitur 6: Catat barang keluar
const { db } = require('../data/store')
const { OUT_REASONS } = require('../config')
const { ok, created } = require('../utils/response')
const { badRequest, conflict } = require('../utils/httpError')
const { isBlank, nextId, requireRef, requireInt, requireDate, getBody, parsePagination, paginate } = require('../utils/validate')
const { newestFirst, isLowStock, stockOutView } = require('../services/views')

function requireReason(value) {
  if (isBlank(value)) throw badRequest('Alasan barang keluar wajib dipilih', 'reason')
  if (value === 'debt') {
    throw badRequest('Barang keluar karena kasbon dicatat otomatis lewat menu Kasbon', 'reason')
  }
  if (!OUT_REASONS.includes(value)) {
    throw badRequest(`Alasan barang keluar harus salah satu dari: ${OUT_REASONS.join(', ')}`, 'reason')
  }
  return value
}

exports.list = (req, res) => {
  const { page, perPage } = parsePagination(req.query)
  const rows = newestFirst(db.stock_outs).map(stockOutView)
  const { items, meta } = paginate(rows, page, perPage)
  ok(res, items, meta)
}

exports.create = (req, res) => {
  const body = getBody(req)

  // 1-3. Validasi input
  const product = requireRef(db.products, body.product_id, 'product_id', 'Barang')
  const quantity = requireInt(body.quantity, 1, 'quantity', 'Jumlah')
  const date = requireDate(body.date)
  const reason = requireReason(body.reason)

  // 4. Aturan bisnis: stok harus cukup
  if (quantity > product.stock) {
    throw conflict(`Stok tidak cukup. Sisa stok ${product.name}: ${product.stock} ${product.unit}`, 'quantity')
  }

  // 5-6. Ubah data sekaligus
  const record = {
    id: nextId(db.stock_outs),
    product_id: product.id,
    quantity,
    reason,
    date,
    debt_id: null
  }
  db.stock_outs.push(record)
  product.stock -= quantity

  // 7. Response: record + stok terbaru + is_low_stock
  created(res, {
    ...stockOutView(record),
    current_stock: product.stock,
    is_low_stock: isLowStock(product)
  })
}
