import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import { ICON_MD } from './icons.js'

/**
 * Kotak pencarian: ketik nama -> muncul pilihan.
 * options : [{ value, label, hint? }]   (hint tampil di kanan, mis. "Stok: 8")
 * action  : { label, onSelect } opsional, tampil paling bawah (mis. "+ Barang belum ada? ...")
 */
export default function SearchSelect({
  id, value, options, onChange, placeholder = 'Ketik untuk mencari...', action, invalid = false,
  ariaLabel, emptyText = 'Tidak ada yang cocok.', disabled = false
}) {
  const listId = useId()
  const wrap = useRef(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const selected = options.find((o) => String(o.value) === String(value)) || null
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options
  }, [options, query])
  const total = shown.length + (action ? 1 : 0)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => wrap.current && !wrap.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  useEffect(() => setActive(0), [query, open])

  const pick = (i) => {
    if (i < shown.length) onChange(shown[i].value)
    else if (action) action.onSelect(query.trim())
    setOpen(false)
    setQuery('')
  }

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, total - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && open) { e.preventDefault(); if (total > 0) pick(active) }
    else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="combo" ref={wrap}>
      <div className={`combo-box${invalid ? ' invalid' : ''}`}>
        <Search size={ICON_MD} aria-hidden="true" />
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={ariaLabel}
          aria-invalid={invalid || undefined}
          autoComplete="off"
          disabled={disabled}
          placeholder={open && selected ? selected.label : placeholder}
          value={open ? query : selected?.label ?? ''}
          onFocus={() => { setOpen(true); setQuery('') }}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
          onKeyDown={onKey}
        />
      </div>

      {open && (
        <ul className="combo-list" id={listId} role="listbox">
          {shown.length === 0 && <li className="empty">{emptyText}</li>}
          {shown.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={String(o.value) === String(value)}
              className={i === active ? 'active' : ''}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => { e.preventDefault(); pick(i) }}
            >
              <span>{o.label}</span>
              {o.hint && <small>{o.hint}</small>}
            </li>
          ))}
          {action && (
            <li
              role="option"
              aria-selected={false}
              className={`action${active === shown.length ? ' active' : ''}`}
              onMouseEnter={() => setActive(shown.length)}
              onMouseDown={(e) => { e.preventDefault(); pick(shown.length) }}
            >
              {action.label}
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
