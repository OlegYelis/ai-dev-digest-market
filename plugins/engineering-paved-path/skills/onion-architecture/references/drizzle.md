# Drizzle + Postgres: the persistence adapter

A repository is the **only** place in a module that knows tables exist. Everything inward speaks
in contract types (or plain input interfaces declared in the repository).

## Rules

- ✅ `drizzle-orm` operators, the schema, the database client and row types are imported only in
  repositories, the `db/` folder and platform infrastructure.
- ✅ Repository methods are **intention-revealing** (`listActive(accountId)`,
  `saveSnapshot(order, version)`) and not generic (`find(where)`). Don't hand query builders to callers.
- ✅ **Tenant scoping lives in the repository.** In a multi-tenant app every query takes the tenant
  id and filters on it, so a service can't forget.
- ✅ Map rows → contract types at the edge of the repository, or in the module's helpers
  (`toOrderDto`). A row type may stay inside its module, but never reaches a route, another module
  or the domain.
- ✅ **Transactions stay inside one repository method.** If a use case must write atomically
  across tables, add a repository method that opens `db.transaction(async (tx) => …)` and does all
  the writes. Don't pass `tx` through the service.
- ✅ Upserts, conflict handling (`onConflictDoUpdate`) and vector queries are repository concerns.
- ❌ A service importing a row type, or the schema for a column enum. Declare the enum as a
  contract and let the schema use it, not the other way round.
- ❌ `db.select(...)` in a service, helper or route.
- ❌ Business rules in SQL-building code. Example: "an order can be refunded if paid AND younger
  than 30 days" belongs in a helper or the service. The repository filters by the columns it's told.

## Cross-module data

Need customers inside `orders`? Get the customers repository or facade from the container. Don't
import another module's repository file.

## Schema and migrations

- Generate migrations with the project's command (usually `drizzle-kit generate`). Don't hand-edit
  generated files.
- A new column that the API exposes also needs a contract field.

## Testing

- Repositories: integration tests against a real Postgres. Don't mock Drizzle.
- Services: unit tests with a fake repository object of the same shape. No Docker.

See also: `drizzle-orm-patterns` and `postgresql-table-design` skills.
