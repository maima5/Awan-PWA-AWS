// Fitur 1: Kategori
const { db } = require('../data/store')
const { ok, created } = require('../utils/response')
const { conflict } = require('../utils/httpError')
const { nextId, findById, requireText, getBody, parsePagination, paginate } = require('../utils/validate')
const { categoryView } = require('../services/views')

// Validasi body. selfId diisi saat update agar kategori itu sendiri diabaikan saat cek duplikat.
function validate(body, selfId = null) {
  const name = requireText(body.name, 'name', 'Nama kategori')
  const duplicate = db.categories.some(
    (c) => c.id !== selfId && c.name.toLowerCase() === name.toLowerCase()
  )
  if (duplicate) throw conflict(`Kategori "${name}" sudah ada`, 'name')
  return { name }
}

exports.list = (req, res) => {
  const { page, perPage } = parsePagination(req.query)
  const rows = db.categories.map(categoryView)
  const { items, meta } = paginate(rows, page, perPage)
  ok(res, items, meta)
}

exports.detail = (req, res) => {
  ok(res, categoryView(findById(db.categories, req.params.id, 'Kategori')))
}

exports.create = (req, res) => {
  const data = validate(getBody(req))
  const category = { id: nextId(db.categories), ...data }
  db.categories.push(category)
  created(res, categoryView(category))
}

exports.update = (req, res) => {
  const category = findById(db.categories, req.params.id, 'Kategori')
  const data = validate(getBody(req), category.id)
  Object.assign(category, data)
  ok(res, categoryView(category))
}

exports.remove = (req, res) => {
  const category = findById(db.categories, req.params.id, 'Kategori')
  const used = db.products.filter((p) => p.category_id === category.id).length
  if (used > 0) {
    throw conflict(`Kategori tidak bisa dihapus karena masih dipakai oleh ${used} barang`)
  }
  db.categories.splice(db.categories.indexOf(category), 1)
  ok(res, category)
}
