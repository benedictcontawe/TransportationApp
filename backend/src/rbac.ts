import { requireUser, type AuthUser, type Role } from './auth.js'

export type Permission =
  | 'session:read'
  | 'shipments:read'
  | 'shipments:flag'
  | 'shipments:manage'
  | 'users:manage'

const rolePermissions: Record<Role, ReadonlySet<Permission>> = {
  ADMIN: new Set([
    'session:read',
    'shipments:read',
    'shipments:flag',
    'shipments:manage',
    'users:manage',
  ]),
  EMPLOYEE: new Set([
    'session:read',
    'shipments:read',
    'shipments:flag',
  ]),
}

export function requirePermission(user: AuthUser | null, permission: Permission) {
  const authenticated = requireUser(user)
  if (!rolePermissions[authenticated.role].has(permission)) {
    throw new Error('You do not have permission to perform this action')
  }
  return authenticated
}
