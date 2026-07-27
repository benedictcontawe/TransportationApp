import type { Role, User } from './types'

export type AppPage = 'overview' | 'shipments' | 'routes' | 'facilities' | 'partners' | 'team'
export type AppPermission =
  | 'shipments:read'
  | 'shipments:flag'
  | 'shipments:manage'
  | 'users:manage'

const rolePermissions: Record<Role, ReadonlySet<AppPermission>> = {
  ADMIN: new Set(['shipments:read', 'shipments:flag', 'shipments:manage', 'users:manage']),
  EMPLOYEE: new Set(['shipments:read', 'shipments:flag']),
}

const pagePermissions: Record<AppPage, AppPermission> = {
  overview: 'shipments:read',
  shipments: 'shipments:read',
  routes: 'shipments:read',
  facilities: 'shipments:read',
  partners: 'shipments:read',
  team: 'users:manage',
}

export function hasPermission(user: User | null, permission: AppPermission) {
  return Boolean(user && rolePermissions[user.role].has(permission))
}

export function canAccessPage(user: User | null, page: AppPage) {
  return hasPermission(user, pagePermissions[page])
}
