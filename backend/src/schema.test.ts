import assert from 'node:assert/strict'
import test from 'node:test'
import { hashPassword, readUser, signToken, verifyPassword } from './auth.js'
import { createShipment, getShipment, listShipments, listUsers } from './db.js'
import { requirePermission } from './rbac.js'
import { createContext } from './schema.js'

test('shipment repository supports filtering, sorting, and pagination', () => {
  const result = listShipments(
    { status: 'IN_TRANSIT' },
    { field: 'PROGRESS', direction: 'DESC' },
    { page: 1, pageSize: 2 },
  )

  assert.equal(result.items.length, 2)
  assert.ok(result.pageInfo.total >= 2)
  assert.ok(result.items[0]!.progress >= result.items[1]!.progress)
  assert.equal(getShipment(result.items[0]!.id)?.status, 'IN_TRANSIT')
})

test('JWT authentication preserves the user role', () => {
  const user = { id: 99, name: 'Test Admin', email: 'test@example.com', role: 'ADMIN' as const }
  const token = signToken(user)

  assert.deepEqual(readUser(`Bearer ${token}`), user)
  assert.equal(readUser('Bearer invalid-token'), null)
})

test('password hashes are verified securely', () => {
  const hash = hashPassword('correct-password')

  assert.equal(verifyPassword('correct-password', hash), true)
  assert.equal(verifyPassword('incorrect-password', hash), false)
})

test('seeded user directory contains both examination roles', () => {
  const roles = new Set(listUsers().map((user) => user.role))

  assert.equal(roles.has('ADMIN'), true)
  assert.equal(roles.has('EMPLOYEE'), true)
})

test('RBAC middleware blocks employee-only permission escalation', () => {
  const employee = { id: 100, name: 'Test Employee', email: 'employee@example.com', role: 'EMPLOYEE' as const }

  assert.equal(requirePermission(employee, 'shipments:read'), employee)
  assert.equal(requirePermission(employee, 'shipments:flag'), employee)
  assert.throws(
    () => requirePermission(employee, 'shipments:manage'),
    /do not have permission/,
  )
  assert.throws(
    () => requirePermission(employee, 'users:manage'),
    /do not have permission/,
  )
})

test('GraphQL context uses the current database role instead of a stale token role', () => {
  const employee = listUsers().find((user) => user.role === 'EMPLOYEE')
  assert.ok(employee)
  const staleAdminToken = signToken({ ...employee, role: 'ADMIN' })
  const context = createContext(new Request('http://localhost/graphql', {
    headers: { authorization: `Bearer ${staleAdminToken}` },
  }))

  assert.equal(context.user?.role, 'EMPLOYEE')
})

test('duplicate shipment IDs return a clear validation error', () => {
  const existing = listShipments({}, {}, { page: 1, pageSize: 1 }).items[0]
  assert.ok(existing)
  const { id: _id, flagged: _flagged, createdAt: _createdAt, updatedAt: _updatedAt, ...input } = existing

  assert.throws(
    () => createShipment(input),
    /already exists\. Enter a unique shipment ID\./,
  )
})
