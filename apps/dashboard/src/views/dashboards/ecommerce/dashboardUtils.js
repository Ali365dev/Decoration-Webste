// Helpers shared by the store dashboard widgets. All figures come from GET /api/admin/dashboard.

import { formatPKR } from 'src/@core/utils/format'

/** "+12%" against the previous period, "New" when there was nothing before, "0%" when both are empty. */
export const change = (current, previous) => {
  if (!previous) return { text: current ? 'New' : '0%', trend: 'positive' }
  const pct = Math.round(((current - previous) / previous) * 100)

  return { text: `${pct > 0 ? '+' : ''}${pct}%`, trend: pct >= 0 ? 'positive' : 'negative' }
}

/** Rs. 210.8k for big numbers, the full amount below ten thousand. */
export const shortPKR = value => {
  const n = Number(value) || 0
  if (Math.abs(n) >= 1e6) return `Rs. ${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`
  if (Math.abs(n) >= 1e4) return `Rs. ${(n / 1e3).toFixed(1).replace(/\.0$/, '')}k`

  return formatPKR(Math.round(n))
}

export const STATUS = {
  pending: { label: 'Pending', color: 'warning' },
  paid: { label: 'Paid', color: 'info' },
  fulfilled: { label: 'Fulfilled', color: 'success' },
  cancelled: { label: 'Cancelled', color: 'secondary' },
  refunded: { label: 'Refunded', color: 'error' }
}

export const METHODS = {
  cod: { label: 'Cash on delivery', icon: 'mdi:cash' },
  bank: { label: 'Bank transfer', icon: 'mdi:bank-outline' },
  jazzcash: { label: 'JazzCash', icon: 'mdi:cellphone' },
  easypaisa: { label: 'Easypaisa', icon: 'mdi:cellphone' }
}

export const methodLabel = method => METHODS[method]?.label ?? (method ? method.charAt(0).toUpperCase() + method.slice(1) : '—')

export const timeAgo = iso => {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days} d ago`

  return new Date(iso).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' })
}
