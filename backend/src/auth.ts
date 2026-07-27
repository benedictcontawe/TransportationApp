import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

export type Role = 'ADMIN' | 'EMPLOYEE'

export type AuthUser = {
  id: number
  name: string
  email: string
  role: Role
}

type TokenPayload = AuthUser & {
  iat: number
  exp: number
}

const secret = process.env.JWT_SECRET ?? 'development-only-change-me'

export function hashPassword(password: string) {
  return bcrypt.hashSync(password, 10)
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compareSync(password, hash)
}

export function signToken(user: AuthUser) {
  return jwt.sign(user, secret, { expiresIn: '8h' })
}

export function readUser(authorization?: string | null): AuthUser | null {
  if (!authorization?.startsWith('Bearer ')) return null

  try {
    const payload = jwt.verify(authorization.slice(7), secret) as TokenPayload
    return {
      id: payload.id,
      name: payload.name,
      email: payload.email,
      role: payload.role,
    }
  } catch {
    return null
  }
}

export function requireUser(user: AuthUser | null): AuthUser {
  if (!user) throw new Error('Authentication required')
  return user
}

export function requireAdmin(user: AuthUser | null): AuthUser {
  const authenticated = requireUser(user)
  if (authenticated.role !== 'ADMIN') throw new Error('Admin access required')
  return authenticated
}
