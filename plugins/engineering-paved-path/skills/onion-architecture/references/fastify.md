# Fastify: the presentation ring

Fastify is a **delivery mechanism**. Everything it gives you (`request`, `reply`, hooks,
decorators, plugins) stays in the routes and the app setup. Nothing below a route knows
it's running behind HTTP. That way the same service can run from a job, a CLI or a test.

## A route does exactly four things

```ts
// src/modules/orders/routes.ts
app.post('/orders', { schema: { body: CreateOrderBody } }, async (req) => {
  const { accountId } = await getContext(req);              // 1. auth/context
  const body = req.body;                                    // 2. already parsed by the type provider
  const order = await service.create(accountId, body);      // 3. one service call
  return order;                                             // 4. contract type out
});
```

- ✅ Request schemas (`body`, `params`, `querystring`) are declared on the route, for example Zod
  objects with `fastify-type-provider-zod`. Reuse shared schemas and contract enums.
- ✅ Declare a `response` schema for anything a client depends on. It acts as the output
  boundary: it strips fields you didn't mean to leak (row internals, secrets).
- ✅ Instantiate the module's service once per plugin and not per request.
- ❌ ORM operators, table definitions or the database client in a route. Move the query to the
  repository and the decision to the service.
- ❌ Business `if`s in the handler, for example "if the account is disabled then …". The service owns that.
- ❌ Calling another module's service or repository from a route. Go through the composition root.

## Errors

- The service throws application errors (`NotFoundError`, `ValidationError`, …). The global error
  handler maps them to HTTP. Don't write `reply.status(404).send(...)` by hand in each route.
- Adapters translate vendor errors into application errors **inside the adapter**, so the core
  never sees a vendor error type.
- If the schema library can be loaded twice (monorepo, linked packages), match its error by shape
  instead of `instanceof`.

## Plugins and encapsulation

- One module is one Fastify plugin. Register it the way the project already does: a static list or autoload.
- Use plugin encapsulation for **cross-cutting HTTP concerns** (CORS, helmet, rate limit), not as
  a DI system for business objects. Business wiring stays in the composition root.
- Decorate the app with the container at most. Don't decorate individual services or repositories.

## SSE / streaming

Routes subscribe to an event bus and forward events. The service publishes **domain events**
(order created, run started) to the bus port. It never writes to the socket.

See also: `fastify-best-practices` skill for hooks, serialization and logging.
