# POSAPT Retail Admin UAT QA

Playwright API and UI coverage plus a manual QA plan for the POSAPT Retail Admin UAT environment.

## Data policy

- Existing UAT records are read-only across every module.
- Automation does not modify existing business, customer, supplier, promotion, stock, payroll, payment, or other non-product records.
- Product create/update/delete is disabled by default. It can run only through the product lifecycle suite after its routes and request payloads have been confirmed.
- Registration positive-flow testing is separately disabled by default. If explicitly enabled, it creates one new persistent UAT business from an approved unused test email and dedicated disposable registration details.
- Product cleanup uses only IDs returned by that run's own create request. It never searches for or deletes pre-existing products.
- Login requests used to establish a test session are authentication bootstrap, not business-data mutations.

## Requirements and setup

- Node.js 20 LTS or newer recommended
- Approved POSAPT UAT account and network access
- Confirmed API authentication method

```powershell
cd D:\retail-admin-tests\retail-admin-tests
npm install
npx playwright install chromium
Copy-Item .env.example .env
```

Fill `.env` with UAT credentials locally. Never commit `.env`, share tokens, or use production credentials or URLs. If UAT uses OTP, run `npm run auth:manual` and finish login in the opened browser.

## Safe checks

```powershell
npm run check
npm run test:api
npm run test:smoke
npm run test:auth
npm run test:financial
npm test
```

`npm test` runs type checks, GET-based API coverage, desktop/mobile UI smoke, responsive checks, accessibility checks, mutation-gate checks, and financial reference arithmetic. API 401/403 means the test authentication needs attention; it does not prove an endpoint is broken. The API preflight reports unreachable UAT separately from endpoint results.

Other focused commands include `npm run test:ui`, `npm run test:responsive`, `npm run test:a11y`, `npm run test:desktop`, and `npm run test:mobile`.

Login uses `USER_EMAIL` and `USER_PASSWORD` from `.env` automatically. The browser setup reuses `.auth/user.json` while fresh, or performs a new sign-in and uses `OTP_CODE` if prompted. Run `npm run auth:fresh` to force a new automatic UI login. Login API tests cover valid credentials, invalid credentials, missing fields and malformed email. Registration checks cover public form-data, email/verification/register validation, and visible field constraints. A full positive registration requires the separate opt-in below.

To run a successful API registration flow, configure `REG_EMAIL`, `REG_PASSWORD`, a valid unused `REG_ABN`, then set `ALLOW_REGISTRATION_FLOW=true` and run `npm run api:register`. The first run requests the emailed verification code; set `REG_CODE` and run the command again to complete registration and verify login. Each successful registration leaves a new business in UAT; use only a disposable approved registration account. `npm test` does not run this flow.

The 15 read-only API module suites are under `tests/modules/`. Run them together with `npm run test:modules` (or `npm run test:all-modules`), or run one at a time in order with `npm run test:00:environment:account`, `npm run test:01:business:locations`, through `npm run test:14:settings:tax:units:reporting`. These use GET requests only and do not modify UAT records.

## Product-only CRUD (disabled by default)

The exact product write schema and item route must be confirmed against UAT before enabling. In DevTools → Network, manually create a disposable UAT product and capture the request body, response ID, collection route, item route, and delete behavior. Then:

1. Add verified payloads as `config/product-create.payload.json` and `config/product-update.payload.json`.
2. Include a unique name marker such as `QA-AUTOMATION-${RUN_ID}` in the create payload.
3. Set `PRODUCT_COLLECTION_PATH`, `PRODUCT_ITEM_PATH` (with `{id}`), and `PRODUCT_ID_PATH` in `.env` to the confirmed API contract.
4. Set `ALLOW_PRODUCT_MUTATIONS=true` only for a disposable UAT tenant after reviewing cleanup and delete semantics.
5. Run `npm run test:products`.

The product runner verifies that both payloads and confirmed `/api/product` routes exist before it starts. It captures the response ID using `PRODUCT_ID_PATH`, then cleans up that exact created ID even if a later assertion fails. If create succeeds but the API does not return the configured ID, inspect UAT manually; no other record is searched or removed. No generic mutation flag exists, and non-product write tests remain disabled by policy.

## Reports and QA documents

```powershell
npm run report
```

Playwright reports, JUnit XML, traces, screenshots, and videos are written under `playwright-report/` and `test-results/`. See the combined [QA master plan and coverage](docs/QA-MASTER-PLAN.md) for the manual workflow, automation coverage, known gaps, and dated execution records.

## Limits

- API assertions reflect supplied routes and observations; verify them against the current UAT contract.
- UI login selectors may need adjustment to the current DOM.
- Financial checks are reference arithmetic only; they do not submit live transactions.
- Physical POS devices, payment flows, payroll exports, and printing require separate approved test setup.


## Read-only UAT execution (updated)

Run the consolidated Google Chrome suite with `npm run qa:chrome:all`. This performs the TypeScript check and then runs the configured `desktop-chrome` project; Playwright runs the `setup` dependency first.

The suite is read-only. It must not submit forms, create/update/delete business records, or send anonymous write requests. `npm run api:crud` and `npm run test:crud` are intentionally disabled. Product lifecycle tests remain separately guarded and are not part of the standard QA command.

The module route tests verify route accessibility, application rendering, JavaScript/page errors, server 5xx responses, and horizontal overflow. They do not claim to validate every field, business rule, or CRUD workflow. Expand those tests only after confirming the real UAT UI/API contract and while preserving the read-only policy.
