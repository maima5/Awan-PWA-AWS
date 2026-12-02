import { ICON_MD } from './icons.js'

// Tab segmented sederhana. tabs: [{ value, label, icon, extra }]
export default function Tabs({ tabs, value, onChange, label }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((t) => {
        const Icon = t.icon
        const on = t.value === value
        return (
          <button key={t.value} type="button" role="tab" aria-selected={on} className={`tab${on ? ' on' : ''}`} onClick={() => onChange(t.value)}>
            {Icon && <Icon size={ICON_MD} aria-hidden="true" />}
            {t.label}
            {t.extra}
          </button>
        )
      })}
    </div>
  )
}
