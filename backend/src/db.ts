import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hashPassword, type AuthUser, type Role } from './auth.js'

export type Shipment = {
  id: number
  shipmentId: string
  shipperName: string
  carrierName: string
  pickupLocation: string
  deliveryLocation: string
  trackingDate: string
  rate: number
  cargo: string
  driver: string
  status: string
  eta: string
  priority: string
  currentLocation: string
  progress: number
  description: string
  flagged: boolean
  createdAt: string
  updatedAt: string
}

export type ShipmentInput = Omit<Shipment, 'id' | 'flagged' | 'createdAt' | 'updatedAt'>

export type ShipmentFilter = {
  search?: string | null
  status?: string | null
  priority?: string | null
  flagged?: boolean | null
}

export type ShipmentSort = {
  field?: string | null
  direction?: string | null
}

export type PageInput = {
  page?: number | null
  pageSize?: number | null
}

const moduleDirectory = dirname(fileURLToPath(import.meta.url))
const databasePath =
  process.env.DATABASE_PATH ?? resolve(moduleDirectory, '..', 'data', 'transportation.db')

mkdirSync(dirname(databasePath), { recursive: true })

export const db = new Database(databasePath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('ADMIN', 'EMPLOYEE'))
  );

  CREATE TABLE IF NOT EXISTS shipments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shipment_id TEXT NOT NULL UNIQUE,
    shipper_name TEXT NOT NULL,
    carrier_name TEXT NOT NULL,
    pickup_location TEXT NOT NULL,
    delivery_location TEXT NOT NULL,
    tracking_date TEXT NOT NULL,
    rate REAL NOT NULL CHECK(rate >= 0),
    cargo TEXT NOT NULL,
    driver TEXT NOT NULL,
    status TEXT NOT NULL,
    eta TEXT NOT NULL,
    priority TEXT NOT NULL,
    current_location TEXT NOT NULL,
    progress INTEGER NOT NULL CHECK(progress BETWEEN 0 AND 100),
    description TEXT NOT NULL,
    flagged INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);
  CREATE INDEX IF NOT EXISTS idx_shipments_priority ON shipments(priority);
  CREATE INDEX IF NOT EXISTS idx_shipments_tracking_date ON shipments(tracking_date);
  CREATE INDEX IF NOT EXISTS idx_shipments_flagged ON shipments(flagged);
`)

const seedRows = [
  ['SH-2401', 'Apex Laboratories', 'Northstar Freight', 'Seattle, WA', 'Portland, OR', '2026-07-27T08:30:00.000Z', 4850, 'Cold-chain medical supplies', 'Mina Calder', 'IN_TRANSIT', '18 min', 'CRITICAL', 'Tacoma checkpoint', 72, 'Temperature-sensitive freight moving through the northern corridor with active telemetry.'],
  ['SH-2402', 'Northwind Retail', 'Continental Cargo', 'Chicago, IL', 'Detroit, MI', '2026-07-27T07:15:00.000Z', 3180, 'Retail replenishment pallets', 'Owen Hart', 'AT_HUB', '42 min', 'HIGH', 'Chicago consolidation hub', 86, 'High-volume retail replenishment scheduled before the evening receiving window.'],
  ['SH-2403', 'HelioCare Systems', 'Northstar Freight', 'Austin, TX', 'Dallas, TX', '2026-07-26T22:40:00.000Z', 6725, 'Diagnostic equipment', 'Rae Morgan', 'DELAYED', '55 min', 'HIGH', 'Austin inspection yard', 54, 'Regulated equipment pending a final compliance checkpoint before release.'],
  ['SH-2404', 'Nova Electronics', 'Desert Linehaul', 'Phoenix, AZ', 'Las Vegas, NV', '2026-07-27T09:05:00.000Z', 2920, 'Consumer electronics', 'Jules Kim', 'READY', '12 min', 'MEDIUM', 'Phoenix outbound gate', 91, 'Sensitive electronics prepared for rapid next-mile transfer.'],
  ['SH-2405', 'Atlas Industrial', 'Frontier Transport', 'Denver, CO', 'Omaha, NE', '2026-07-27T05:25:00.000Z', 5340, 'Industrial components', 'Noor Santos', 'IN_TRANSIT', '2 hr', 'MEDIUM', 'I-76 eastern corridor', 63, 'Production-line components traveling through the western freight corridor.'],
  ['SH-2406', 'Harbor Fresh Foods', 'Polar Express', 'Miami, FL', 'Orlando, FL', '2026-07-27T06:10:00.000Z', 3890, 'Perishable produce', 'Mina Calder', 'AT_HUB', '33 min', 'CRITICAL', 'Miami cold storage', 88, 'Fresh produce under cold-chain monitoring and expedited handling.'],
  ['SH-2407', 'BluePeak Office', 'Atlantic Roadway', 'Atlanta, GA', 'Charlotte, NC', '2026-07-26T19:50:00.000Z', 2150, 'Office equipment', 'Owen Hart', 'DELIVERED', 'Complete', 'LOW', 'Charlotte receiving dock', 100, 'Office equipment delivered and awaiting final proof-of-delivery reconciliation.'],
  ['SH-2408', 'Summit Chemical', 'SecureHaul', 'Boston, MA', 'Albany, NY', '2026-07-27T03:35:00.000Z', 7950, 'Regulated chemicals', 'Rae Morgan', 'IN_TRANSIT', '46 min', 'HIGH', 'Massachusetts Turnpike', 69, 'Special-handling shipment with regulatory controls and secure transfer.'],
  ['SH-2409', 'Northstar Build', 'Mountain Freight', 'Salt Lake City, UT', 'Boise, ID', '2026-07-27T10:20:00.000Z', 4480, 'Machined parts', 'Jules Kim', 'READY', '16 min', 'MEDIUM', 'Salt Lake depot', 22, 'Time-sensitive parts staged for a manufacturing line replenishment.'],
  ['SH-2410', 'AeroParts Group', 'Southwest Logistics', 'San Diego, CA', 'El Paso, TX', '2026-07-26T23:10:00.000Z', 6240, 'Automotive assemblies', 'Noor Santos', 'DELAYED', '3 hr', 'HIGH', 'San Diego operations bay', 58, 'Automotive assemblies on weather hold with a revised departure window.'],
  ['SH-2411', 'Meridian Textiles', 'Continental Cargo', 'Newark, NJ', 'Pittsburgh, PA', '2026-07-27T11:00:00.000Z', 2675, 'Textile rolls', 'Amara Cole', 'READY', '28 min', 'LOW', 'Newark cross-dock', 14, 'Textile inventory consolidated and queued for linehaul assignment.'],
  ['SH-2412', 'Vertex Robotics', 'Northstar Freight', 'San Jose, CA', 'Reno, NV', '2026-07-27T04:45:00.000Z', 9180, 'Robotics modules', 'Leon Park', 'IN_TRANSIT', '1 hr', 'CRITICAL', 'Sierra Nevada corridor', 77, 'High-value robotics modules with shock and location telemetry.'],
] as const

const seedShipments: ShipmentInput[] = seedRows.map((row) => ({
  shipmentId: row[0] as string,
  shipperName: row[1] as string,
  carrierName: row[2] as string,
  pickupLocation: row[3] as string,
  deliveryLocation: row[4] as string,
  trackingDate: row[5] as string,
  rate: row[6] as number,
  cargo: row[7] as string,
  driver: row[8] as string,
  status: row[9] as string,
  eta: row[10] as string,
  priority: row[11] as string,
  currentLocation: row[12] as string,
  progress: row[13] as number,
  description: row[14] as string,
}))

function seed() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
  if (userCount.count === 0) {
    const insertUser = db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    )
    insertUser.run('Avery Stone', 'admin@northstar.test', hashPassword('Admin123!'), 'ADMIN')
    insertUser.run('Jordan Lee', 'employee@northstar.test', hashPassword('Employee123!'), 'EMPLOYEE')
  }

  const shipmentCount = db.prepare('SELECT COUNT(*) AS count FROM shipments').get() as { count: number }
  if (shipmentCount.count === 0) {
    const insert = db.prepare(`
      INSERT INTO shipments (
        shipment_id, shipper_name, carrier_name, pickup_location, delivery_location,
        tracking_date, rate, cargo, driver, status, eta, priority, current_location,
        progress, description, flagged, created_at, updated_at
      ) VALUES (
        @shipmentId, @shipperName, @carrierName, @pickupLocation, @deliveryLocation,
        @trackingDate, @rate, @cargo, @driver, @status, @eta, @priority, @currentLocation,
        @progress, @description, 0, @now, @now
      )
    `)
    const insertMany = db.transaction((shipments: ShipmentInput[]) => {
      for (const shipment of shipments) insert.run({ ...shipment, now: new Date().toISOString() })
    })
    insertMany(seedShipments)
  }
}

seed()

const shipmentSelect = `
  id,
  shipment_id AS shipmentId,
  shipper_name AS shipperName,
  carrier_name AS carrierName,
  pickup_location AS pickupLocation,
  delivery_location AS deliveryLocation,
  tracking_date AS trackingDate,
  rate,
  cargo,
  driver,
  status,
  eta,
  priority,
  current_location AS currentLocation,
  progress,
  description,
  flagged,
  created_at AS createdAt,
  updated_at AS updatedAt
`

export function findUserByEmail(email: string) {
  return db
    .prepare(
      'SELECT id, name, email, password_hash AS passwordHash, role FROM users WHERE lower(email) = lower(?)',
    )
    .get(email) as (AuthUser & { passwordHash: string; role: Role }) | undefined
}

export function findUserById(id: number): AuthUser | undefined {
  return db
    .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
    .get(id) as AuthUser | undefined
}

export function listUsers(): AuthUser[] {
  return db
    .prepare('SELECT id, name, email, role FROM users ORDER BY role, name')
    .all() as AuthUser[]
}

export function updateUserRole(id: number, role: Role): AuthUser {
  const existing = findUserById(id)
  if (!existing) throw new Error('User not found')

  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id)
  return findUserById(id)!
}

export function createUser(input: {
  name: string
  email: string
  password: string
  role: Role
}): AuthUser {
  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  if (name.length < 2) throw new Error('Employee name must contain at least 2 characters')
  if (!email.includes('@')) throw new Error('A valid employee email is required')
  if (input.password.length < 8) throw new Error('Temporary password must contain at least 8 characters')
  if (findUserByEmail(email)) throw new Error('An account with this email already exists')

  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name, email, hashPassword(input.password), input.role)

  return {
    id: Number(result.lastInsertRowid),
    name,
    email,
    role: input.role,
  }
}

export function getShipment(id: number): Shipment | undefined {
  const row = db.prepare(`SELECT ${shipmentSelect} FROM shipments WHERE id = ?`).get(id) as
    | Shipment
    | undefined
  return row ? { ...row, flagged: Boolean(row.flagged) } : undefined
}

export function listShipments(
  filter: ShipmentFilter = {},
  sort: ShipmentSort = {},
  pagination: PageInput = {},
) {
  const where: string[] = []
  const params: Record<string, unknown> = {}

  if (filter.search?.trim()) {
    where.push(`(
      shipment_id LIKE @search OR shipper_name LIKE @search OR carrier_name LIKE @search
      OR pickup_location LIKE @search OR delivery_location LIKE @search OR cargo LIKE @search
    )`)
    params.search = `%${filter.search.trim()}%`
  }
  if (filter.status) {
    where.push('status = @status')
    params.status = filter.status
  }
  if (filter.priority) {
    where.push('priority = @priority')
    params.priority = filter.priority
  }
  if (filter.flagged !== null && filter.flagged !== undefined) {
    where.push('flagged = @flagged')
    params.flagged = filter.flagged ? 1 : 0
  }

  const sortColumns: Record<string, string> = {
    TRACKING_DATE: 'tracking_date',
    SHIPMENT_ID: 'shipment_id',
    RATE: 'rate',
    PRIORITY: 'priority',
    STATUS: 'status',
    PROGRESS: 'progress',
  }
  const sortColumn = sortColumns[sort.field ?? 'TRACKING_DATE'] ?? 'tracking_date'
  const direction = sort.direction === 'ASC' ? 'ASC' : 'DESC'
  const pageSize = Math.min(Math.max(pagination.pageSize ?? 10, 1), 50)
  const page = Math.max(pagination.page ?? 1, 1)
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

  const total = (
    db.prepare(`SELECT COUNT(*) AS count FROM shipments ${whereSql}`).get(params) as {
      count: number
    }
  ).count

  const rows = db
    .prepare(
      `SELECT ${shipmentSelect} FROM shipments ${whereSql}
       ORDER BY ${sortColumn} ${direction}, id DESC LIMIT @limit OFFSET @offset`,
    )
    .all({ ...params, limit: pageSize, offset: (page - 1) * pageSize }) as Shipment[]

  return {
    items: rows.map((row) => ({ ...row, flagged: Boolean(row.flagged) })),
    pageInfo: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      hasNextPage: page * pageSize < total,
      hasPreviousPage: page > 1,
    },
  }
}

export function createShipment(input: ShipmentInput): Shipment {
  const duplicate = db
    .prepare('SELECT id FROM shipments WHERE lower(shipment_id) = lower(?)')
    .get(input.shipmentId) as { id: number } | undefined
  if (duplicate) {
    throw new Error(`Shipment ID ${input.shipmentId} already exists. Enter a unique shipment ID.`)
  }

  const now = new Date().toISOString()
  const result = db
    .prepare(`
      INSERT INTO shipments (
        shipment_id, shipper_name, carrier_name, pickup_location, delivery_location,
        tracking_date, rate, cargo, driver, status, eta, priority, current_location,
        progress, description, flagged, created_at, updated_at
      ) VALUES (
        @shipmentId, @shipperName, @carrierName, @pickupLocation, @deliveryLocation,
        @trackingDate, @rate, @cargo, @driver, @status, @eta, @priority, @currentLocation,
        @progress, @description, 0, @now, @now
      )
    `)
    .run({ ...input, now })
  return getShipment(Number(result.lastInsertRowid))!
}

export function updateShipment(id: number, input: Partial<ShipmentInput>): Shipment {
  const existing = getShipment(id)
  if (!existing) throw new Error('Shipment not found')

  const next = { ...existing, ...input, updatedAt: new Date().toISOString() }
  const duplicate = db
    .prepare('SELECT id FROM shipments WHERE lower(shipment_id) = lower(?) AND id != ?')
    .get(next.shipmentId, id) as { id: number } | undefined
  if (duplicate) {
    throw new Error(`Shipment ID ${next.shipmentId} already exists. Enter a unique shipment ID.`)
  }

  db.prepare(`
    UPDATE shipments SET
      shipment_id = @shipmentId, shipper_name = @shipperName, carrier_name = @carrierName,
      pickup_location = @pickupLocation, delivery_location = @deliveryLocation,
      tracking_date = @trackingDate, rate = @rate, cargo = @cargo, driver = @driver,
      status = @status, eta = @eta, priority = @priority, current_location = @currentLocation,
      progress = @progress, description = @description, updated_at = @updatedAt
    WHERE id = @id
  `).run(next)
  return getShipment(id)!
}

export function toggleShipmentFlag(id: number): Shipment {
  if (!getShipment(id)) throw new Error('Shipment not found')
  db.prepare(
    'UPDATE shipments SET flagged = CASE flagged WHEN 1 THEN 0 ELSE 1 END, updated_at = ? WHERE id = ?',
  ).run(new Date().toISOString(), id)
  return getShipment(id)!
}

export function removeShipment(id: number): boolean {
  return db.prepare('DELETE FROM shipments WHERE id = ?').run(id).changes > 0
}
