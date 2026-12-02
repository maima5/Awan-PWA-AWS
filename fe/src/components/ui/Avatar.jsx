// 'Bu Sari' -> 'BS'
const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('')

export default function Avatar({ name }) {
  return <i className="avatar" aria-hidden="true">{initials(name ?? '')}</i>
}
