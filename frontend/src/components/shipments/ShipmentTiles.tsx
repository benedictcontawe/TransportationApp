import { IconArrowLeft, IconFlag } from '@tabler/icons-react'
import { Priority, Status } from '../ui/Badge'
import { ActionMenu } from './ActionMenu'
import type { ShipmentListProps } from './ShipmentGrid'

export function ShipmentTiles(props: ShipmentListProps) {
  return (
    <div className="tile-grid">
      {props.shipments.map((shipment) => (
        <article
          className="shipment-tile"
          key={shipment.id}
          tabIndex={0}
          onClick={() => props.onOpen(shipment.id)}
          onKeyDown={(event) => event.key === 'Enter' && props.onOpen(shipment.id)}
        >
          <header>
            <div>
              <span className="shipment-id">{shipment.shipmentId}</span>
              {shipment.flagged ? <IconFlag className="flag-icon" size={14} fill="currentColor" /> : null}
            </div>
            <ActionMenu
              shipment={shipment}
              isAdmin={props.isAdmin}
              open={props.actionMenu === shipment.id}
              setOpen={(open) => props.setActionMenu(open ? shipment.id : null)}
              onEdit={() => props.onEdit(shipment)}
              onFlag={() => props.onFlag(shipment)}
              onDelete={() => props.onDelete(shipment)}
            />
          </header>
          <h3>{shipment.cargo}</h3>
          <div className="tile-route">
            <span>{shipment.pickupLocation}</span>
            <IconArrowLeft className="route-arrow" size={16} />
            <span>{shipment.deliveryLocation}</span>
          </div>
          <div className="tile-status">
            <Status value={shipment.status} />
            <Priority value={shipment.priority} />
          </div>
          <footer>
            <span>{shipment.carrierName}</span>
            <b>{shipment.eta}</b>
          </footer>
        </article>
      ))}
    </div>
  )
}
