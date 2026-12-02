import { Info, CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react'
import { ICON_MD } from './icons.js'

const ICONS = { neutral: Info, success: CheckCircle2, warn: AlertTriangle, danger: AlertCircle }

// Kotak keterangan. tone: 'neutral' | 'success' | 'warn' | 'danger'
export default function Note({ tone = 'neutral', icon, className = '', children, ...rest }) {
  const Icon = icon ?? ICONS[tone]
  return (
    <div className={`note note--${tone} ${className}`.trim()} {...rest}>
      <Icon size={ICON_MD} aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}
