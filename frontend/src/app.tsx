import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconBell,
  IconBox,
  IconBuilding,
  IconBuildingWarehouse,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconDotsVertical,
  IconEdit,
  IconFlag,
  IconLayoutGrid,
  IconList,
  IconLogout,
  IconMenu2,
  IconPlus,
  IconRoute,
  IconSearch,
  IconTrash,
  IconTruckDelivery,
  IconUserPlus,
  IconUsers,
  IconX,
} from '@tabler/icons-react'
import './app.css'
import { Login } from './components/Login'
import { ShipmentForm } from './components/ShipmentForm'
import { graphqlRequest, shipmentFields } from './graphql'
import { canAccessPage, hasPermission, type AppPage } from './rbac'
import type {
  PageInfo,
  Shipment,
  ShipmentInput,
  ShipmentPriority,
  ShipmentStatus,
  User,
} from './types'

type ViewMode = 'grid' | 'tiles'
type SortField = 'TRACKING_DATE' | 'SHIPMENT_ID' | 'RATE' | 'PRIORITY' | 'STATUS' | 'PROGRESS'
type PageName = AppPage

const statusLabel: Record<ShipmentStatus, string> = {
  READY: 'Ready',
  IN_TRANSIT: 'In transit',
  AT_HUB: 'At hub',
  DELAYED: 'Delayed',
  DELIVERED: 'Delivered',
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const OverviewCharts = lazy(() => import('./components/OverviewCharts').then((module) => ({ default: module.OverviewCharts })))
const dateTime = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

const navItems = [
  { label: 'Overview', icon: IconLayoutGrid },
  { label: 'Shipments', icon: IconTruckDelivery, children: ['Active loads', 'Priority queue'] },
  { label: 'Partners', icon: IconUsers, children: ['Shippers', 'Carriers'] },
  { label: 'Facilities', icon: IconBuildingWarehouse },
]

export function App() {
  const [token, setToken] = useState(() => localStorage.getItem('northstar_token'))
  const [user, setUser] = useState<User | null>(null)
  const [sessionChecking, setSessionChecking] = useState(() => Boolean(localStorage.getItem('northstar_token')))
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [currentPage, setCurrentPage] = useState<PageName>('shipments')
  const [selected, setSelected] = useState<Shipment | null>(null)
  const [menuOpen, setMenuOpen] = useState(() => window.innerWidth > 760)
  const [navMenu, setNavMenu] = useState<string | null>(null)
  const [actionMenu, setActionMenu] = useState<string | null>(null)
  const [editing, setEditing] = useState<Shipment | null | 'new'>(null)
  const [employeeModal, setEmployeeModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [status, setStatus] = useState<ShipmentStatus | ''>('')
  const [priority, setPriority] = useState<ShipmentPriority | ''>('')
  const [sort, setSort] = useState<SortField>('TRACKING_DATE')
  const [page, setPage] = useState(1)

  const isAdmin = hasPermission(user, 'shipments:manage')

  useEffect(() => {
    if (!token) {
      setSessionChecking(false)
      return
    }

    let cancelled = false
    const requestToken = token
    setSessionChecking(true)

    void graphqlRequest<{ me: User }>(
      'query CurrentSession { me { id name email role } }',
      {},
      requestToken,
    )
      .then((data) => {
        if (cancelled || localStorage.getItem('northstar_token') !== requestToken) return
        setUser(data.me)
        localStorage.setItem('northstar_user', JSON.stringify(data.me))
      })
      .catch(() => {
        if (!cancelled && localStorage.getItem('northstar_token') === requestToken) logout()
      })
      .finally(() => {
        if (!cancelled && localStorage.getItem('northstar_token') === requestToken) {
          setSessionChecking(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [token])

  useEffect(() => {
    if (user && !canAccessPage(user, currentPage)) {
      setCurrentPage('overview')
      setEmployeeModal(false)
      setEditing(null)
      setSelected(null)
      setActionMenu(null)
      setNavMenu(null)
    }
  }, [currentPage, user])

  const loadShipments = useCallback(async () => {
    if (!token || !user) return
    const requestToken = token
    setLoading(true)
    setError('')
    try {
      const data = await graphqlRequest<{
        shipments: { items: Shipment[]; pageInfo: PageInfo }
      }>(
        `query Shipments($filter: ShipmentFilterInput, $sort: ShipmentSortInput, $pagination: PaginationInput) {
          shipments(filter: $filter, sort: $sort, pagination: $pagination) {
            items { ${shipmentFields} }
            pageInfo { page pageSize total totalPages hasNextPage hasPreviousPage }
          }
        }`,
        {
          filter: { search: search || null, status: status || null, priority: priority || null },
          sort: { field: sort, direction: 'DESC' },
          pagination: { page, pageSize: currentPage === 'shipments' ? 10 : 50 },
        },
        token,
      )
      if (localStorage.getItem('northstar_token') !== requestToken) return
      setShipments(data.shipments.items)
      setPageInfo(data.shipments.pageInfo)
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'Unable to load shipments'
      if (localStorage.getItem('northstar_token') !== requestToken) return
      setError(message)
      if (message.toLowerCase().includes('authentication')) logout()
    } finally {
      if (localStorage.getItem('northstar_token') === requestToken) setLoading(false)
    }
  }, [currentPage, page, priority, search, sort, status, token, user])

  useEffect(() => {
    void loadShipments()
  }, [loadShipments])

  const loadUsers = useCallback(async () => {
    if (!token || !isAdmin) return
    const requestToken = token
    try {
      const data = await graphqlRequest<{ users: User[] }>(
        'query Users { users { id name email role } }',
        {},
        token,
      )
      if (localStorage.getItem('northstar_token') === requestToken) setUsers(data.users)
    } catch (reason) {
      if (localStorage.getItem('northstar_token') === requestToken) {
        setError(reason instanceof Error ? reason.message : 'Unable to load team members')
      }
    }
  }, [isAdmin, token])

  useEffect(() => {
    if (currentPage === 'team') void loadUsers()
  }, [currentPage, loadUsers])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 3000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const metrics = useMemo(() => {
    const active = pageInfo?.total ?? shipments.length
    const delayed = shipments.filter((shipment) => shipment.status === 'DELAYED').length
    const critical = shipments.filter((shipment) => shipment.priority === 'CRITICAL').length
    const average = shipments.length
      ? Math.round(shipments.reduce((sum, shipment) => sum + shipment.progress, 0) / shipments.length)
      : 0
    return { active, delayed, critical, average }
  }, [pageInfo, shipments])

  function resetAccountState() {
    setShipments([])
    setUsers([])
    setPageInfo(null)
    setCurrentPage('overview')
    setSelected(null)
    setNavMenu(null)
    setActionMenu(null)
    setEditing(null)
    setEmployeeModal(false)
    setSearch('')
    setSearchInput('')
    setStatus('')
    setPriority('')
    setSort('TRACKING_DATE')
    setPage(1)
    setError('')
    setNotice('')
    setLoading(false)
    setSaving(false)
  }

  function login(nextToken: string, nextUser: User) {
    resetAccountState()
    localStorage.setItem('northstar_token', nextToken)
    localStorage.setItem('northstar_user', JSON.stringify(nextUser))
    setSessionChecking(true)
    setToken(nextToken)
    setUser(nextUser)
  }

  function logout() {
    localStorage.removeItem('northstar_token')
    localStorage.removeItem('northstar_user')
    resetAccountState()
    setSessionChecking(false)
    setToken(null)
    setUser(null)
  }

  async function openDetails(id: string) {
    if (!token || !hasPermission(user, 'shipments:read')) return
    try {
      const data = await graphqlRequest<{ shipment: Shipment }>(
        `query Shipment($id: ID!) { shipment(id: $id) { ${shipmentFields} } }`,
        { id },
        token,
      )
      setSelected(data.shipment)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load shipment')
    }
  }

  async function saveShipment(input: ShipmentInput) {
    if (!token || !hasPermission(user, 'shipments:manage')) {
      setError('Your role cannot create or edit shipments')
      return
    }
    setSaving(true)
    setError('')
    try {
      const writableInput: ShipmentInput = {
        shipmentId: input.shipmentId,
        shipperName: input.shipperName,
        carrierName: input.carrierName,
        pickupLocation: input.pickupLocation,
        deliveryLocation: input.deliveryLocation,
        trackingDate: input.trackingDate,
        rate: input.rate,
        cargo: input.cargo,
        driver: input.driver,
        status: input.status,
        eta: input.eta,
        priority: input.priority,
        currentLocation: input.currentLocation,
        progress: input.progress,
        description: input.description,
      }
      if (editing === 'new') {
        await graphqlRequest(
          `mutation AddShipment($input: ShipmentInput!) { addShipment(input: $input) { id } }`,
          { input: writableInput },
          token,
        )
        setNotice('Shipment created successfully')
      } else if (editing) {
        await graphqlRequest(
          `mutation UpdateShipment($id: ID!, $input: ShipmentUpdateInput!) {
            updateShipment(id: $id, input: $input) { id }
          }`,
          { id: editing.id, input: writableInput },
          token,
        )
        setNotice('Shipment updated successfully')
      }
      setEditing(null)
      await loadShipments()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save shipment')
    } finally {
      setSaving(false)
    }
  }

  async function flagShipment(shipment: Shipment) {
    if (!token || !hasPermission(user, 'shipments:flag')) return
    setActionMenu(null)
    try {
      await graphqlRequest(
        `mutation FlagShipment($id: ID!) { flagShipment(id: $id) { id flagged } }`,
        { id: shipment.id },
        token,
      )
      setNotice(shipment.flagged ? 'Flag removed' : 'Shipment flagged for review')
      await loadShipments()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to flag shipment')
    }
  }

  async function deleteShipment(shipment: Shipment) {
    if (!token || !hasPermission(user, 'shipments:manage')) {
      setError('Your role cannot delete shipments')
      return
    }
    if (!window.confirm(`Delete ${shipment.shipmentId}? This cannot be undone.`)) return
    setActionMenu(null)
    try {
      await graphqlRequest(
        `mutation DeleteShipment($id: ID!) { deleteShipment(id: $id) }`,
        { id: shipment.id },
        token,
      )
      setNotice('Shipment deleted')
      await loadShipments()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to delete shipment')
    }
  }

  function applySearch() {
    setPage(1)
    setSearch(searchInput.trim())
  }

  function navigate(nextPage: PageName) {
    if (!canAccessPage(user, nextPage)) {
      setNotice('Your role does not have access to that page')
      setCurrentPage('overview')
      return
    }
    setCurrentPage(nextPage)
    setNavMenu(null)
    setSelected(null)
    if (window.innerWidth <= 760) setMenuOpen(false)
  }

  function openShipmentPreset(nextStatus: ShipmentStatus | '', nextPriority: ShipmentPriority | '') {
    setStatus(nextStatus)
    setPriority(nextPriority)
    setPage(1)
    navigate('shipments')
  }

  async function addEmployee(input: { name: string; email: string; password: string; role: 'ADMIN' | 'EMPLOYEE' }) {
    if (!token || !hasPermission(user, 'users:manage')) {
      setError('Your role cannot manage users')
      return
    }
    setSaving(true)
    try {
      await graphqlRequest(
        `mutation AddEmployee($input: EmployeeInput!) {
          addEmployee(input: $input) { id name email role }
        }`,
        { input },
        token,
      )
      setEmployeeModal(false)
      setNotice(`${input.name} can now sign in`)
      await loadUsers()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to add employee')
    } finally {
      setSaving(false)
    }
  }

  async function changeUserRole(member: User, role: 'ADMIN' | 'EMPLOYEE') {
    if (!token || !hasPermission(user, 'users:manage') || member.role === role) return
    const action = role === 'ADMIN' ? 'promote to Admin' : 'change to Employee'
    if (!window.confirm(`${action} for ${member.name}? Their API permissions will change immediately.`)) return

    setSaving(true)
    setError('')
    try {
      await graphqlRequest(
        `mutation UpdateUserRole($id: ID!, $role: Role!) {
          updateUserRole(id: $id, role: $role) { id name email role }
        }`,
        { id: member.id, role },
        token,
      )
      setNotice(`${member.name} is now ${role.toLowerCase()}`)
      await loadUsers()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to update the user role')
    } finally {
      setSaving(false)
    }
  }

  if (sessionChecking) {
    return <main className="session-screen"><span>Checking account permissions...</span></main>
  }

  if (!token || !user) return <Login onLogin={login} />

  return (
    <div className={`app-shell ${menuOpen ? '' : 'sidebar-collapsed'}`}>
      <header className="topbar">
        <div className="topbar-left">
          <button className="icon-button menu-toggle" type="button" onClick={() => setMenuOpen((value) => !value)} aria-label="Toggle navigation" aria-expanded={menuOpen}>
            {menuOpen ? <IconX size={21} stroke={1.8} /> : <IconMenu2 size={21} stroke={1.8} />}
          </button>
          <div className="brand">
            <span className="brand-mark"><IconRoute size={21} stroke={1.8} /></span>
            <span>Northstar <b>TMS</b></span>
          </div>
        </div>

        <nav className="horizontal-nav" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon
            const open = navMenu === item.label
            return (
              <div className="nav-entry" key={item.label}>
                <button
                  type="button"
                  className={currentPage === item.label.toLowerCase() ? 'active' : ''}
                  onClick={() => {
                    if (item.children) setNavMenu(open ? null : item.label)
                    else navigate(item.label.toLowerCase() as PageName)
                  }}
                  aria-expanded={item.children ? open : undefined}
                >
                  <Icon size={17} stroke={1.8} />
                  <span>{item.label}</span>
                  {item.children ? <IconChevronDown className={open ? 'rotate' : ''} size={15} /> : null}
                </button>
                {item.children && open ? (
                  <div className="nav-submenu">
                    {item.children.map((child) => (
                      <button
                        type="button"
                        key={child}
                        onClick={() => {
                          if (child === 'Active loads') openShipmentPreset('IN_TRANSIT', '')
                          else if (child === 'Priority queue') openShipmentPreset('', 'CRITICAL')
                          else navigate('partners')
                        }}
                      >
                        {child}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            )
          })}
        </nav>

        <div className="topbar-actions">
          <button className="icon-button" type="button" aria-label="Notifications"><IconBell size={20} stroke={1.8} /></button>
          <div className="user-block">
            <span className="avatar">{user.name.split(' ').map((part) => part[0]).join('')}</span>
            <span><b>{user.name}</b><small>{user.role.toLowerCase()}</small></span>
          </div>
          <button className="icon-button" type="button" onClick={logout} aria-label="Sign out"><IconLogout size={19} stroke={1.8} /></button>
        </div>
      </header>

      <aside className="sidebar">
        <p className="sidebar-label">Workspace</p>
        <button className={`sidebar-link ${currentPage === 'overview' ? 'active' : ''}`} type="button" onClick={() => navigate('overview')}><IconChartBar size={19} /><span>Overview</span></button>
        <button className={`sidebar-link ${currentPage === 'shipments' ? 'active' : ''}`} type="button" onClick={() => navigate('shipments')}><IconTruckDelivery size={19} /><span>Shipments</span><b>{pageInfo?.total ?? 0}</b></button>
        <button className={`sidebar-link ${currentPage === 'routes' ? 'active' : ''}`} type="button" onClick={() => navigate('routes')}><IconRoute size={19} /><span>Route planning</span></button>
        <button className={`sidebar-link ${currentPage === 'facilities' ? 'active' : ''}`} type="button" onClick={() => navigate('facilities')}><IconBuildingWarehouse size={19} /><span>Facilities</span></button>
        <button className={`sidebar-link ${currentPage === 'partners' ? 'active' : ''}`} type="button" onClick={() => navigate('partners')}><IconUsers size={19} /><span>Partners</span></button>
        {isAdmin ? <button className={`sidebar-link ${currentPage === 'team' ? 'active' : ''}`} type="button" onClick={() => navigate('team')}><IconUserPlus size={19} /><span>Team access</span></button> : null}
      </aside>

      <main className="main-panel">
        {notice ? <div className="toast" role="status">{notice}</div> : null}
        {error && currentPage !== 'shipments' ? <div className="error-banner page-error" role="alert"><IconAlertTriangle size={20} /><span>{error}</span><button type="button" onClick={() => setError('')}>Dismiss</button></div> : null}
        {currentPage === 'shipments' ? (
          <>
        <section className="page-heading">
          <div>
            <p className="kicker">Network operations</p>
            <h1>Shipment command center</h1>
            <p className="muted">Monitor freight, resolve exceptions, and keep every handoff accountable.</p>
          </div>
          {isAdmin ? <button className="primary-button" type="button" onClick={() => { setError(''); setEditing('new') }}><IconPlus size={18} /><span>Add shipment</span></button> : null}
        </section>

        <section className="metric-strip" aria-label="Shipment metrics">
          <div><span>Network loads</span><strong>{metrics.active}</strong><small>Filtered inventory</small></div>
          <div><span>Delayed on page</span><strong>{metrics.delayed}</strong><small className={metrics.delayed ? 'warning-text' : ''}>Needs attention</small></div>
          <div><span>Critical on page</span><strong>{metrics.critical}</strong><small>Priority handling</small></div>
          <div><span>Average progress</span><strong>{metrics.average}%</strong><small>Current page</small></div>
        </section>

        <section className="operations-panel">
          <header className="panel-heading">
            <div>
              <h2>Live shipments</h2>
              <span>{pageInfo?.total ?? 0} records</span>
            </div>
            <div className="view-switcher" aria-label="Choose shipment view">
              <button className={viewMode === 'grid' ? 'active' : ''} type="button" onClick={() => setViewMode('grid')} aria-label="Grid view"><IconList size={18} /></button>
              <button className={viewMode === 'tiles' ? 'active' : ''} type="button" onClick={() => setViewMode('tiles')} aria-label="Tile view"><IconLayoutGrid size={18} /></button>
            </div>
          </header>

          <div className="filters">
            <form className="search-box" onSubmit={(event) => { event.preventDefault(); applySearch() }}>
              <IconSearch size={18} stroke={1.8} />
              <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search ID, shipper, carrier, route..." aria-label="Search shipments" />
              <button type="submit">Search</button>
            </form>
            <select value={status} onChange={(event) => { setStatus(event.target.value as ShipmentStatus | ''); setPage(1) }} aria-label="Filter by status">
              <option value="">All statuses</option>
              {Object.entries(statusLabel).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
            <select value={priority} onChange={(event) => { setPriority(event.target.value as ShipmentPriority | ''); setPage(1) }} aria-label="Filter by priority">
              <option value="">All priorities</option>
              <option value="CRITICAL">Critical</option><option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option><option value="LOW">Low</option>
            </select>
            <select value={sort} onChange={(event) => { setSort(event.target.value as SortField); setPage(1) }} aria-label="Sort shipments">
              <option value="TRACKING_DATE">Newest tracking</option><option value="SHIPMENT_ID">Shipment ID</option>
              <option value="RATE">Rate</option><option value="PRIORITY">Priority</option>
              <option value="STATUS">Status</option><option value="PROGRESS">Progress</option>
            </select>
          </div>

          {error ? <div className="error-banner" role="alert"><IconAlertTriangle size={20} /><span>{error}</span><button type="button" onClick={() => { setError(''); void loadShipments() }}>Retry</button></div> : null}

          {loading ? (
            <div className="loading-list" aria-label="Loading shipments">{Array.from({ length: 6 }).map((_, index) => <div key={index} />)}</div>
          ) : shipments.length === 0 ? (
            <div className="empty-state"><IconBox size={36} stroke={1.5} /><h3>No shipments found</h3><p>Adjust the filters or add a new shipment record.</p></div>
          ) : viewMode === 'grid' ? (
            <ShipmentGrid shipments={shipments} isAdmin={isAdmin} actionMenu={actionMenu} setActionMenu={setActionMenu} onOpen={openDetails} onEdit={(shipment) => { setError(''); setEditing(shipment) }} onFlag={flagShipment} onDelete={deleteShipment} />
          ) : (
            <ShipmentTiles shipments={shipments} isAdmin={isAdmin} actionMenu={actionMenu} setActionMenu={setActionMenu} onOpen={openDetails} onEdit={(shipment) => { setError(''); setEditing(shipment) }} onFlag={flagShipment} onDelete={deleteShipment} />
          )}

          {pageInfo ? (
            <footer className="pagination">
              <span>Page {pageInfo.page} of {pageInfo.totalPages}</span>
              <div>
                <button type="button" disabled={!pageInfo.hasPreviousPage} onClick={() => setPage((value) => value - 1)}><IconChevronLeft size={17} /> Previous</button>
                <button type="button" disabled={!pageInfo.hasNextPage} onClick={() => setPage((value) => value + 1)}>Next <IconChevronRight size={17} /></button>
              </div>
            </footer>
          ) : null}
        </section>
          </>
        ) : currentPage === 'overview' ? (
          isAdmin
            ? <OverviewPage shipments={shipments} metrics={metrics} onOpenShipments={() => navigate('shipments')} />
            : <EmployeeOverviewPage user={user} shipments={shipments} metrics={metrics} onOpenShipments={() => navigate('shipments')} />
        ) : currentPage === 'routes' ? (
          <RoutesPage shipments={shipments} onOpen={openDetails} />
        ) : currentPage === 'facilities' ? (
          <FacilitiesPage shipments={shipments} />
        ) : currentPage === 'partners' ? (
          <PartnersPage shipments={shipments} />
        ) : currentPage === 'team' && isAdmin ? (
          <TeamPage users={users} currentUserId={user.id} busy={saving} onAdd={() => setEmployeeModal(true)} onRoleChange={changeUserRole} />
        ) : (
          isAdmin
            ? <OverviewPage shipments={shipments} metrics={metrics} onOpenShipments={() => navigate('shipments')} />
            : <EmployeeOverviewPage user={user} shipments={shipments} metrics={metrics} onOpenShipments={() => navigate('shipments')} />
        )}
      </main>

      {selected ? <ShipmentDetails shipment={selected} onBack={() => setSelected(null)} /> : null}
      {editing ? <ShipmentForm shipment={editing === 'new' ? null : editing} busy={saving} error={error} onClose={() => { setEditing(null); setError('') }} onSubmit={saveShipment} /> : null}
      {employeeModal ? <EmployeeForm busy={saving} onClose={() => setEmployeeModal(false)} onSubmit={addEmployee} /> : null}
    </div>
  )
}

type ShipmentListProps = {
  shipments: Shipment[]
  isAdmin: boolean
  actionMenu: string | null
  setActionMenu: (id: string | null) => void
  onOpen: (id: string) => void
  onEdit: (shipment: Shipment) => void
  onFlag: (shipment: Shipment) => void
  onDelete: (shipment: Shipment) => void
}

function ActionMenu({ shipment, isAdmin, open, setOpen, onEdit, onFlag, onDelete }: { shipment: Shipment; isAdmin: boolean; open: boolean; setOpen: (open: boolean) => void; onEdit: () => void; onFlag: () => void; onDelete: () => void }) {
  return (
    <div className="action-wrap">
      <button className="icon-button compact" type="button" onClick={(event) => { event.stopPropagation(); setOpen(!open) }} aria-label={`Actions for ${shipment.shipmentId}`} aria-expanded={open}>
        <IconDotsVertical size={18} />
      </button>
      {open ? (
        <div className="action-menu" onClick={(event) => event.stopPropagation()}>
          {isAdmin ? <button type="button" onClick={onEdit}><IconEdit size={16} /> Edit</button> : null}
          <button type="button" onClick={onFlag}><IconFlag size={16} /> {shipment.flagged ? 'Unflag' : 'Flag'}</button>
          {isAdmin ? <button className="danger" type="button" onClick={onDelete}><IconTrash size={16} /> Delete</button> : null}
        </div>
      ) : null}
    </div>
  )
}

function ShipmentGrid(props: ShipmentListProps) {
  return (
    <div className="table-scroll">
      <div className="shipment-table" role="table" aria-label="Shipment grid with ten columns">
        <div className="table-row table-head" role="row">
          {['Shipment', 'Shipper', 'Carrier', 'Route', 'Tracking', 'Status', 'Rate', 'Priority', 'Progress', 'Actions'].map((label) => <span role="columnheader" key={label}>{label}</span>)}
        </div>
        {props.shipments.map((shipment) => (
          <div className="table-row" role="row" tabIndex={0} key={shipment.id} onClick={() => props.onOpen(shipment.id)} onKeyDown={(event) => event.key === 'Enter' && props.onOpen(shipment.id)}>
            <span role="cell"><b>{shipment.shipmentId}</b>{shipment.flagged ? <IconFlag className="flag-icon" size={14} fill="currentColor" /> : null}<small>{shipment.cargo}</small></span>
            <span role="cell">{shipment.shipperName}</span>
            <span role="cell">{shipment.carrierName}</span>
            <span role="cell"><b>{shipment.pickupLocation}</b><small>to {shipment.deliveryLocation}</small></span>
            <span role="cell">{dateTime.format(new Date(shipment.trackingDate))}</span>
            <span role="cell"><Status value={shipment.status} /></span>
            <span role="cell">{currency.format(shipment.rate)}</span>
            <span role="cell"><Priority value={shipment.priority} /></span>
            <span role="cell"><Progress value={shipment.progress} /></span>
            <span role="cell"><ActionMenu shipment={shipment} isAdmin={props.isAdmin} open={props.actionMenu === shipment.id} setOpen={(open) => props.setActionMenu(open ? shipment.id : null)} onEdit={() => props.onEdit(shipment)} onFlag={() => props.onFlag(shipment)} onDelete={() => props.onDelete(shipment)} /></span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ShipmentTiles(props: ShipmentListProps) {
  return (
    <div className="tile-grid">
      {props.shipments.map((shipment) => (
        <article className="shipment-tile" key={shipment.id} tabIndex={0} onClick={() => props.onOpen(shipment.id)} onKeyDown={(event) => event.key === 'Enter' && props.onOpen(shipment.id)}>
          <header>
            <div><span className="shipment-id">{shipment.shipmentId}</span>{shipment.flagged ? <IconFlag className="flag-icon" size={14} fill="currentColor" /> : null}</div>
            <ActionMenu shipment={shipment} isAdmin={props.isAdmin} open={props.actionMenu === shipment.id} setOpen={(open) => props.setActionMenu(open ? shipment.id : null)} onEdit={() => props.onEdit(shipment)} onFlag={() => props.onFlag(shipment)} onDelete={() => props.onDelete(shipment)} />
          </header>
          <h3>{shipment.cargo}</h3>
          <div className="tile-route"><span>{shipment.pickupLocation}</span><IconArrowLeft className="route-arrow" size={16} /><span>{shipment.deliveryLocation}</span></div>
          <div className="tile-status"><Status value={shipment.status} /><Priority value={shipment.priority} /></div>
          <footer><span>{shipment.carrierName}</span><b>{shipment.eta}</b></footer>
        </article>
      ))}
    </div>
  )
}

function ShipmentDetails({ shipment, onBack }: { shipment: Shipment; onBack: () => void }) {
  const details = [
    ['Shipper', shipment.shipperName], ['Carrier', shipment.carrierName], ['Cargo', shipment.cargo],
    ['Driver', shipment.driver], ['Pickup', shipment.pickupLocation], ['Delivery', shipment.deliveryLocation],
    ['Current location', shipment.currentLocation], ['Tracking date', dateTime.format(new Date(shipment.trackingDate))],
    ['ETA', shipment.eta], ['Rate', currency.format(shipment.rate)], ['Created', dateTime.format(new Date(shipment.createdAt))],
    ['Last updated', dateTime.format(new Date(shipment.updatedAt))],
  ]
  return (
    <div className="detail-overlay">
      <section className="detail-panel" aria-label={`Details for ${shipment.shipmentId}`}>
        <header>
          <button className="back-button" type="button" onClick={onBack}><IconArrowLeft size={18} /> Back to shipments</button>
          <div className="detail-title">
            <div><p className="kicker">{shipment.shipmentId}</p><h2>{shipment.cargo}</h2></div>
            <div><Status value={shipment.status} /><Priority value={shipment.priority} /></div>
          </div>
        </header>
        <div className="detail-route">
          <div><small>Pickup</small><strong>{shipment.pickupLocation}</strong></div>
          <div className="route-line"><span style={{ width: `${shipment.progress}%` }} /></div>
          <div><small>Delivery</small><strong>{shipment.deliveryLocation}</strong></div>
        </div>
        <div className="detail-body">
          <section><h3>Record details</h3><div className="detail-grid">{details.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div></section>
          <aside><h3>Movement status</h3><div className="large-progress"><strong>{shipment.progress}%</strong><span>Route complete</span><div><i style={{ width: `${shipment.progress}%` }} /></div></div><h3>Operational note</h3><p>{shipment.description}</p>{shipment.flagged ? <div className="flag-note"><IconFlag size={17} fill="currentColor" /> Flagged for review</div> : null}</aside>
        </div>
      </section>
    </div>
  )
}

function Status({ value }: { value: ShipmentStatus }) {
  return <span className={`status status-${value.toLowerCase()}`}>{statusLabel[value]}</span>
}

function Priority({ value }: { value: ShipmentPriority }) {
  return <span className={`priority priority-${value.toLowerCase()}`}>{value.toLowerCase()}</span>
}

function Progress({ value }: { value: number }) {
  return <span className="progress-cell"><span><i style={{ width: `${value}%` }} /></span><b>{value}%</b></span>
}

function OverviewPage({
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
      <PageHeading kicker="Operational summary" title="Network overview" copy="A concise view of shipment health, exceptions, and current execution." action={<button className="primary-button" type="button" onClick={onOpenShipments}><IconTruckDelivery size={18} /> Open shipment board</button>} />
      <section className="metric-strip" aria-label="Network overview metrics">
        <div><span>Total loads</span><strong>{metrics.active}</strong><small>Across the network</small></div>
        <div><span>Delivered</span><strong>{delivered}</strong><small>Completed handoffs</small></div>
        <div><span>Exceptions</span><strong>{exceptions.length}</strong><small className={exceptions.length ? 'warning-text' : ''}>Delayed or flagged</small></div>
        <div><span>Average progress</span><strong>{metrics.average}%</strong><small>Network completion</small></div>
      </section>

      <Suspense fallback={<div className="analytics-loading" aria-label="Loading network analytics"><div /><div /></div>}>
        <OverviewCharts shipments={shipments} averageProgress={metrics.average} />
      </Suspense>

      <section className="workspace-grid">
        <div className="workspace-card span-two">
          <header><div><h2>Exception queue</h2><p>Records requiring operational review</p></div><IconAlertTriangle size={21} /></header>
          {exceptions.length ? exceptions.slice(0, 6).map((shipment) => (
            <div className="summary-row" key={shipment.id}>
              <span><b>{shipment.shipmentId}</b><small>{shipment.cargo}</small></span>
              <span>{shipment.currentLocation}</span>
              <Status value={shipment.status} />
            </div>
          )) : <div className="compact-empty"><IconCheck size={24} /><span>No active exceptions</span></div>}
        </div>
        <div className="workspace-card network-facts">
          <header><div><h2>Network facts</h2><p>Financial and capacity indicators</p></div><IconChartBar size={21} /></header>
          <dl>
            <div><dt>Freight value</dt><dd>{currency.format(totalValue)}</dd></div>
            <div><dt>Average rate</dt><dd>{currency.format(averageRate)}</dd></div>
            <div><dt>Active carriers</dt><dd>{activeCarrierCount}</dd></div>
            <div><dt>High priority</dt><dd>{highPriority}</dd></div>
          </dl>
        </div>
      </section>
    </>
  )
}

function EmployeeOverviewPage({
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
        action={<button className="primary-button" type="button" onClick={onOpenShipments}><IconTruckDelivery size={18} /> Review shipments</button>}
      />
      <section className="metric-strip" aria-label="Employee operations metrics">
        <div><span>Visible loads</span><strong>{metrics.active}</strong><small>Read access enabled</small></div>
        <div><span>In transit</span><strong>{inTransit}</strong><small>Currently moving</small></div>
        <div><span>Needs review</span><strong>{attention.length}</strong><small className={attention.length ? 'warning-text' : ''}>Priority or delayed</small></div>
        <div><span>Flagged</span><strong>{flagged}</strong><small>Raised for admin review</small></div>
      </section>
      <section className="workspace-grid employee-workspace">
        <div className="workspace-card span-two">
          <header><div><h2>Attention queue</h2><p>Loads you can review or flag</p></div><IconAlertTriangle size={21} /></header>
          {attention.length ? attention.slice(0, 6).map((shipment) => (
            <div className="summary-row" key={shipment.id}>
              <span><b>{shipment.shipmentId}</b><small>{shipment.cargo}</small></span>
              <span>{shipment.currentLocation}</span>
              <Status value={shipment.status} />
            </div>
          )) : <div className="compact-empty"><IconCheck size={24} /><span>No loads currently need review</span></div>}
        </div>
        <div className="workspace-card access-scope">
          <header><div><h2>Your access</h2><p>Employee role permissions</p></div><IconUsers size={21} /></header>
          <dl>
            <div><dt>View shipments</dt><dd>Allowed</dd></div>
            <div><dt>Flag records</dt><dd>Allowed</dd></div>
            <div><dt>Create or edit</dt><dd>Admin only</dd></div>
            <div><dt>Manage users</dt><dd>Admin only</dd></div>
          </dl>
        </div>
      </section>
    </>
  )
}

function RoutesPage({ shipments, onOpen }: { shipments: Shipment[]; onOpen: (id: string) => void }) {
  const moving = shipments.filter((shipment) => !['DELIVERED'].includes(shipment.status))
  return (
    <>
      <PageHeading kicker="Movement planning" title="Active routes" copy="Review every origin, handoff position, and destination in the current operating network." />
      <section className="workspace-card page-card">
        <header><div><h2>Route board</h2><p>{moving.length} routes in execution</p></div><IconRoute size={21} /></header>
        <div className="route-board">
          {moving.map((shipment) => (
            <button type="button" className="route-record" key={shipment.id} onClick={() => onOpen(shipment.id)}>
              <span className="route-code">{shipment.shipmentId}</span>
              <span><small>Origin</small><b>{shipment.pickupLocation}</b></span>
              <span className="route-track"><i style={{ width: `${shipment.progress}%` }} /></span>
              <span><small>Current</small><b>{shipment.currentLocation}</b></span>
              <span><small>Destination</small><b>{shipment.deliveryLocation}</b></span>
              <Status value={shipment.status} />
            </button>
          ))}
        </div>
      </section>
    </>
  )
}

function FacilitiesPage({ shipments }: { shipments: Shipment[] }) {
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
      <PageHeading kicker="Physical network" title="Facilities" copy="Live workload and freight status grouped by current operating location." />
      <section className="facility-grid">
        {facilities.map(([name, records]) => (
          <article className="facility-card" key={name}>
            <header><span className="facility-icon"><IconBuilding size={20} /></span><Status value={records.some((record) => record.status === 'DELAYED') ? 'DELAYED' : 'AT_HUB'} /></header>
            <h2>{name}</h2>
            <p>{records.length} {records.length === 1 ? 'shipment' : 'shipments'} currently assigned</p>
            <div><span>Average progress</span><b>{Math.round(records.reduce((sum, record) => sum + record.progress, 0) / records.length)}%</b></div>
          </article>
        ))}
      </section>
    </>
  )
}

function PartnersPage({ shipments }: { shipments: Shipment[] }) {
  const shippers = Array.from(new Set(shipments.map((shipment) => shipment.shipperName))).sort()
  const carriers = Array.from(new Set(shipments.map((shipment) => shipment.carrierName))).sort()
  return (
    <>
      <PageHeading kicker="Network directory" title="Partners" copy="Shippers and carriers represented across the current transportation network." />
      <section className="directory-grid">
        <div className="workspace-card">
          <header><div><h2>Shippers</h2><p>{shippers.length} customer accounts</p></div><IconUsers size={21} /></header>
          {shippers.map((name) => <div className="directory-row" key={name}><span className="directory-mark">{name.slice(0, 2).toUpperCase()}</span><span><b>{name}</b><small>{shipments.filter((shipment) => shipment.shipperName === name).length} active records</small></span></div>)}
        </div>
        <div className="workspace-card">
          <header><div><h2>Carriers</h2><p>{carriers.length} transport providers</p></div><IconTruckDelivery size={21} /></header>
          {carriers.map((name) => <div className="directory-row" key={name}><span className="directory-mark">{name.slice(0, 2).toUpperCase()}</span><span><b>{name}</b><small>{shipments.filter((shipment) => shipment.carrierName === name).length} assigned loads</small></span></div>)}
        </div>
      </section>
    </>
  )
}

function TeamPage({
  users,
  currentUserId,
  busy,
  onAdd,
  onRoleChange,
}: {
  users: User[]
  currentUserId: string
  busy: boolean
  onAdd: () => void
  onRoleChange: (member: User, role: 'ADMIN' | 'EMPLOYEE') => void
}) {
  return (
    <>
      <PageHeading kicker="Access administration" title="Team access" copy="Create employee accounts and explain role permissions during the examination." action={<button className="primary-button" type="button" onClick={onAdd}><IconUserPlus size={18} /> Add employee</button>} />
      <section className="workspace-card page-card">
        <header><div><h2>Authorized users</h2><p>{users.length} accounts can access the TMS</p></div><IconUsers size={21} /></header>
        <div className="team-table">
          <div className="team-row team-head"><span>User</span><span>Email</span><span>Role</span><span>API permissions</span></div>
          {users.map((member) => (
            <div className="team-row" key={member.id}>
              <span><span className="avatar">{member.name.split(' ').map((part) => part[0]).join('')}</span><b>{member.name}</b></span>
              <span>{member.email}</span>
              <span>
                <select
                  className={`role-select ${member.role.toLowerCase()}`}
                  value={member.role}
                  disabled={busy || member.id === currentUserId}
                  onChange={(event) => onRoleChange(member, event.target.value as 'ADMIN' | 'EMPLOYEE')}
                  aria-label={`Role for ${member.name}`}
                  title={member.id === currentUserId ? 'You cannot change your own role' : 'Change role'}
                >
                  <option value="EMPLOYEE">Employee</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </span>
              <span>{member.role === 'ADMIN' ? 'Read, create, update, flag, delete' : 'Read and flag shipments'}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

function EmployeeForm({
  busy,
  onClose,
  onSubmit,
}: {
  busy: boolean
  onClose: () => void
  onSubmit: (input: { name: string; email: string; password: string; role: 'ADMIN' | 'EMPLOYEE' }) => Promise<void>
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<'ADMIN' | 'EMPLOYEE'>('EMPLOYEE')

  async function submit(event: FormEvent) {
    event.preventDefault()
    await onSubmit({ name, email, password, role })
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="employee-modal" role="dialog" aria-modal="true" aria-labelledby="employee-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="modal-header">
          <div><p className="kicker">Account provisioning</p><h2 id="employee-title">Add employee</h2></div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close employee form"><IconX size={20} /></button>
        </header>
        <form className="employee-form" onSubmit={submit}>
          <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} minLength={2} required /></label>
          <label>Work email<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" autoComplete="off" required /></label>
          <label>Temporary password<input value={password} onChange={(event) => setPassword(event.target.value)} type="password" minLength={8} autoComplete="new-password" required /><small>At least 8 characters. Share it securely with the employee.</small></label>
          <label>Role<select value={role} onChange={(event) => setRole(event.target.value as 'ADMIN' | 'EMPLOYEE')}><option value="EMPLOYEE">Employee</option><option value="ADMIN">Admin</option></select></label>
          <div className="permission-note"><IconCheck size={18} /><span>{role === 'ADMIN' ? 'Admin can manage shipments and employee accounts.' : 'Employee can view and flag shipments but cannot create, edit, or delete.'}</span></div>
          <footer className="modal-actions"><button className="secondary-button" type="button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button></footer>
        </form>
      </section>
    </div>
  )
}

function PageHeading({
  kicker,
  title,
  copy,
  action,
}: {
  kicker: string
  title: string
  copy: string
  action?: ReactNode
}) {
  return (
    <section className="page-heading">
      <div><p className="kicker">{kicker}</p><h1>{title}</h1><p className="muted">{copy}</p></div>
      {action ? <aside className="page-actions">{action}</aside> : null}
    </section>
  )
}
