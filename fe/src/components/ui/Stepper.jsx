import { Minus, Plus } from 'lucide-react'
import { ICON_SM } from './icons.js'

// Input jumlah [-] angka [+] dalam satu kotak. value & onChange berupa string angka.
// Tidak memotong ke stok maksimal: halaman yang menampilkan pesan jika jumlah melebihi stok.
export default function Stepper({ id, value, onChange, min = 1, label = 'Jumlah', invalid = false, disabled = false }) {
  const n = Number(value) || 0
  const set = (next) => onChange(String(Math.max(min, next)))

  return (
    <div className={`stepper${invalid ? ' invalid' : ''}`}>
      <button type="button" onClick={() => set(n - 1)} disabled={disabled || n <= min} aria-label={`Kurangi ${label.toLowerCase()}`}>
        <Minus size={ICON_SM} />
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
        onBlur={() => { if (value === '' || n < min) set(min) }}
        aria-label={label}
        aria-invalid={invalid || undefined}
        disabled={disabled}
      />
      <button type="button" onClick={() => set(n + 1)} disabled={disabled} aria-label={`Tambah ${label.toLowerCase()}`}>
        <Plus size={ICON_SM} />
      </button>
    </div>
  )
}
