import { ChevronDown } from 'lucide-react'
import { ICON_SM, ICON_MD } from './icons.js'

// Label + isian + pesan error / petunjuk
export function Field({ label, htmlFor, error, hint, className = '', children }) {
  return (
    <div className={`field ${className}`.trim()}>
      {label && (htmlFor ? <label className="field-label" htmlFor={htmlFor}>{label}</label> : <span className="field-label">{label}</span>)}
      {children}
      {hint && !error && <small className="field-hint">{hint}</small>}
      {error && <small className="field-error" role="alert">{error}</small>}
    </div>
  )
}

export function Input({ invalid = false, className = '', ...rest }) {
  return <input className={`input ${className}`.trim()} aria-invalid={invalid || undefined} {...rest} />
}

export function Textarea({ invalid = false, className = '', ...rest }) {
  return <textarea className={`textarea ${className}`.trim()} aria-invalid={invalid || undefined} {...rest} />
}

// Input dengan ikon di kiri, mis. pencarian
export function IconInput({ icon: Icon, className = '', ...rest }) {
  return (
    <label className={`input-icon ${className}`.trim()}>
      <Icon size={ICON_MD} aria-hidden="true" />
      <input {...rest} />
    </label>
  )
}

export function Select({ invalid = false, className = '', children, ...rest }) {
  return (
    <span className={`select ${className}`.trim()}>
      <select aria-invalid={invalid || undefined} {...rest}>{children}</select>
      <ChevronDown size={ICON_SM} aria-hidden="true" />
    </span>
  )
}
