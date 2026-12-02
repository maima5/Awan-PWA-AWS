// Input uang yang otomatis berformat ribuan saat diketik: 20000 -> 20.000.
// value & onChange memakai string angka polos ('20000'), jadi aman dikirim ke backend.
const fmt = new Intl.NumberFormat('id-ID')

const toDigits = (text) => String(text ?? '').replace(/\D/g, '').replace(/^0+(?=\d)/, '')
const formatRibuan = (digits) => (digits === '' ? '' : fmt.format(Number(digits)))

export default function MoneyInput({ id, value, onChange, invalid = false, placeholder = '0', disabled, ...rest }) {
  return (
    <div className={`money${invalid ? ' invalid' : ''}`}>
      <span aria-hidden="true">Rp</span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        value={formatRibuan(toDigits(value))}
        onChange={(e) => onChange(toDigits(e.target.value).slice(0, 12))}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        {...rest}
      />
    </div>
  )
}
