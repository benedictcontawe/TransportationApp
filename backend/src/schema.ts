import { createSchema } from 'graphql-yoga'
import {
  readUser,
  signToken,
  verifyPassword,
  type AuthUser,
} from './auth.js'
import { requirePermission, type Permission } from './rbac.js'
import {
  createUser,
  createShipment,
  findUserByEmail,
  findUserById,
  getShipment,
  listShipments,
  listUsers,
  removeShipment,
  toggleShipmentFlag,
  updateUserRole,
  updateShipment,
  type PageInput,
  type ShipmentFilter,
  type ShipmentInput,
  type ShipmentSort,
} from './db.js'

export type GraphQLContext = {
  user: AuthUser | null
}

export function createContext(request: Request): GraphQLContext {
  const tokenUser = readUser(request.headers.get('authorization'))
  return { user: tokenUser ? (findUserById(tokenUser.id) ?? null) : null }
}

type Resolver<TArgs, TResult> = (
  parent: unknown,
  args: TArgs,
  context: GraphQLContext,
) => TResult

function withPermission<TArgs, TResult>(
  permission: Permission,
  resolver: Resolver<TArgs, TResult>,
): Resolver<TArgs, TResult> {
  return (parent, args, context) => {
    requirePermission(context.user, permission)
    return resolver(parent, args, context)
  }
}

export const schema = createSchema<GraphQLContext>({
  typeDefs: /* GraphQL */ `
    enum Role {
      ADMIN
      EMPLOYEE
    }

    enum ShipmentStatus {
      READY
      IN_TRANSIT
      AT_HUB
      DELAYED
      DELIVERED
    }

    enum ShipmentPriority {
      LOW
      MEDIUM
      HIGH
      CRITICAL
    }

    enum ShipmentSortField {
      TRACKING_DATE
      SHIPMENT_ID
      RATE
      PRIORITY
      STATUS
      PROGRESS
    }

    enum SortDirection {
      ASC
      DESC
    }

    type User {
      id: ID!
      name: String!
      email: String!
      role: Role!
    }

    type AuthPayload {
      token: String!
      user: User!
    }

    type Shipment {
      id: ID!
      shipmentId: String!
      shipperName: String!
      carrierName: String!
      pickupLocation: String!
      deliveryLocation: String!
      trackingDate: String!
      rate: Float!
      cargo: String!
      driver: String!
      status: ShipmentStatus!
      eta: String!
      priority: ShipmentPriority!
      currentLocation: String!
      progress: Int!
      description: String!
      flagged: Boolean!
      createdAt: String!
      updatedAt: String!
    }

    type PageInfo {
      page: Int!
      pageSize: Int!
      total: Int!
      totalPages: Int!
      hasNextPage: Boolean!
      hasPreviousPage: Boolean!
    }

    type ShipmentConnection {
      items: [Shipment!]!
      pageInfo: PageInfo!
    }

    input ShipmentFilterInput {
      search: String
      status: ShipmentStatus
      priority: ShipmentPriority
      flagged: Boolean
    }

    input ShipmentSortInput {
      field: ShipmentSortField = TRACKING_DATE
      direction: SortDirection = DESC
    }

    input PaginationInput {
      page: Int = 1
      pageSize: Int = 10
    }

    input ShipmentInput {
      shipmentId: String!
      shipperName: String!
      carrierName: String!
      pickupLocation: String!
      deliveryLocation: String!
      trackingDate: String!
      rate: Float!
      cargo: String!
      driver: String!
      status: ShipmentStatus!
      eta: String!
      priority: ShipmentPriority!
      currentLocation: String!
      progress: Int!
      description: String!
    }

    input ShipmentUpdateInput {
      shipmentId: String
      shipperName: String
      carrierName: String
      pickupLocation: String
      deliveryLocation: String
      trackingDate: String
      rate: Float
      cargo: String
      driver: String
      status: ShipmentStatus
      eta: String
      priority: ShipmentPriority
      currentLocation: String
      progress: Int
      description: String
    }

    input EmployeeInput {
      name: String!
      email: String!
      password: String!
      role: Role = EMPLOYEE
    }

    type Query {
      me: User!
      users: [User!]!
      shipments(
        filter: ShipmentFilterInput
        sort: ShipmentSortInput
        pagination: PaginationInput
      ): ShipmentConnection!
      shipment(id: ID!): Shipment
    }

    type Mutation {
      login(email: String!, password: String!): AuthPayload!
      addEmployee(input: EmployeeInput!): User!
      updateUserRole(id: ID!, role: Role!): User!
      addShipment(input: ShipmentInput!): Shipment!
      updateShipment(id: ID!, input: ShipmentUpdateInput!): Shipment!
      flagShipment(id: ID!): Shipment!
      deleteShipment(id: ID!): Boolean!
    }
  `,
  resolvers: {
    Query: {
      me: withPermission('session:read', (_parent, _args, context) => context.user!),
      users: withPermission('users:manage', () => listUsers()),
      shipments: withPermission('shipments:read', (
        _parent,
        args: {
          filter?: ShipmentFilter
          sort?: ShipmentSort
          pagination?: PageInput
        },
      ) => {
        return listShipments(args.filter, args.sort, args.pagination)
      }),
      shipment: withPermission('shipments:read', (_parent, args: { id: string }) => getShipment(Number(args.id))),
    },
    Mutation: {
      login: (_parent, args: { email: string; password: string }) => {
        const user = findUserByEmail(args.email)
        if (!user || !verifyPassword(args.password, user.passwordHash)) {
          throw new Error('Invalid email or password')
        }
        const { passwordHash: _passwordHash, ...safeUser } = user
        return { token: signToken(safeUser), user: safeUser }
      },
      addEmployee: withPermission('users:manage', (
        _parent,
        args: { input: { name: string; email: string; password: string; role: 'ADMIN' | 'EMPLOYEE' } },
      ) => {
        return createUser(args.input)
      }),
      updateUserRole: withPermission('users:manage', (
        _parent,
        args: { id: string; role: 'ADMIN' | 'EMPLOYEE' },
        context,
      ) => {
        const admin = context.user!
        const targetId = Number(args.id)
        if (admin.id === targetId) {
          throw new Error('You cannot change your own role')
        }
        return updateUserRole(targetId, args.role)
      }),
      addShipment: withPermission('shipments:manage', (_parent, args: { input: ShipmentInput }) => createShipment(args.input)),
      updateShipment: withPermission('shipments:manage', (
        _parent,
        args: { id: string; input: Partial<ShipmentInput> },
      ) => {
        return updateShipment(Number(args.id), args.input)
      }),
      flagShipment: withPermission('shipments:flag', (_parent, args: { id: string }) => toggleShipmentFlag(Number(args.id))),
      deleteShipment: withPermission('shipments:manage', (_parent, args: { id: string }) => removeShipment(Number(args.id))),
    },
  },
})
