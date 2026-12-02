import { ICON_MD } from './icons.js'

// Kartu putih (border, radius 12px). title/actions -> kepala kartu. footer -> kaki kartu.
export default function Card({ title, icon: Icon, actions, footer, children, clip = false, className = '', as: Comp = 'section', ...rest }) {
  return (
    <Comp className={['card', clip && 'card--clip', className].filter(Boolean).join(' ')} {...rest}>
      {(title || actions) && (
        <div className="card-head">
          {title && <h3 className="card-title">{Icon && <Icon size={ICON_MD} aria-hidden="true" />}{title}</h3>}
          {actions}
        </div>
      )}
      {children}
      {footer && <div className="card-foot">{footer}</div>}
    </Comp>
  )
}
