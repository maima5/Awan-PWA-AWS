import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ICON_SM } from './icons.js'

// Nomor baris 01, 02, 03
export const rowNo = (n) => String(n).padStart(2, '0')

/**
 * Tabel standar. columns: ['No', 'Nama', ...] atau [{ label, className }].
 * Header otomatis UPPERCASE lewat CSS.
 */
export function Table({ columns, children, foot, className = '' }) {
  return (
    <div className="table-wrap">
      <table className={`table ${className}`.trim()}>
        <thead>
          <tr>
            {columns.map((c) => {
              const col = typeof c === 'string' ? { label: c } : c
              return <th key={col.label} className={col.className}>{col.label}</th>
            })}
          </tr>
        </thead>
        <tbody>{children}</tbody>
        {foot && <tfoot>{foot}</tfoot>}
      </table>
    </div>
  )
}

// Baris status: memuat / kosong
export function TableState({ colSpan, children }) {
  return <tr><td colSpan={colSpan} className="table-empty">{children}</td></tr>
}

// Pager: ‹ 1 2 3 › (atau ringkas "2 / 5")
export function Pager({ page, totalPages, onChange, compact = false }) {
  return (
    <nav className="pager" aria-label="Halaman">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Halaman sebelumnya">
        <ChevronLeft size={ICON_SM} />
      </button>
      {compact ? (
        <span className="pager-num">{page} / {totalPages}</span>
      ) : (
        Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
          <button key={n} className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} onClick={() => onChange(n)}>
            {n}
          </button>
        ))
      )}
      <button disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Halaman berikutnya">
        <ChevronRight size={ICON_SM} />
      </button>
    </nav>
  )
}
