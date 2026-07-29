import { IconRoute } from '@tabler/icons-react'
import type { Shipment } from '../types'
import { PageHeading } from '../components/PageHeading'
import { Status } from '../components/ui/Badge'

export function RoutesPage({ shipments, onOpen }: { shipments: Shipment[]; onOpen: (id: string) => void }) {
  const moving = shipments.filter((shipment) => !['DELIVERED'].includes(shipment.status))
  return (
    <>
      <PageHeading
        kicker="Movement planning"
        title="Active routes"
        copy="Review every origin, handoff position, and destination in the current operating network."
      />
      <section className="workspace-card page-card">
        <header>
          <div>
            <h2>Route board</h2>
            <p>{moving.length} routes in execution</p>
          </div>
          <IconRoute size={21} />
        </header>
        <div className="route-board">
          {moving.map((shipment) => (
            <button type="button" className="route-record" key={shipment.id} onClick={() => onOpen(shipment.id)}>
              <span className="route-code">{shipment.shipmentId}</span>
              <span>
                <small>Origin</small>
                <b>{shipment.pickupLocation}</b>
              </span>
              <span className="route-track">
                <i style={{ width: `${shipment.progress}%` }} />
              </span>
              <span>
                <small>Current</small>
                <b>{shipment.currentLocation}</b>
              </span>
              <span>
                <small>Destination</small>
                <b>{shipment.deliveryLocation}</b>
              </span>
              <Status value={shipment.status} />
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
