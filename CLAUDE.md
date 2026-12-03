# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm start                      # ng serve → http://localhost:4200
npm run build                  # production build → dist/ecommerce-app
npm test                       # Jest, single run
npm run test:watch
npm run test:coverage          # writes /coverage

npx jest src/app/store/cart/cart.state.spec.ts           # one file
npx jest src/app/store/cart -t "merges quantities"       # by test name
npx tsc -p tsconfig.spec.json --noEmit                   # type-check specs (tsconfig has isolatedModules, so Jest may not report type errors)
npx prettier --write "src/**/*.{ts,html,scss}"           # formatting (no linter configured)
```

Tests run on **Jest** (`jest-preset-angular`), not the CLI's default Vitest. `ng test` does not work — the `test` target was removed from `angular.json`. The README still describes Vitest/`ng test`; it is outdated.

## Stack

Angular 22 (standalone components, **zoneless**, signals), NGXS 22 for state, TypeScript 6, SCSS. Products come from `https://dummyjson.com/products` (first 30 items only; no pagination).

## Architecture

### State lives in NGXS; components only dispatch and select

`provideStore([ProductsState, CartState], …)` in `src/app/app.config.ts` registers two slices:

- `products` (`store/products/`) — `items`, `loading`, `error`, `searchQuery`. `LoadProducts` returns the `ProductService` observable from the action handler so NGXS tracks completion; errors are caught and stored as a message. Search is client-side: `SetProductSearch` stores the query and the `filteredItems` selector derives the visible list (case-insensitive title match). `items` is never mutated by search.
- `cart` (`store/cart/`) — `items: CartItem[]`. Actions: `AddToCart(product, qty)` (merges with existing line), `UpdateCartQuantity` (qty < 1 removes the line), `RemoveFromCart`, `ClearCart`. Totals are **selectors, not stored fields**: `totalQuantity`, `grandTotal` (summed in integer cents to avoid float drift).

Conventions to keep:
- Components read via `store.selectSignal(State.selector)` and write via `store.dispatch(new Action(...))`; they never hold copies of shared data.
- State updates are immutable (`patchState` with new arrays/objects) — a spec asserts this.
- Purely local UI state stays in component signals, not the store: flyout open/closed is a signal in `App`; the per-card quantity stepper is a signal in `ProductCard`.
- Redux DevTools is enabled via `withNgxsReduxDevtoolsPlugin()`; unhandled actions warn in dev.

### UI composition

- `App` shell = `Header` + `<router-outlet>` + `CartFlyout`. The header's `cartClick` output opens the flyout; the flyout closes on backdrop click, ✕, or Escape (host listener) and uses `inert` when hidden.
- Routes (lazy `loadComponent`): `''` → `ProductList`, `'cart'` → `CartPage`.
- `CartItems` is the single cart line-item list + grand total, reused by **both** `CartFlyout` and `CartPage` — change cart rendering there, not in two places.
- `ProductCard`: quantity starts at **0**; Add and − are disabled at 0; after adding, quantity resets to 0 and an "Added ✓" label shows for 1.2 s via a `setTimeout`.
- `ProductList.ngOnInit` only dispatches `LoadProducts` when the store is empty, so returning from `/cart` doesn't refetch.

### Currency / locale

`LOCALE_ID = 'en-IN'` and `DEFAULT_CURRENCY_CODE = 'INR'` are set globally in `app.config.ts` (with `registerLocaleData(localeEnIn)`), so a bare `| currency` pipe renders `₹` with Indian digit grouping. API prices are USD values displayed as-is — no conversion.

### Styling

Design tokens are CSS custom properties in `src/styles.scss` (`--accent`, `--border`, `--muted`, …). The shared `.stepper` (− / qty / +) and `.visually-hidden` classes are global there. Component styles have a production budget of 4 kB warning / 8 kB error (`angular.json`), so keep shared styles global.

## CI/CD

`.github/workflows/ci-cd.yml`: the `ci` job (prettier check → tsc app+spec → `jest --ci --coverage` → build) runs on every PR/push. The `deploy` job runs on `main` only, in the `production` GitHub environment, and uses AWS OIDC. It reads `vars.*` and does an ordered `s3 sync` (hashed assets cached as immutable first, then index.html with no-cache, then `--delete`) followed by a CloudFront `/*` invalidation. The infrastructure is `infra/static-site.yaml` (CloudFormation: private S3 + CloudFront OAC with 403/404→index.html SPA fallback, plus the OIDC deploy role). The deploy role's trust is pinned to `repo:<org>/<repo>:environment:production`, so renaming the environment breaks deploys. Setup steps are in `docs/DEPLOYMENT.md`. Anything that fails the prettier or tsc checks locally fails CI.

## Testing notes

- `setup-jest.ts` uses `setupZonelessTestEnv()` — tests run zoneless like the app. Use `await fixture.whenStable()` after interactions.
- **With `jest.useFakeTimers()`, `whenStable()` hangs** (the zoneless scheduler relies on timers). In those tests call `fixture.detectChanges()` manually instead (see the "Added ✓" test in `product-card.spec.ts`).
- State specs use `provideStore([SomeState])` + `store.selectSnapshot(...)`; HTTP is mocked by providing a fake `ProductService` (`{ getProducts: jest.fn() }`) rather than `HttpTestingController`.
- `jest.config.js` sets `clearMocks` and `restoreMocks`, so spies reset between tests.
