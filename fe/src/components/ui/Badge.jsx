import { ICON_SM } from './icons.js'

/**
 * Badge satu baris (tidak pernah pecah).
 * tone : 'warn' (Belum Lunas, Stok menipis) | 'danger' (Lewat Tempo) | 'success' (Lunas) | 'neutral' (Kategori)
 * width: lebar tetap supaya semua badge dalam SATU KOLOM sama lebar, apa pun isinya.
 *        'sm' = 120px (status, jumlah, stok menipis) | 'md' = 140px (nominal Rupiah)
 *        Tanpa width = mengikuti isi (hanya untuk badge di luar tabel, mis. jumlah di tab).
 * money: badge berisi nominal -> ikon di kiri, angka rata kanan (ribuan sejajar antar baris)
 * as   : 'button' untuk badge yang bisa diklik (mis. nominal kasbon -> buka rincian)
 */
export default function Badge({ tone = 'neutral', icon: Icon, width, money = false, as: Comp = 'span', className = '', children, ...rest }) {
  const cls = ['badge', `badge--${tone}`, width && `badge--w-${width}`, money && 'badge--money', className]
    .filter(Boolean)
    .join(' ')
  const props = Comp === 'button' ? { type: 'button', ...rest } : rest
  return (
    <Comp className={cls} {...props}>
      {Icon && <Icon size={ICON_SM} aria-hidden="true" />}
      {money ? <span className="badge-amount">{children}</span> : children}
    </Comp>
  )
}
