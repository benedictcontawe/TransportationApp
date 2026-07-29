import { IconArrowLeft, IconFlag } from '@tabler/icons-react'
import type { Shipment } from '../../types'
import { currency, dateTime } from '../../utils/formatters'
import { Priority, Status } from '../ui/Badge'

export function ShipmentDetails({ shipment, onBack }: { shipment: Shipment; onBack: () => void }) {
  const details = [
    ['Shipper', shipment.shipperName],
    ['Carrier', shipment.carrierName],
    ['Cargo', shipment.cargo],
    ['Driver', shipment.driver],
    ['Pickup', shipment.pickupLocation],
    ['Delivery', shipment.deliveryLocation],
    ['Current location', shipment.currentLocation],
    ['Tracking date', dateTime.format(new Date(shipment.trackingDate))],
    ['ETA', shipment.eta],
    ['Rate', currency.format(shipment.rate)],
    ['Created', dateTime.format(new Date(shipment.createdAt))],
    ['Last updated', dateTime.format(new Date(shipment.updatedAt))],
  ]
  return (
    <div className="detail-overlay">
      <section className="detail-panel" aria-label={`Details for ${shipment.shipmentId}`}>
        <header>
          <button className="back-button" type="button" onClick={onBack}>
            <IconArrowLeft size={18} /> Back to shipments
          </button>
          <div className="detail-title">
            <div>
              <p className="kicker">{shipment.shipmentId}</p>
              <h2>{shipment.cargo}</h2>
            </div>
            <div>
              <Status value={shipment.status} />
              <Priority value={shipment.priority} />
            </div>
          </div>
        </header>
        <div className="detail-route">
          <div>
            <small>Pickup</small>
            <strong>{shipment.pickupLocation}</strong>
          </div>
          <div className="route-line">
            <span style={{ width: `${shipment.progress}%` }} />
          </div>
          <div>
            <small>Delivery</small>
            <strong>{shipment.deliveryLocation}</strong>
          </div>
        </div>
        <div className="detail-body">
          <section>
            <h3>Record details</h3>
            <div className="detail-grid">
              {details.map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
          </section>
          <aside>
            <h3>Movement status</h3>
            <div className="large-progress">
              <strong>{shipment.progress}%</strong>
              <span>Route complete</span>
              <div>
                <i style={{ width: `${shipment.progress}%` }} />
              </div>
            </div>
            <h3>Operational note</h3>
            <p>{shipment.description}</p>
            {shipment.flagged ? (
              <div className="flag-note">
                <IconFlag size={17} fill="currentColor" /> Flagged for review
              </div>
            ) : null}
          </aside>
        </div>
      </section>
    </div>
  )
}
