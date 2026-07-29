import { lazy, Suspense } from 'react'
import {
  IconAlertTriangle,
  IconChartBar,
  IconCheck,
  IconTruckDelivery,
  IconUsers,
} from '@tabler/icons-react'
import type { Shipment, User } from '../types'
import { currency } from '../utils/formatters'
import { PageHeading } from '../components/PageHeading'
import { Status } from '../components/ui/Badge'

const OverviewCharts = lazy(() =>
  import('../components/OverviewCharts').then((module) => ({
    default: module.OverviewCharts,
  }))
)

export function OverviewPage({
  shipments,
  metrics,
  onOpenShipments,
}: {
  shipments: Shipment[]
  metrics: { active: number; delayed: number; critical: number; average: number }
  onOpenShipments: () => void
}) {
  const exceptions = shipments.filter((shipment) => shipment.status === 'DELAYED' || shipment.flagged)
  const delivered = shipments.filter((shipment) => shipment.status === 'DELIVERED').length
  const totalValue = shipments.reduce((sum, shipment) => sum + shipment.rate, 0)
  const averageRate = shipments.length ? totalValue / shipments.length : 0
  const highPriority = shipments.filter((shipment) => ['CRITICAL', 'HIGH'].includes(shipment.priority)).length
  const activeCarrierCount = new Set(shipments.map((shipment) => shipment.carrierName)).size

  return (
    <>
      <PageHeading
        kicker="Operational summary"
        title="Network overview"
        copy="A concise view of shipment health, exceptions, and current execution."
        action={
          <button className="primary-button" type="button" onClick={onOpenShipments}>
            <IconTruckDelivery size={18} /> Open shipment board
          </button>
        }
      />
      <section className="metric-strip" aria-label="Network overview metrics">
        <div>
          <span>Total loads</span>
          <strong>{metrics.active}</strong>
          <small>Across the network</small>
        </div>
        <div>
          <span>Delivered</span>
          <strong>{delivered}</strong>
          <small>Completed handoffs</small>
        </div>
        <div>
          <span>Exceptions</span>
          <strong>{exceptions.length}</strong>
          <small className={exceptions.length ? 'warning-text' : ''}>Delayed or flagged</small>
        </div>
        <div>
          <span>Average progress</span>
          <strong>{metrics.average}%</strong>
          <small>Network completion</small>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="analytics-loading" aria-label="Loading network analytics">
            <div />
            <div />
          </div>
        }
      >
        <OverviewCharts shipments={shipments} averageProgress={metrics.average} />
      </Suspense>

      <section className="workspace-grid">
        <div className="workspace-card span-two">
          <header>
            <div>
              <h2>Exception queue</h2>
              <p>Records requiring operational review</p>
            </div>
            <IconAlertTriangle size={21} />
          </header>
          {exceptions.length ? (
            exceptions.slice(0, 6).map((shipment) => (
              <div className="summary-row" key={shipment.id}>
                <span>
                  <b>{shipment.shipmentId}</b>
                  <small>{shipment.cargo}</small>
                </span>
                <span>{shipment.currentLocation}</span>
                <Status value={shipment.status} />
              </div>
            ))
          ) : (
            <div className="compact-empty">
              <IconCheck size={24} />
              <span>No active exceptions</span>
            </div>
          )}
        </div>
        <div className="workspace-card network-facts">
          <header>
            <div>
              <h2>Network facts</h2>
              <p>Financial and capacity indicators</p>
            </div>
            <IconChartBar size={21} />
          </header>
          <dl>
            <div>
              <dt>Freight value</dt>
              <dd>{currency.format(totalValue)}</dd>
            </div>
            <div>
              <dt>Average rate</dt>
              <dd>{currency.format(averageRate)}</dd>
            </div>
            <div>
              <dt>Active carriers</dt>
              <dd>{activeCarrierCount}</dd>
            </div>
            <div>
              <dt>High priority</dt>
              <dd>{highPriority}</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  )
}

export function EmployeeOverviewPage({
  user,
  shipments,
  metrics,
  onOpenShipments,
}: {
  user: User
  shipments: Shipment[]
  metrics: { active: number; delayed: number; critical: number; average: number }
  onOpenShipments: () => void
}) {
  const attention = shipments.filter(
    (shipment) => shipment.status === 'DELAYED' || shipment.flagged || ['CRITICAL', 'HIGH'].includes(shipment.priority),
  )
  const flagged = shipments.filter((shipment) => shipment.flagged).length
  const inTransit = shipments.filter((shipment) => shipment.status === 'IN_TRANSIT').length

  return (
    <>
      <PageHeading
        kicker="Employee workspace"
        title={`Welcome back, ${user.name.split(' ')[0]}`}
        copy="Review active freight, monitor exceptions, and flag records that need an administrator's attention."
        action={
          <button className="primary-button" type="button" onClick={onOpenShipments}>
            <IconTruckDelivery size={18} /> Review shipments
          </button>
        }
      />
      <section className="metric-strip" aria-label="Employee operations metrics">
        <div>
          <span>Visible loads</span>
          <strong>{metrics.active}</strong>
          <small>Read access enabled</small>
        </div>
        <div>
          <span>In transit</span>
          <strong>{inTransit}</strong>
          <small>Currently moving</small>
        </div>
        <div>
          <span>Needs review</span>
          <strong>{attention.length}</strong>
          <small className={attention.length ? 'warning-text' : ''}>Priority or delayed</small>
        </div>
        <div>
          <span>Flagged</span>
          <strong>{flagged}</strong>
          <small>Raised for admin review</small>
        </div>
      </section>
      <section className="workspace-grid employee-workspace">
        <div className="workspace-card span-two">
          <header>
            <div>
              <h2>Attention queue</h2>
              <p>Loads you can review or flag</p>
            </div>
            <IconAlertTriangle size={21} />
          </header>
          {attention.length ? (
            attention.slice(0, 6).map((shipment) => (
              <div className="summary-row" key={shipment.id}>
                <span>
                  <b>{shipment.shipmentId}</b>
                  <small>{shipment.cargo}</small>
                </span>
                <span>{shipment.currentLocation}</span>
                <Status value={shipment.status} />
              </div>
            ))
          ) : (
            <div className="compact-empty">
              <IconCheck size={24} />
              <span>No loads currently need review</span>
            </div>
          )}
        </div>
        <div className="workspace-card access-scope">
          <header>
            <div>
              <h2>Your access</h2>
              <p>Employee role permissions</p>
            </div>
            <IconUsers size={21} />
          </header>
          <dl>
            <div>
              <dt>View shipments</dt>
              <dd>Allowed</dd>
            </div>
            <div>
              <dt>Flag records</dt>
              <dd>Allowed</dd>
            </div>
            <div>
              <dt>Create or edit</dt>
              <dd>Admin only</dd>
            </div>
            <div>
              <dt>Manage users</dt>
              <dd>Admin only</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  )
}
