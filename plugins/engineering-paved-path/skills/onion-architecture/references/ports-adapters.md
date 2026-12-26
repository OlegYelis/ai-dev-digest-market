# Ports, adapters and the DI container

## Ports

A port is a TS interface owned by the **inner** ring that describes what the core needs, in
domain terms:

```ts
// src/ports/llm.ts
export interface LLMProvider {
  complete(req: CompletionRequest): Promise<CompletionResult>;
  completeStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>>;
}
```

- ✅ Signatures use contract types and primitives only. No vendor SDK types.
- ✅ Name ports after the capability (`PaymentGateway`, `SearchIndex`, `Mailer`), not after the vendor.
- ✅ Keep them small: add a method when a use case needs it, not "for completeness".
- A port used by one module may live next to that module, but it must import nothing from outer rings.

## Adapters

`src/adapters/<capability>/<vendor>.ts` implements a port:

- ✅ All SDK calls, retries, vendor error → application error, and response → contract mapping
  happen here.
- ✅ Each port has a fake for tests and local development. Add one when you add a port.
- ✅ Credentials come in through the constructor, resolved by the composition root. Adapters never
  read `process.env` themselves.
- ❌ Adapters importing from modules. If an adapter needs a module constant, move the constant
  inward or pass it through the constructor.
- ❌ Pure parsing or transform logic hiding in an adapter folder and imported by services. Pure
  means domain, so move it inward.

## The container is the composition root

One file is the **only** place that imports concrete adapters and cross-module repositories.

- ✅ New adapter: add a lazy getter (`get mailer()`) that returns `overrides.mailer ?? new SmtpMailer(...)`,
  and add `mailer?: Mailer` to the overrides so tests can inject a fake.
- ✅ Getter return types are the **port** (`Mailer`), not the class (`SmtpMailer`).
- ✅ Services receive the container, or only the ports they need, in the constructor.
- ❌ `new SmtpMailer()` anywhere outside the container.
- ❌ Importing the container as a global value from modules. Pass it in.

## Testing per ring

| Ring | Test type | Fakes |
|---|---|---|
| domain, helpers | unit, pure, no setup | injected ports only |
| service | unit | container with overrides, or a hand-written fake repository |
| repository | integration | none: a real database (for example Testcontainers) |
| adapter | unit with recorded responses, or integration against a sandbox | none |
| route | in-process HTTP call (`app.inject()` in Fastify) | fakes for all ports |
