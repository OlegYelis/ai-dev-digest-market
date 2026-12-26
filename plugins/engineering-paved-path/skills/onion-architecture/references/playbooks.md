# Playbooks

Paths are the example layout from [SKILL.md](../SKILL.md). Work **inside-out** in each playbook and
finish with the project's import check, if it has one.

## New module `modules/<m>/`

1. Contracts: schemas for the module's data shapes, where the project keeps contracts.
2. Tables in the database schema → generate and run the migration with the project's commands.
3. Repository: queries, tenant-scoped if the app is, intention-revealing methods.
4. Helpers (row → contract mappers, pure rules) and constants.
5. Service: use cases only, throwing application errors. Dependencies come through the constructor.
6. Routes: request and response schemas, one service call per handler.
7. Register the module the way its neighbours are registered.
8. Tests: service with fakes, repository against a real database.

## New endpoint on an existing module

Route schema → service method → (repository method if new data) → contract change if the response
shape changes. If the handler needs data from another module, go through the container.

## New external integration (payments, email, an LLM vendor, …)

1. Port interface in the inner ring, using contract types only.
2. An adapter implements it. SDK, retries, error mapping and response parsing all go here.
3. A fake for tests.
4. Container: lazy getter typed as the port, plus an override slot. Credentials are resolved here.
5. The service uses the port. Domain code gets it as an injected argument if it needs it.

## Moving a query out of a route

1. Cut the query from the route into a named method on the module's repository.
2. Add a service method that calls it (plus any `if`s that were in the handler).
3. The route calls the service. Remove the ORM and schema imports.
4. Run the import check. If the project keeps a list of known violations, shrink it in the same change.

## Review checklist for a backend change

- [ ] The import check passes, and its list of known violations did not grow.
- [ ] No vendor SDK type or database row in a contract, port, service signature or route response.
- [ ] Every new input is parsed once, at its edge.
- [ ] A new adapter has a port, a fake and wiring in the container.
- [ ] Contract changes are in every copy, if the project keeps copies.
