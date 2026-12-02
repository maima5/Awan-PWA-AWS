import { ICON_MD, ICON_SM } from './icons.js'

/**
 * Satu-satunya komponen tombol. TIDAK ada tombol hijau: hijau hanya untuk status/pesan berhasil.
 * variant: 'primary' (oranye) | 'secondary' | 'danger'
 *          | 'edit' | 'delete' (tombol aksi tabel 32px) | 'link' (tautan teks kecil)
 * size   : 'md' (44px, default) | 'sm' (32px, untuk tombol di dalam tabel, mis. "Tandai Lunas")
 * icon   : komponen ikon lucide. as: elemen lain, mis. Link dari react-router.
 */
const SMALL = new Set(['edit', 'delete', 'link'])

export default function Button({ variant = 'secondary', size = 'md', icon: Icon, block = false, as: Comp = 'button', className = '', children, ...rest }) {
  const small = size === 'sm' || SMALL.has(variant)
  const cls = ['btn', `btn--${variant}`, size === 'sm' && 'btn--sm', block && 'btn--block', className].filter(Boolean).join(' ')
  const props = Comp === 'button' ? { type: 'button', ...rest } : rest
  return (
    <Comp className={cls} {...props}>
      {Icon && <Icon size={small ? ICON_SM : ICON_MD} aria-hidden="true" />}
      {children}
    </Comp>
  )
}
