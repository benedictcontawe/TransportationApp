import {
  IconAlertTriangle,
  IconBox,
  IconChevronLeft,
  IconChevronRight,
  IconLayoutGrid,
  IconList,
  IconPlus,
  IconSearch,
} from '@tabler/icons-react'
import type { PageInfo, Shipment, ShipmentPriority, ShipmentStatus } from '../types'
import { statusLabel } from '../utils/formatters'
import { ShipmentGrid } from '../components/shipments/ShipmentGrid'
import { ShipmentTiles } from '../components/shipments/ShipmentTiles'

export type SortField = 'TRACKING_DATE' | 'SHIPMENT_ID' | 'RATE' | 'PRIORITY' | 'STATUS' | 'PROGRESS'

export interface ShipmentsPageProps {
  isAdmin: boolean
  metrics: { active: number; delayed: number; critical: number; average: number }
  pageInfo: PageInfo | null
  viewMode: 'grid' | 'tiles'
  setViewMode: (mode: 'grid' | 'tiles') => void
  searchInput: string
  setSearchInput: (value: string) => void
  applySearch: () => void
  status: ShipmentStatus | ''
  setStatus: (value: ShipmentStatus | '') => void
  priority: ShipmentPriority | ''
  setPriority: (value: ShipmentPriority | '') => void
  sort: SortField
  setSort: (value: SortField) => void
  page: number
  setPage: (updater: number | ((prev: number) => number)) => void
  error: string
  setError: (value: string) => void
  loading: boolean
  shipments: Shipment[]
  actionMenu: string | null
  setActionMenu: (id: string | null) => void
  onOpenDetails: (id: string) => void
  onEditShipment: (shipment: Shipment | 'new') => void
  onFlagShipment: (shipment: Shipment) => void
  onDeleteShipment: (shipment: Shipment) => void
  loadShipments: () => Promise<void>
}

export function ShipmentsPage({
  isAdmin,
  metrics,
  pageInfo,
  viewMode,
  setViewMode,
  searchInput,
  setSearchInput,
  applySearch,
  status,
  setStatus,
  priority,
  setPriority,
  sort,
  setSort,
  setPage,
  error,
  setError,
  loading,
  shipments,
  actionMenu,
  setActionMenu,
  onOpenDetails,
  onEditShipment,
  onFlagShipment,
  onDeleteShipment,
  loadShipments,
}: ShipmentsPageProps) {
  return (
    <>
      <section className="page-heading">
        <div>
          <p className="kicker">Network operations</p>
          <h1>Shipment command center</h1>
          <p className="muted">Monitor freight, resolve exceptions, and keep every handoff accountable.</p>
        </div>
        {isAdmin ? (
          <button
            className="primary-button"
            type="button"
            onClick={() => {
              setError('')
              onEditShipment('new')
            }}
          >
            <IconPlus size={18} />
            <span>Add shipment</span>
          </button>
        ) : null}
      </section>

      <section className="metric-strip" aria-label="Shipment metrics">
        <div>
          <span>Network loads</span>
          <strong>{metrics.active}</strong>
          <small>Filtered inventory</small>
        </div>
        <div>
          <span>Delayed on page</span>
          <strong>{metrics.delayed}</strong>
          <small className={metrics.delayed ? 'warning-text' : ''}>Needs attention</small>
        </div>
        <div>
          <span>Critical on page</span>
          <strong>{metrics.critical}</strong>
          <small>Priority handling</small>
        </div>
        <div>
          <span>Average progress</span>
          <strong>{metrics.average}%</strong>
          <small>Current page</small>
        </div>
      </section>

      <section className="operations-panel">
        <header className="panel-heading">
          <div>
            <h2>Live shipments</h2>
            <span>{pageInfo?.total ?? 0} records</span>
          </div>
          <div className="view-switcher" aria-label="Choose shipment view">
            <button
              className={viewMode === 'grid' ? 'active' : ''}
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
            >
              <IconList size={18} />
            </button>
            <button
              className={viewMode === 'tiles' ? 'active' : ''}
              type="button"
              onClick={() => setViewMode('tiles')}
              aria-label="Tile view"
            >
              <IconLayoutGrid size={18} />
            </button>
          </div>
        </header>

        <div className="filters">
          <form
            className="search-box"
            onSubmit={(event) => {
              event.preventDefault()
              applySearch()
            }}
          >
            <IconSearch size={18} stroke={1.8} />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search ID, shipper, carrier, route..."
              aria-label="Search shipments"
            />
            <button type="submit">Search</button>
          </form>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as ShipmentStatus | '')
              setPage(1)
            }}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {Object.entries(statusLabel).map(([value, label]) => (
              <option value={value} key={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(event) => {
              setPriority(event.target.value as ShipmentPriority | '')
              setPage(1)
            }}
            aria-label="Filter by priority"
          >
            <option value="">All priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select
            value={sort}
            onChange={(event) => {
              setSort(event.target.value as SortField)
              setPage(1)
            }}
            aria-label="Sort shipments"
          >
            <option value="TRACKING_DATE">Newest tracking</option>
            <option value="SHIPMENT_ID">Shipment ID</option>
            <option value="RATE">Rate</option>
            <option value="PRIORITY">Priority</option>
            <option value="STATUS">Status</option>
            <option value="PROGRESS">Progress</option>
          </select>
        </div>

        {error ? (
          <div className="error-banner" role="alert">
            <IconAlertTriangle size={20} />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => {
                setError('')
                void loadShipments()
              }}
            >
              Retry
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="loading-list" aria-label="Loading shipments">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} />
            ))}
          </div>
        ) : shipments.length === 0 ? (
          <div className="empty-state">
            <IconBox size={36} stroke={1.5} />
            <h3>No shipments found</h3>
            <p>Adjust the filters or add a new shipment record.</p>
          </div>
        ) : viewMode === 'grid' ? (
          <ShipmentGrid
            shipments={shipments}
            isAdmin={isAdmin}
            actionMenu={actionMenu}
            setActionMenu={setActionMenu}
            onOpen={onOpenDetails}
            onEdit={(shipment) => {
              setError('')
              onEditShipment(shipment)
            }}
            onFlag={onFlagShipment}
            onDelete={onDeleteShipment}
          />
        ) : (
          <ShipmentTiles
            shipments={shipments}
            isAdmin={isAdmin}
            actionMenu={actionMenu}
            setActionMenu={setActionMenu}
            onOpen={onOpenDetails}
            onEdit={(shipment) => {
              setError('')
              onEditShipment(shipment)
            }}
            onFlag={onFlagShipment}
            onDelete={onDeleteShipment}
          />
        )}

        {pageInfo ? (
          <footer className="pagination">
            <span>
              Page {pageInfo.page} of {pageInfo.totalPages}
            </span>
            <div>
              <button type="button" disabled={!pageInfo.hasPreviousPage} onClick={() => setPage((value) => value - 1)}>
                <IconChevronLeft size={17} /> Previous
              </button>
              <button type="button" disabled={!pageInfo.hasNextPage} onClick={() => setPage((value) => value + 1)}>
                Next <IconChevronRight size={17} />
              </button>
            </div>
          </footer>
        ) : null}
      </section>
    </>
  )
}
