import type { ShipmentPriority, ShipmentStatus } from '../../types'
import { statusLabel } from '../../utils/formatters'

export function Status({ value }: { value: ShipmentStatus }) {
  return <span className={`status status-${value.toLowerCase()}`}>{statusLabel[value]}</span>
}

export function Priority({ value }: { value: ShipmentPriority }) {
  return <span className={`priority priority-${value.toLowerCase()}`}>{value.toLowerCase()}</span>
}
