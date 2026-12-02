// Ikon SVG sederhana (tanpa library tambahan).
const base = {
  width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none',
  stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round'
}
const make = (children) =>
  function Icon({ size = 18, ...props }) {
    return <svg {...base} width={size} height={size} {...props}>{children}</svg>
  }

export const IconStore = make(<><path d="M3 9l1.5-5h15L21 9" /><path d="M4 9v11h16V9" /><path d="M3 9a3 3 0 006 0 3 3 0 006 0 3 3 0 006 0" /><path d="M10 20v-5h4v5" /></>)
export const IconGrid = make(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>)
export const IconBox = make(<><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" /><path d="M3 8l9 5 9-5M12 13v8" /></>)
export const IconTruck = make(<><path d="M2 6h11v10H2z" /><path d="M13 9h4l4 4v3h-8" /><circle cx="6.5" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></>)
export const IconUsers = make(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0113 0" /><path d="M16 4.5a3.5 3.5 0 010 7M18 14.5a6.5 6.5 0 013.5 5.5" /></>)
export const IconDownload = make(<><path d="M12 4v12M7 11l5 5 5-5M5 20h14" /></>)
export const IconUpload = make(<><path d="M12 20V8M7 13l5-5 5 5M5 4h14" /></>)
export const IconWallet = make(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18" /></>)
export const IconHistory = make(<><path d="M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>)
export const IconBell = make(<><path d="M6 8a6 6 0 0112 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10 20a2 2 0 004 0" /></>)
export const IconPlus = make(<><path d="M12 5v14M5 12h14" /></>)
export const IconEdit = make(<><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M13.5 6.5l4 4" /></>)
export const IconTrash = make(<><path d="M4 7h16M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13M9 7V4h6v3" /></>)
export const IconClose = make(<><path d="M6 6l12 12M18 6L6 18" /></>)
export const IconMenu = make(<><path d="M4 6h16M4 12h16M4 18h16" /></>)
export const IconInfo = make(<><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>)
