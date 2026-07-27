import { useEffect, useState } from 'preact/hooks'
import './app.css'

type Shipment = {
  id: number
  shipmentId: string
  route: string
  cargo: string
  driver: string
  status: string
  eta: string
  priority: string
  location: string
  progress: number
  description: string
  customer: string
  temperature: string
  stage: string
}

type MenuItem = {
  label: string
  icon: string
  submenu?: string[]
}

const topMenu: MenuItem[] = [
  { label: 'Overview', icon: '◉' },
  { label: 'Shipments', icon: '🚛', submenu: ['Live routes', 'Priority queues'] },
  { label: 'Customers', icon: '👤', submenu: ['Accounts', 'Alerts'] },
  { label: 'Reports', icon: '📊' },
]

const sidebarMenu: MenuItem[] = [
  { label: 'Dashboard', icon: '▣' },
  { label: 'Fleet', icon: '🚚', submenu: ['Vehicles', 'Drivers'] },
  { label: 'Routes', icon: '🛣️', submenu: ['Active', 'Planning'] },
  { label: 'Warehouse', icon: '🏭' },
]

const fallbackShipments: Shipment[] = [
  {
    id: 1,
    shipmentId: 'SH-001',
    route: 'Seattle • Portland',
    cargo: 'Cold chain parcels',
    driver: 'Mina',
    status: 'In Transit',
    eta: '18 min',
    priority: 'Critical',
    location: 'Port of Seattle',
    progress: 72,
    description: 'Temperature-sensitive freight moving through the northern corridor with live monitoring.',
    customer: 'Apex Labs',
    temperature: '4°C',
    stage: 'Customs',
  },
  {
    id: 2,
    shipmentId: 'SH-002',
    route: 'Chicago • Detroit',
    cargo: 'Retail pallets',
    driver: 'Owen',
    status: 'Docked',
    eta: '42 min',
    priority: 'High',
    location: 'Chicago Hub',
    progress: 86,
    description: 'High-volume retail replenishment arriving before the evening rush.',
    customer: 'Northwind',
    temperature: '21°C',
    stage: 'Loading',
  },
  {
    id: 3,
    shipmentId: 'SH-003',
    route: 'Austin • Dallas',
    cargo: 'Medical devices',
    driver: 'Rae',
    status: 'Delayed',
    eta: '55 min',
    priority: 'Medium',
    location: 'Austin Yard',
    progress: 54,
    description: 'Medical cargo with strict compliance checkpoints before final handoff.',
    customer: 'HelioCare',
    temperature: '8°C',
    stage: 'Inspection',
  },
  {
    id: 4,
    shipmentId: 'SH-004',
    route: 'Phoenix • Las Vegas',
    cargo: 'Electronics',
    driver: 'Jules',
    status: 'Loaded',
    eta: '12 min',
    priority: 'High',
    location: 'Phoenix Gate',
    progress: 91,
    description: 'Sensitive electronics scheduled for rapid next-mile delivery.',
    customer: 'NOVA',
    temperature: '18°C',
    stage: 'Transit',
  },
  {
    id: 5,
    shipmentId: 'SH-005',
    route: 'Denver • Omaha',
    cargo: 'Bulk freight',
    driver: 'Noor',
    status: 'In Transit',
    eta: '27 min',
    priority: 'Medium',
    location: 'Denver Crossdock',
    progress: 63,
    description: 'Bulk freight currently in the western line with moderate volume demand.',
    customer: 'Atlas Supply',
    temperature: '15°C',
    stage: 'Route',
  },
  {
    id: 6,
    shipmentId: 'SH-006',
    route: 'Miami • Orlando',
    cargo: 'Perishable food',
    driver: 'Mina',
    status: 'Loaded',
    eta: '33 min',
    priority: 'Critical',
    location: 'Miami Port',
    progress: 88,
    description: 'Fresh produce requires careful handling and rapid restocking.',
    customer: 'Harbor Fresh',
    temperature: '2°C',
    stage: 'Cold chain',
  },
  {
    id: 7,
    shipmentId: 'SH-007',
    route: 'Atlanta • Charlotte',
    cargo: 'Office gear',
    driver: 'Owen',
    status: 'Docked',
    eta: '20 min',
    priority: 'Low',
    location: 'Atlanta Yard',
    progress: 78,
    description: 'Office furniture and peripherals staged for the morning delivery wave.',
    customer: 'BluePeak',
    temperature: '22°C',
    stage: 'Queue',
  },
  {
    id: 8,
    shipmentId: 'SH-008',
    route: 'Boston • Albany',
    cargo: 'Chemicals',
    driver: 'Rae',
    status: 'In Transit',
    eta: '46 min',
    priority: 'High',
    location: 'Boston Terminal',
    progress: 69,
    description: 'Special handling route with regulatory compliance and secure transfer.',
    customer: 'Summit Labs',
    temperature: '10°C',
    stage: 'Hazmat',
  },
  {
    id: 9,
    shipmentId: 'SH-009',
    route: 'Salt Lake • Boise',
    cargo: 'Industrial parts',
    driver: 'Jules',
    status: 'Loaded',
    eta: '16 min',
    priority: 'Medium',
    location: 'Salt Lake Depot',
    progress: 82,
    description: 'Parts shipment routed toward a time-sensitive production line.',
    customer: 'Northstar Build',
    temperature: '16°C',
    stage: 'Assembly',
  },
  {
    id: 10,
    shipmentId: 'SH-010',
    route: 'San Diego • El Paso',
    cargo: 'Automotive kits',
    driver: 'Noor',
    status: 'Delayed',
    eta: '61 min',
    priority: 'High',
    location: 'San Diego Bay',
    progress: 58,
    description: 'Automotive kits moving across the southwest corridor with weather monitoring.',
    customer: 'AeroParts',
    temperature: '14°C',
    stage: 'Weather hold',
  },
]

export function App() {
  const [shipments, setShipments] = useState<Shipment[]>(fallbackShipments)
  const [viewMode, setViewMode] = useState<'grid' | 'tiles'>('grid')
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [actionMenuId, setActionMenuId] = useState<number | null>(null)

  useEffect(() => {
    let active = true

    fetch('https://dummyjson.com/products?limit=10')
      .then((response) => response.json())
      .then((data) => {
        if (!active || !Array.isArray(data.products)) {
          return
        }

        const mapped = data.products.slice(0, 10).map((product: any, index: number) => ({
          id: index + 1,
          shipmentId: `SH-${String(index + 1).padStart(3, '0')}`,
          route: `${product.category} • ${product.brand}`,
          cargo: product.title,
          driver: ['Mina', 'Owen', 'Rae', 'Jules', 'Noor'][index % 5],
          status: ['In Transit', 'Docked', 'Loaded', 'Delayed'][index % 4],
          eta: `${(index + 2) * 8} min`,
          priority: ['Critical', 'High', 'Medium'][index % 3],
          location: ['North Hub', 'River Port', 'Metro Yard', 'West Dock'][index % 4],
          progress: 55 + index * 4,
          description: product.description,
          customer: product.brand,
          temperature: `${(index % 3) + 4}°C`,
          stage: ['Live', 'Route', 'Arrival'][index % 3],
        }))

        setShipments(mapped)
      })
      .catch(() => {
        setShipments(fallbackShipments)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div class="app-shell">
      <header class="topbar">
        <button class="menu-toggle" type="button" onClick={() => setMenuOpen((value) => !value)}>
          ☰
        </button>
        <div class="brand-block">
          <div class="brand-mark">N</div>
          <div>
            <p class="eyebrow">Operations network</p>
            <h1>Northstar Logistics</h1>
          </div>
        </div>
        <nav class="top-nav" aria-label="Primary navigation">
          {topMenu.map((item) => (
            <div class="nav-item" key={item.label}>
              <button class="nav-link" type="button">
                <span>{item.icon}</span>
                {item.label}
              </button>
              {item.submenu ? (
                <div class="submenu">
                  {item.submenu.map((child) => (
                    <a href="#" key={child}>
                      {child}
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </nav>
      </header>

      <div class="content-shell">
        <aside class={`sidebar ${menuOpen ? 'open' : ''}`}>
          <div class="sidebar-title">Operations</div>
          <ul class="sidebar-nav">
            {sidebarMenu.map((item) => (
              <li key={item.label}>
                <button class="sidebar-link" type="button">
                  <span>{item.icon}</span>
                  {item.label}
                </button>
                {item.submenu ? (
                  <div class="subnav">
                    {item.submenu.map((child) => (
                      <a href="#" key={child}>
                        {child}
                      </a>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </aside>

        <main class="main-panel">
          <section class="hero-card">
            <div>
              <p class="eyebrow">Live shipment visibility</p>
              <h2>Monitor every handoff in one elegant command center.</h2>
            </div>
            <div class="hero-metrics">
              <div>
                <strong>124</strong>
                <span>Active loads</span>
              </div>
              <div>
                <strong>98%</strong>
                <span>On-time</span>
              </div>
              <div>
                <strong>12</strong>
                <span>Priority alerts</span>
              </div>
            </div>
          </section>

          <section class="toolbar">
            <div>
              <p class="eyebrow">Shipment board</p>
              <h3>Fleet operations</h3>
            </div>
            <div class="view-switcher">
              <button class={viewMode === 'grid' ? 'active' : ''} type="button" onClick={() => setViewMode('grid')}>
                Grid view
              </button>
              <button class={viewMode === 'tiles' ? 'active' : ''} type="button" onClick={() => setViewMode('tiles')}>
                Tile view
              </button>
            </div>
          </section>

          {selectedShipment ? (
            <section class="detail-view">
              <button class="back-btn" type="button" onClick={() => setSelectedShipment(null)}>
                ← Back to shipments
              </button>
              <div class="detail-card">
                <div class="detail-header">
                  <div>
                    <p class="eyebrow">{selectedShipment.shipmentId}</p>
                    <h3>{selectedShipment.cargo}</h3>
                  </div>
                  <span class={`pill ${selectedShipment.priority.toLowerCase()}`}>{selectedShipment.priority}</span>
                </div>
                <p class="detail-copy">{selectedShipment.description}</p>
                <div class="detail-grid">
                  <div>
                    <span>Route</span>
                    <strong>{selectedShipment.route}</strong>
                  </div>
                  <div>
                    <span>Driver</span>
                    <strong>{selectedShipment.driver}</strong>
                  </div>
                  <div>
                    <span>Status</span>
                    <strong>{selectedShipment.status}</strong>
                  </div>
                  <div>
                    <span>ETA</span>
                    <strong>{selectedShipment.eta}</strong>
                  </div>
                  <div>
                    <span>Customer</span>
                    <strong>{selectedShipment.customer}</strong>
                  </div>
                  <div>
                    <span>Temperature</span>
                    <strong>{selectedShipment.temperature}</strong>
                  </div>
                </div>
                <div class="progress-block">
                  <div class="progress-labels">
                    <span>Progress</span>
                    <span>{selectedShipment.progress}%</span>
                  </div>
                  <div class="progress-bar">
                    <div style={{ width: `${selectedShipment.progress}%` }} />
                  </div>
                </div>
              </div>
            </section>
          ) : viewMode === 'grid' ? (
            <section class="data-grid" aria-label="Shipment grid view">
              <div class="grid-head">
                <span>Shipment</span>
                <span>Route</span>
                <span>Cargo</span>
                <span>Driver</span>
                <span>Status</span>
                <span>ETA</span>
                <span>Priority</span>
                <span>Location</span>
                <span>Progress</span>
                <span>Action</span>
              </div>
              {shipments.map((shipment) => (
                <div class="grid-row" key={shipment.id} onClick={() => setSelectedShipment(shipment)}>
                  <span>{shipment.shipmentId}</span>
                  <span>{shipment.route}</span>
                  <span>{shipment.cargo}</span>
                  <span>{shipment.driver}</span>
                  <span>{shipment.status}</span>
                  <span>{shipment.eta}</span>
                  <span>{shipment.priority}</span>
                  <span>{shipment.location}</span>
                  <span>{shipment.progress}%</span>
                  <span>
                    <button
                      class="kebab"
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        setActionMenuId(actionMenuId === shipment.id ? null : shipment.id)
                      }}
                    >⋯</button>
                  </span>
                </div>
              ))}
            </section>
          ) : (
            <section class="tile-grid" aria-label="Shipment tile view">
              {shipments.map((shipment) => (
                <article class="tile-card" key={shipment.id} onClick={() => setSelectedShipment(shipment)}>
                  <div class="tile-top">
                    <div>
                      <p class="eyebrow">{shipment.shipmentId}</p>
                      <h4>{shipment.cargo}</h4>
                    </div>
                    <button
                      class="kebab"
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        setActionMenuId(actionMenuId === shipment.id ? null : shipment.id)
                      }}
                    >⋯</button>
                  </div>
                  {actionMenuId === shipment.id ? (
                    <div class="action-menu">
                      <button type="button">Edit</button>
                      <button type="button">Flag</button>
                      <button type="button">Delete</button>
                    </div>
                  ) : null}
                  <p>{shipment.description}</p>
                  <div class="tile-meta">
                    <span>{shipment.route}</span>
                    <span>{shipment.status}</span>
                  </div>
                  <div class="tile-footer">
                    <span>{shipment.driver}</span>
                    <span>{shipment.eta}</span>
                  </div>
                </article>
              ))}
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
