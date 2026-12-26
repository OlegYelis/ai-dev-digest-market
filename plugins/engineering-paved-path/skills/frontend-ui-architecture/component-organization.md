# Component organization

The organizational angle: how a component is cut into files and which layer owns which logic.
For how to write the hooks and components themselves, see `react-best-practices`.

## Contents
- [Single responsibility as the splitting rule](#single-responsibility)
- [What goes where inside a component](#what-goes-where)
- [Composition over configuration](#composition)
- [Extracting hooks](#extracting-hooks)
- [Business-logic layers](#business-logic-layers)
- [Splitting a fat component — walkthrough](#walkthrough)
- [Worked placement decisions](#worked-placement-decisions)

## Single responsibility

Split when a file has more than one reason to change, not when it crosses a line count. Signals:

- Functions in the component body that don't use props or state → `helpers.ts`.
- Literals with meaning (`0.65`, `"OVERDUE"`, column widths, poll intervals) → `constants.ts`.
- Big or repeated `style={{…}}` blocks → `styles.ts`.
- A block of state + effects serving one sub-feature (polling, shortcuts, filters) → a hook, or a
  child component that owns that state.
- A visually distinct region with its own inputs (header, toolbar, row, drawer section) → a child
  in `_components/`.
- A `switch`/ternary over tabs or modes rendering large branches → one child per branch; the
  parent only picks.

## What goes where

| The code is… | File |
|---|---|
| JSX + event wiring | `<Name>.tsx` |
| Named value, threshold, map, option list | `constants.ts` |
| Pure function: filter, sort, derive, format, map domain → view data | `helpers.ts` |
| Style objects | `styles.ts` (`s`) |
| Non-trivial `useState`/`useEffect`/`useMemo` logic, or shared by 2+ children | `hooks/use<Thing>.ts` |
| Child rendered only by this component | `_components/<Child>/` |
| Fetching, mutations, query keys, polling | `src/lib/hooks/<domain>.ts` — never in the folder |
| User-visible text | `messages/en/<area>.json` |

## Composition

- Prefer children and small focused props over boolean flags that switch layouts
  (`<Panel toolbar={<OrdersToolbar …/>}>` over `<Panel showToolbar showFilters compact>`).
- A parent that only chooses between children is a good parent: it holds the state that decides,
  the children render.
- Children receive data and callbacks; they don't reach into the parent's internals or import
  the parent's hooks. Shared values flow down as props or come from the parent's `constants.ts`
  / `styles.ts` (`import { s } from "../../styles"` is fine for private children).
- Don't introduce container/presentational pairs just for the pattern — a custom hook gives the
  same separation without an extra component.

## Extracting hooks

Extract a hook when stateful logic has a name of its own ("selected row with keyboard
navigation", "filters synced to the URL") or is shared by siblings.

| Hook is about… | Lives in |
|---|---|
| server data (fetch, mutate, poll, invalidate) | `src/lib/hooks/<domain>.ts` |
| UI behaviour of one component | `<Component>/hooks/use<Thing>.ts` |
| UI behaviour shared by 2+ routes | the shared component's `hooks/` or `src/lib/` |
| app-wide context (theme, toast, current account) | `src/lib/<name>.tsx` provider + hook |

A hook returns what the component needs to render and handlers to call — not raw setters plus
instructions. Data derivations a hook does are still pure helpers it calls, so they stay testable.

## Business-logic layers

From most to least authoritative:

1. **Server** — source of truth for business rules: prices, permissions, what counts as overdue. If a rule decides *data*, it belongs there.
2. **`src/lib/hooks`** — server state on the client: fetching, caching, invalidation, polling.
   No UI decisions.
3. **Helpers** (component, route or `src/lib`) — pure client-side domain logic: derive view data
   from contract types. Deterministic, unit-tested.
4. **Components** — compose hooks and helpers, own UI-only state (open, selected, hovered),
   render. The body should read like a description of the screen.

When the client must mirror a server rule (e.g. "latest order per customer" so counts match the
server's totals), keep it in **one** helper, name it after the rule, and comment
which server code it mirrors. Two client copies of a rule is how numbers start to disagree.

UI state that should survive reload or be shareable (tab, filters) lives in URL search params,
read in `page.tsx` and passed down (for example `?tab=`).

## Walkthrough

Before: a 400-line `OrdersPanel.tsx` with an inline `fetch`, a sort comparator, a status color
map, a 30-line style block, a polling `useEffect`, and three tab branches in one return.

After:

```
_components/OrdersPanel/
├── OrdersPanel.tsx          ~80 lines: hooks + choose tab + compose children
├── index.ts
├── constants.ts           STATUS_COLOR, TABS
├── helpers.ts             sortOrders(), groupByStatus()     ← pure, tested
├── styles.ts              s = { … }
├── OrdersPanel.test.tsx
└── _components/
    ├── OrdersToolbar/
    ├── OrdersTimeline/
    └── OrdersTable/
```

plus `lib/hooks/orders.ts › useOrders(customerId)` with `refetchInterval` replacing the inline fetch
and polling effect — the data library (here React Query) owns polling.

Order — each step a behaviour-preserving diff with green tests:
1. helpers + constants (add tests for helpers);
2. styles;
3. one child per tab/region;
4. move fetching and polling into the `lib/hooks` hook.

## Worked placement decisions

- **"Copy invoice link" button on OrderCard.** URL building → a function in the one file that builds
  such links (`lib/invoice-urls.ts`). Button + handler stay in `OrderCard.tsx`; the label goes where
  the project keeps UI strings.
- **OrdersPanel and the customer list both need "latest order per customer".** One helper used by
  both routes, in the shared component that owns it (`components/order-summary/helpers.ts`),
  exported through its `index.ts`.
- **Delete an order.** `lib/hooks/orders.ts › useDeleteOrder(customerId)`: a mutation that calls the
  API client and invalidates `["orders", customerId]` on success. The component calls
  `deleteOrder.mutate(id)`.
- **A threshold OrdersPanel uses.** `OrdersPanel/constants.ts › LOW_STOCK_THRESHOLD`. If another
  route later needs it, promote it.
- **A helper only one settings tab uses.** That tab's own `helpers.ts` — not `lib/`, not the
  parent's `helpers.ts`.
- **An old fat `page.tsx` next to your change.** Don't copy its style into new code and don't
  refactor it as a side effect; mention it if it gets in the way.
