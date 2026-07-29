import { IconTruckDelivery, IconUsers } from '@tabler/icons-react'
import type { Shipment } from '../types'
import { PageHeading } from '../components/PageHeading'

export function PartnersPage({ shipments }: { shipments: Shipment[] }) {
  const shippers = Array.from(new Set(shipments.map((shipment) => shipment.shipperName))).sort()
  const carriers = Array.from(new Set(shipments.map((shipment) => shipment.carrierName))).sort()
  return (
    <>
      <PageHeading
        kicker="Network directory"
        title="Partners"
        copy="Shippers and carriers represented across the current transportation network."
      />
      <section className="directory-grid">
        <div className="workspace-card">
          <header>
            <div>
              <h2>Shippers</h2>
              <p>{shippers.length} customer accounts</p>
            </div>
            <IconUsers size={21} />
          </header>
          {shippers.map((name) => (
            <div className="directory-row" key={name}>
              <span className="directory-mark">{name.slice(0, 2).toUpperCase()}</span>
              <span>
                <b>{name}</b>
                <small>{shipments.filter((shipment) => shipment.shipperName === name).length} active records</small>
              </span>
            </div>
          ))}
        </div>
        <div className="workspace-card">
          <header>
            <div>
              <h2>Carriers</h2>
              <p>{carriers.length} transport providers</p>
            </div>
            <IconTruckDelivery size={21} />
          </header>
          {carriers.map((name) => (
            <div className="directory-row" key={name}>
              <span className="directory-mark">{name.slice(0, 2).toUpperCase()}</span>
              <span>
                <b>{name}</b>
                <small>{shipments.filter((shipment) => shipment.carrierName === name).length} assigned loads</small>
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
