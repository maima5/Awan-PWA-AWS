import { PackageCheck } from 'lucide-react'
import { Note } from '../../components/ui/index.js'
import { changeSentence } from './stockMath.js'

// Kotak pratinjau di form tambah barang masuk
export function AddPreviewBox({ preview, isNew }) {
  const { name, unit, before, after, delta } = preview
  return (
    <Note tone="success" icon={PackageCheck} className="preview" aria-live="polite">
      <p>
        {isNew ? <>Barang baru <strong>{name || '(belum diberi nama)'}</strong>, stok sekarang: </> : <>Stok <strong>{name}</strong> sekarang: </>}
        <strong>{before} {unit}</strong>
      </p>
      <p className="preview-after">
        Setelah disimpan menjadi: <strong>{after} {unit}</strong> <span className="preview-delta">(+{delta})</span>
      </p>
    </Note>
  )
}

// Daftar perubahan stok di modal edit. Merah jika ada stok yang akan minus.
export function ChangeList({ changes }) {
  if (!changes.length) return null
  const minus = changes.some((c) => c.after < 0)
  return (
    <Note tone={minus ? 'danger' : 'neutral'} aria-live="polite">
      {changes.map((c) => <p key={c.name}>{changeSentence(c)}</p>)}
      {minus && (
        <p>
          <strong>Stok akan menjadi minus</strong> karena sebagian barang sudah terjual / keluar.
          Kurangi perubahannya, atau lanjutkan dan stok akan dijadikan 0.
        </p>
      )}
    </Note>
  )
}
