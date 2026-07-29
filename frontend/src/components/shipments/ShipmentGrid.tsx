import { IconFlag } from '@tabler/icons-react'
import type { Shipment } from '../../types'
import { currency, dateTime } from '../../utils/formatters'
import { Priority, Status } from '../ui/Badge'
import { Progress } from '../ui/Progress'
import { ActionMenu } from './ActionMenu'

export type ShipmentListProps = {
  shipments: Shipment[]
  isAdmin: boolean
  actionMenu: string | null
  setActionMenu: (id: string | null) => void
  onOpen: (id: string) => void
  onEdit: (shipment: Shipment) => void
  onFlag: (shipment: Shipment) => void
  onDelete: (shipment: Shipment) => void
}

export function ShipmentGrid(props: ShipmentListProps) {
  return (
    <div className="table-scroll">
      <div className="shipment-table" role="table" aria-label="Shipment grid with ten columns">
        <div className="table-row table-head" role="row">
          {['Shipment', 'Shipper', 'Carrier', 'Route', 'Tracking', 'Status', 'Rate', 'Priority', 'Progress', 'Actions'].map((label) => (
            <span role="columnheader" key={label}>
              {label}
            </span>
          ))}
        </div>
        {props.shipments.map((shipment) => (
          <div
            className="table-row"
            role="row"
            tabIndex={0}
            key={shipment.id}
            onClick={() => props.onOpen(shipment.id)}
            onKeyDown={(event) => event.key === 'Enter' && props.onOpen(shipment.id)}
          >
            <span role="cell">
              <b>{shipment.shipmentId}</b>
              {shipment.flagged ? <IconFlag className="flag-icon" size={14} fill="currentColor" /> : null}
              <small>{shipment.cargo}</small>
            </span>
            <span role="cell">{shipment.shipperName}</span>
            <span role="cell">{shipment.carrierName}</span>
            <span role="cell">
              <b>{shipment.pickupLocation}</b>
              <small>to {shipment.deliveryLocation}</small>
            </span>
            <span role="cell">{dateTime.format(new Date(shipment.trackingDate))}</span>
            <span role="cell">
              <Status value={shipment.status} />
            </span>
            <span role="cell">{currency.format(shipment.rate)}</span>
            <span role="cell">
              <Priority value={shipment.priority} />
            </span>
            <span role="cell">
              <Progress value={shipment.progress} />
            </span>
            <span role="cell">
              <ActionMenu
                shipment={shipment}
                isAdmin={props.isAdmin}
                open={props.actionMenu === shipment.id}
                setOpen={(open) => props.setActionMenu(open ? shipment.id : null)}
                onEdit={() => props.onEdit(shipment)}
                onFlag={() => props.onFlag(shipment)}
                onDelete={() => props.onDelete(shipment)}
              />
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
