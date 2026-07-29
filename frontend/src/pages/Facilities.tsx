import { IconBuilding } from '@tabler/icons-react'
import type { Shipment } from '../types'
import { PageHeading } from '../components/PageHeading'
import { Status } from '../components/ui/Badge'

export function FacilitiesPage({ shipments }: { shipments: Shipment[] }) {
  const facilities = Array.from(
    shipments.reduce((map, shipment) => {
      const current = map.get(shipment.currentLocation) ?? []
      current.push(shipment)
      map.set(shipment.currentLocation, current)
      return map
    }, new Map<string, Shipment[]>()),
  )
  return (
    <>
      <PageHeading
        kicker="Physical network"
        title="Facilities"
        copy="Live workload and freight status grouped by current operating location."
      />
      <section className="facility-grid">
        {facilities.map(([name, records]) => (
          <article className="facility-card" key={name}>
            <header>
              <span className="facility-icon">
                <IconBuilding size={20} />
              </span>
              <Status value={records.some((record) => record.status === 'DELAYED') ? 'DELAYED' : 'AT_HUB'} />
            </header>
            <h2>{name}</h2>
            <p>
              {records.length} {records.length === 1 ? 'shipment' : 'shipments'} currently assigned
            </p>
            <div>
              <span>Average progress</span>
              <b>{Math.round(records.reduce((sum, record) => sum + record.progress, 0) / records.length)}%</b>
            </div>
          </article>
        ))}
      </section>
    </>
  )
}
