// Perhitungan nota kasbon di browser (hanya untuk tampilan; total resmi dihitung backend).
// Fungsi murni tanpa React supaya mudah diuji.

let seq = 0
export const newLine = (product_id = '', quantity = '1') => ({ key: `l${++seq}`, product_id, quantity })

// lines: [{ key, product_id, quantity }], products: daftar barang dari API
// -> [{ ...line, product, qty, price, subtotal, overStock, problem }]
export function describeLines(lines, products) {
  // Jumlah total per barang (baris dengan barang sama dijumlahkan, sama seperti backend)
  const need = new Map()
  for (const l of lines) {
    if (!l.product_id) continue
    need.set(String(l.product_id), (need.get(String(l.product_id)) || 0) + (Number(l.quantity) || 0))
  }
  return lines.map((l) => {
    const product = products.find((p) => String(p.id) === String(l.product_id)) || null
    const qty = Number(l.quantity) || 0
    const price = product?.price ?? 0
    const overStock = Boolean(product) && need.get(String(product.id)) > product.stock
    let problem = null
    if (overStock) {
      problem = product.stock === 0
        ? `Stok ${product.name} habis. Hapus baris ini, atau catat stok datang dulu.`
        : `Stok ${product.name} tinggal ${product.stock} ${product.unit}. Kurangi jumlahnya atau catat stok datang dulu.`
    }
    return { ...l, product, qty, price, subtotal: price * qty, overStock, problem }
  })
}

// Total nota dari baris yang sudah dipilih barangnya
export function notaTotal(described) {
  const chosen = described.filter((l) => l.product)
  return { amount: chosen.reduce((s, l) => s + l.subtotal, 0), count: chosen.length }
}

// Body untuk POST /api/debts
export const toItemsPayload = (lines) =>
  lines.map((l) => ({ product_id: Number(l.product_id), quantity: Number(l.quantity) }))

// error.items dari backend ([{ index, product_id, message }]) -> { [line.key]: message }
export function mapItemErrors(lines, items = []) {
  const out = {}
  for (const e of items) {
    const line = lines[e.index] ?? lines.find((l) => String(l.product_id) === String(e.product_id))
    if (line) out[line.key] = e.message
  }
  return out
}
