import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  IconAlertTriangle,
  IconBell,
  IconBuildingWarehouse,
  IconChevronDown,
  IconLayoutGrid,
  IconLogout,
  IconMenu2,
  IconRoute,
  IconTruckDelivery,
  IconUserPlus,
  IconUsers,
  IconX,
} from '@tabler/icons-react'
import './app.css'
import { Login } from './components/Login'
import { ShipmentForm } from './components/ShipmentForm'
import { EmployeeForm } from './components/EmployeeForm'
import { ShipmentDetails } from './components/shipments/ShipmentDetails'
import { OverviewPage, EmployeeOverviewPage } from './pages/Overview'
import { ShipmentsPage, type SortField } from './pages/Shipments'
import { RoutesPage } from './pages/Routes'
import { FacilitiesPage } from './pages/Facilities'
import { PartnersPage } from './pages/Partners'
import { TeamPage } from './pages/Team'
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
type PageName = AppPage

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
    return (
      <main className="session-screen">
        <span>Checking account permissions...</span>
      </main>
    )
  }

  if (!token || !user) return <Login onLogin={login} />

  return (
    <div className={`app-shell ${menuOpen ? '' : 'sidebar-collapsed'}`}>
      <header className="topbar">
        <div className="topbar-left">
          <button
            className="icon-button menu-toggle"
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <IconX size={21} stroke={1.8} /> : <IconMenu2 size={21} stroke={1.8} />}
          </button>
          <div className="brand">
            <span className="brand-mark">
              <IconRoute size={21} stroke={1.8} />
            </span>
            <span>
              Northstar <b>TMS</b>
            </span>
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
          <button className="icon-button" type="button" aria-label="Notifications">
            <IconBell size={20} stroke={1.8} />
          </button>
          <div className="user-block">
            <span className="avatar">
              {user.name
                .split(' ')
                .map((part) => part[0])
                .join('')}
            </span>
            <span>
              <b>{user.name}</b>
              <small>{user.role.toLowerCase()}</small>
            </span>
          </div>
          <button className="icon-button" type="button" onClick={logout} aria-label="Sign out">
            <IconLogout size={19} stroke={1.8} />
          </button>
        </div>
      </header>

      <aside className="sidebar">
        <p className="sidebar-label">Workspace</p>
        <button
          className={`sidebar-link ${currentPage === 'overview' ? 'active' : ''}`}
          type="button"
          onClick={() => navigate('overview')}
        >
          <IconLayoutGrid size={19} />
          <span>Overview</span>
        </button>
        <button
          className={`sidebar-link ${currentPage === 'shipments' ? 'active' : ''}`}
          type="button"
          onClick={() => navigate('shipments')}
        >
          <IconTruckDelivery size={19} />
          <span>Shipments</span>
          <b>{pageInfo?.total ?? 0}</b>
        </button>
        <button
          className={`sidebar-link ${currentPage === 'routes' ? 'active' : ''}`}
          type="button"
          onClick={() => navigate('routes')}
        >
          <IconRoute size={19} />
          <span>Route planning</span>
        </button>
        <button
          className={`sidebar-link ${currentPage === 'facilities' ? 'active' : ''}`}
          type="button"
          onClick={() => navigate('facilities')}
        >
          <IconBuildingWarehouse size={19} />
          <span>Facilities</span>
        </button>
        <button
          className={`sidebar-link ${currentPage === 'partners' ? 'active' : ''}`}
          type="button"
          onClick={() => navigate('partners')}
        >
          <IconUsers size={19} />
          <span>Partners</span>
        </button>
        {isAdmin ? (
          <button
            className={`sidebar-link ${currentPage === 'team' ? 'active' : ''}`}
            type="button"
            onClick={() => navigate('team')}
          >
            <IconUserPlus size={19} />
            <span>Team access</span>
          </button>
        ) : null}
      </aside>

      <main className="main-panel">
        {notice ? (
          <div className="toast" role="status">
            {notice}
          </div>
        ) : null}
        {error && currentPage !== 'shipments' ? (
          <div className="error-banner page-error" role="alert">
            <IconAlertTriangle size={20} />
            <span>{error}</span>
            <button type="button" onClick={() => setError('')}>
              Dismiss
            </button>
          </div>
        ) : null}

        {currentPage === 'shipments' ? (
          <ShipmentsPage
            isAdmin={isAdmin}
            metrics={metrics}
            pageInfo={pageInfo}
            viewMode={viewMode}
            setViewMode={setViewMode}
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            applySearch={applySearch}
            status={status}
            setStatus={setStatus}
            priority={priority}
            setPriority={setPriority}
            sort={sort}
            setSort={setSort}
            page={page}
            setPage={setPage}
            error={error}
            setError={setError}
            loading={loading}
            shipments={shipments}
            actionMenu={actionMenu}
            setActionMenu={setActionMenu}
            onOpenDetails={openDetails}
            onEditShipment={(shipment) => {
              setError('')
              setEditing(shipment)
            }}
            onFlagShipment={flagShipment}
            onDeleteShipment={deleteShipment}
            loadShipments={loadShipments}
          />
        ) : currentPage === 'overview' ? (
          isAdmin ? (
            <OverviewPage shipments={shipments} metrics={metrics} onOpenShipments={() => navigate('shipments')} />
          ) : (
            <EmployeeOverviewPage user={user} shipments={shipments} metrics={metrics} onOpenShipments={() => navigate('shipments')} />
          )
        ) : currentPage === 'routes' ? (
          <RoutesPage shipments={shipments} onOpen={openDetails} />
        ) : currentPage === 'facilities' ? (
          <FacilitiesPage shipments={shipments} />
        ) : currentPage === 'partners' ? (
          <PartnersPage shipments={shipments} />
        ) : currentPage === 'team' && isAdmin ? (
          <TeamPage
            users={users}
            currentUserId={user.id}
            busy={saving}
            onAdd={() => setEmployeeModal(true)}
            onRoleChange={changeUserRole}
          />
        ) : isAdmin ? (
          <OverviewPage shipments={shipments} metrics={metrics} onOpenShipments={() => navigate('shipments')} />
        ) : (
          <EmployeeOverviewPage user={user} shipments={shipments} metrics={metrics} onOpenShipments={() => navigate('shipments')} />
        )}
      </main>

      {selected ? <ShipmentDetails shipment={selected} onBack={() => setSelected(null)} /> : null}
      {editing ? (
        <ShipmentForm
          shipment={editing === 'new' ? null : editing}
          busy={saving}
          error={error}
          onClose={() => {
            setEditing(null)
            setError('')
          }}
          onSubmit={saveShipment}
        />
      ) : null}
      {employeeModal ? <EmployeeForm busy={saving} onClose={() => setEmployeeModal(false)} onSubmit={addEmployee} /> : null}
    </div>
  )
}