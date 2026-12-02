// Hitung perubahan stok untuk pratinjau. Dipakai di form tambah, modal edit, dan modal hapus.
// Semua fungsi murni (tanpa React) supaya mudah diuji.

// Tambah: { name, unit, before, after, delta }
export function addPreview(product, qty) {
  const before = product?.stock ?? 0
  const delta = Math.max(0, Number(qty) || 0)
  return { name: product?.name ?? '', unit: product?.unit ?? '', before, after: before + delta, delta }
}

// Edit catatan: jumlah lama dibatalkan, jumlah baru diterapkan.
// Hasil: daftar perubahan per barang [{ name, unit, before, after, delta, reason }]
export function editPreview({ oldProduct, newProduct, oldQty, newQty }) {
  const q0 = Number(oldQty) || 0
  const q1 = Number(newQty) || 0
  if (!oldProduct || !newProduct) return []
  if (oldProduct.id === newProduct.id) {
    const after = oldProduct.stock - q0 + q1
    return [{
      name: oldProduct.name, unit: oldProduct.unit, before: oldProduct.stock, after, delta: after - oldProduct.stock,
      reason: q0 === q1 ? null : `karena jumlah diubah dari ${q0} menjadi ${q1}`
    }]
  }
  return [
    { name: oldProduct.name, unit: oldProduct.unit, before: oldProduct.stock, after: oldProduct.stock - q0, delta: -q0, reason: 'karena catatan dipindah ke barang lain' },
    { name: newProduct.name, unit: newProduct.unit, before: newProduct.stock, after: newProduct.stock + q1, delta: q1, reason: null }
  ]
}

// Kalimat untuk satu perubahan, mis.
// "Stok Beras akan berubah: 34 → 30 (berkurang 4), karena jumlah diubah dari 10 menjadi 6."
export function changeSentence(c) {
  if (c.delta === 0) return `Stok ${c.name} tidak berubah (${c.before} ${c.unit}).`
  const arah = c.delta > 0 ? `bertambah ${c.delta}` : `berkurang ${-c.delta}`
  return `Stok ${c.name} akan berubah: ${c.before} → ${c.after} (${arah})${c.reason ? `, ${c.reason}` : ''}.`
}
