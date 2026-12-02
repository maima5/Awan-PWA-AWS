// Fitur 3: Pemasok + Fitur 9: Riwayat barang per pemasok
const { db } = require('../data/store')
const { ok, created } = require('../utils/response')
const { conflict } = require('../utils/httpError')
const {
  isBlank,
  nextId,
  findById,
  requireRef,
  requireText,
  requirePhone,
  getBody,
  parsePagination,
  paginate
} = require('../utils/validate')
const { newestFirst, sum, stockEntryView } = require('../services/views')

function validate(body) {
  return {
    name: requireText(body.name, 'name', 'Nama pemasok'),
    phone: requirePhone(body.phone),
    address: requireText(body.address, 'address', 'Alamat')
  }
}

exports.list = (req, res) => {
  const { page, perPage } = parsePagination(req.query)
  const { items, meta } = paginate(db.suppliers, page, perPage)
  ok(res, items, meta)
}

exports.detail = (req, res) => {
  ok(res, findById(db.suppliers, req.params.id, 'Pemasok'))
}

exports.create = (req, res) => {
  const data = validate(getBody(req))
  const supplier = { id: nextId(db.suppliers), ...data }
  db.suppliers.push(supplier)
  created(res, supplier)
}

exports.update = (req, res) => {
  const supplier = findById(db.suppliers, req.params.id, 'Pemasok')
  const data = validate(getBody(req))
  Object.assign(supplier, data)
  ok(res, supplier)
}

exports.remove = (req, res) => {
  const supplier = findById(db.suppliers, req.params.id, 'Pemasok')
  const used = db.stock_entries.filter((e) => e.supplier_id === supplier.id).length
  if (used > 0) {
    throw conflict(`Pemasok tidak bisa dihapus karena punya ${used} riwayat barang masuk`)
  }
  db.suppliers.splice(db.suppliers.indexOf(supplier), 1)
  ok(res, supplier)
}

// F9. Riwayat barang masuk, difilter per pemasok (opsional).
function history(supplier, query) {
  const { page, perPage } = parsePagination(query)
  const rows = newestFirst(
    db.stock_entries.filter((e) => !supplier || e.supplier_id === supplier.id)
  ).map(stockEntryView)

  const { items, meta } = paginate(rows, page, perPage)
  return {
    items,
    meta: {
      ...meta,
      supplier: supplier ? { id: supplier.id, name: supplier.name } : null,
      // Ringkasan dihitung dari SEMUA rows, bukan hanya halaman ini
      total_transactions: rows.length,
      total_quantity: sum(rows, (r) => r.quantity),
      total_spent: sum(rows, (r) => r.subtotal)
    }
  }
}

// GET /api/suppliers/:id/history
exports.historyById = (req, res) => {
  const supplier = findById(db.suppliers, req.params.id, 'Pemasok')
  const { items, meta } = history(supplier, req.query)
  ok(res, items, meta)
}

// GET /api/supplier-history?supplier_id=  (kosong = semua pemasok)
exports.historyAll = (req, res) => {
  const supplier = isBlank(req.query.supplier_id)
    ? null
    : requireRef(db.suppliers, req.query.supplier_id, 'supplier_id', 'Pemasok')
  const { items, meta } = history(supplier, req.query)
  ok(res, items, meta)
}
