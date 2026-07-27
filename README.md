# Northstar Transportation Management System

Northstar TMS is an examination-ready proof of concept for managing shipment operations. It combines a React command center with a persistent Node.js GraphQL API, filtered and paginated shipment queries, protected mutations, and role-based access.

## Examination requirements

- React, TypeScript, semantic HTML, and responsive CSS
- Hamburger navigation with a single submenu level
- Compact horizontal navigation
- Shipment grid with exactly ten columns
- Essential-field tile view with per-record actions
- Full-record detail panel and return to the previous view
- Persistent GraphQL shipment data
- Optional filters, server-side sorting, and server-side pagination
- Single-shipment query and add, update, flag, and delete mutations
- JWT authentication with `ADMIN` and `EMPLOYEE` roles
- Admin-only employee provisioning through the UI and GraphQL
- Indexed query fields, capped page size, SQLite WAL mode, loading/error/empty states

## Technology

| Layer | Stack |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, CSS, Tabler Icons |
| API | Node.js, Express, GraphQL Yoga, TypeScript |
| Data | SQLite through better-sqlite3 |
| Security | JWT, bcrypt, resolver-level role checks |

SQLite keeps the assessment self-contained. The repository layer is isolated in `backend/src/db.ts`, so a production PostgreSQL adapter can replace it without changing the GraphQL contract.

## Local setup

Requirements: Node.js 22 or newer and npm.

```bash
npm run install:all
```

Copy `backend/.env.example` to `backend/.env` and replace `JWT_SECRET` for any non-local environment.

Start the API:

```bash
npm run dev:api
```

In a second terminal, start React:

```bash
npm run dev:web
```

Open `http://localhost:5173`. GraphiQL is available at `http://localhost:8089/graphql` outside production.

## Demonstration accounts

| Role | Email | Password | Permissions |
| --- | --- | --- | --- |
| Admin | `admin@northstar.test` | `Admin123!` | Read, add, edit, flag, delete |
| Employee | `employee@northstar.test` | `Employee123!` | Read and flag |

These are assessment-only credentials. Replace seeded accounts before a public production launch.

## Important GraphQL operations

```graphql
query ShipmentBoard {
  shipments(
    filter: { status: IN_TRANSIT, priority: HIGH }
    sort: { field: TRACKING_DATE, direction: DESC }
    pagination: { page: 1, pageSize: 10 }
  ) {
    items {
      id
      shipmentId
      shipperName
      carrierName
      pickupLocation
      deliveryLocation
      trackingDate
      rate
    }
    pageInfo {
      page
      total
      totalPages
    }
  }
}
```

The schema also exposes `shipment(id)`, `addShipment`, `updateShipment`, `flagShipment`, `deleteShipment`, `users`, and `addEmployee`.

## Adding employees

The intended production flow is:

1. An administrator signs in.
2. Open **Team access** in the left navigation.
3. Select **Add employee**.
4. Enter the employee's name, work email, temporary password, and role.
5. Submit the form. The admin-only `addEmployee` GraphQL mutation validates the input, hashes the password with bcrypt, and stores the user.
6. Give the temporary credentials to the employee through a secure channel.
7. The employee signs in and receives the restricted employee interface.

Employees can read shipment data and flag records for review. They cannot view Team Access or create, edit, or delete shipments. These rules are enforced both in React and in GraphQL resolvers.

Admins can also promote or demote another user from the role selector in Team Access. An administrator cannot change their own role, which prevents accidentally removing the only active administrative session. Authentication context reloads the user's current role from the database on every request, so permission changes apply immediately even when the affected user already has a JWT.

Example mutation:

```graphql
mutation AddEmployee {
  addEmployee(
    input: {
      name: "Taylor Morgan"
      email: "taylor.morgan@northstar.test"
      password: "Temporary123!"
      role: EMPLOYEE
    }
  ) {
    id
    name
    email
    role
  }
}
```

Role update:

```graphql
mutation PromoteEmployee {
  updateUserRole(id: 3, role: ADMIN) {
    id
    name
    role
  }
}
```

## Verification

```bash
npm run typecheck
npm test
npm run build
```

Manual examination flow:

1. Sign in as admin.
2. Briefly open Overview, Route Planning, Facilities, Partners, and Team Access to show that every visible destination is functional.
3. Expand Shipments or Partners in the horizontal menu and verify only one submenu level.
4. Select Active Loads and Priority Queue to demonstrate GraphQL-backed preset filters.
5. Use grid and tile view controls.
6. Filter and sort the shipment list, then move between pages.
7. Open a record and verify all stored fields are displayed.
8. Return to the same list view.
9. Add, edit, flag, and delete a shipment.
10. Open Team Access and create a temporary employee account.
11. Sign out and use that new employee account.
12. Show that Team Access and admin shipment actions are hidden.
13. Attempt a protected mutation in GraphiQL, if requested, to demonstrate that the backend also rejects it.

## Suggested examiner presentation

Keep the walkthrough focused and complete it in about eight minutes:

1. **Architecture, 45 seconds:** React client, Node.js GraphQL Yoga API, persistent indexed SQLite repository, JWT and bcrypt.
2. **Navigation, 45 seconds:** hamburger navigation, horizontal navigation, one-level submenus, and functional operational pages.
3. **Shipment views, 2 minutes:** exact ten-column grid, essential-field tiles, action menu, complete detail view, and back navigation.
4. **GraphQL, 90 seconds:** filtering, sorting, pagination, single-record query, and add/update mutations.
5. **Role security, 2 minutes:** create an employee in Team Access, log in as that employee, and compare the permitted controls.
6. **Quality, 45 seconds:** responsive layout, loading/error/empty states, database indexes, capped page sizes, tests, and production build.
7. **Handoff, 15 seconds:** provide the public application URL and GitHub URL.

## Performance and security considerations

- Database indexes cover status, priority, tracking date, and flagged filters.
- Pagination is executed in SQL and page size is capped at 50.
- Queries select explicit columns rather than `SELECT *`.
- SQLite WAL mode permits concurrent readers during writes.
- Passwords are bcrypt hashes and JWTs expire after eight hours.
- Authorization is enforced in GraphQL resolvers, not only in the UI.
- CORS uses an allowlist configured through `CORS_ORIGIN`.
- Production GraphQL errors are masked and GraphiQL is disabled.
- The API disables the Express technology header.

For higher-volume production usage, migrate the repository to PostgreSQL, add rate limiting, use managed secret storage, introduce refresh tokens, and add query-complexity limits and observability.

## Deployment checklist

1. Publish the repository without access restrictions.
2. Deploy the backend with a persistent volume and set `JWT_SECRET`, `CORS_ORIGIN`, and `DATABASE_PATH`.
3. Deploy `frontend/dist` to a static host.
4. Set `VITE_GRAPHQL_URL` to the public API URL before building the frontend.
5. Verify both reviewer accounts against the public URL.
6. Submit the live application URL and GitHub repository URL.

The final live URL cannot be created from source code alone; it requires the chosen hosting account and public repository destination.
