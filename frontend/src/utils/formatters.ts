import type { ShipmentStatus } from '../types'

export const statusLabel: Record<ShipmentStatus, string> = {
  READY: 'Ready',
  IN_TRANSIT: 'In transit',
  AT_HUB: 'At hub',
  DELAYED: 'Delayed',
  DELIVERED: 'Delivered',
}

export const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

export const dateTime = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
