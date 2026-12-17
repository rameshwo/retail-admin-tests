# POSAPT Full Project QA Plan and Coverage

This document combines the manual execution plan, automation coverage map, known gaps, and dated execution records. Manual scenarios describe intended coverage; dated results state what was actually executed.

## Manual QA Plan (Senior + Junior QA)

### Scope and data rules
- One POSAPT Retail Admin UAT project; execute in business workflow order.
- Existing UAT data is read-only for every module except Products.
- Automation may create, update and delete only products created by that same test run. A separate opt-in registration flow may create one new business only for an approved disposable registration test account.
- Never clean up or mutate existing records. Never run against production.
- Financial reference tests are local calculations, not a claim that a live payment was processed.

### Roles
**Senior QA:** risk assessment, test strategy, API contract review, financial/stock reconciliation, role/permission testing, defect triage, regression sign-off.

**Junior QA:** execute steps, capture evidence, verify UI validations, record actual/expected results, retest defects.

### Execution order and test coverage

| Phase | Module / workflow | Manual test coverage | Priority |
|---|---|---|---|
| 0 | Environment & access | UAT URL, account access, browser compatibility, session timeout, logout, no production data | P0 |
| 1 | Business & locations | Business details, country/currency, industry, location list, location persistence, address consistency | P1 |
| 2 | Staff & roles | Admin/Manager/Cashier permissions, locked system roles, location scope, deactivate/reactivate | P0 |
| 3 | Product setup | Category/brand/tax/unit/barcode fields, required validation, create/edit/search/archive/delete own QA product, duplicate SKU/barcode, persistence | P0 |
| 4 | Product fields & labels | Custom fields, product/variant/serial level, label template/size/barcode format, preview/print | P1 |
| 5 | Inventory | Stock areas, adjustments (add/remove/status/batch/area), stocktake, transfers, negative stock, damaged/quarantine/sellable states | P0 |
| 6 | Suppliers & purchasing | Supplier lookup (existing only), PO lifecycle, approvals, partial/full receipt, invoice, partial/full payment view, credit note and stock treatment | P0 |
| 7 | Price management | Price books, price changes, rounding, scheduled/applied/reversed states, location/channel scope | P1 |
| 8 | POS & devices | Register/device/printer/receipt template visibility, connectivity status, product scan, cart, discounts, tax, surcharge, tender, receipt | P0 |
| 9 | Customers | Search, pagination, detail, customer history and empty states; no customer mutations | P1 |
| 10 | Promotions | Existing promotion list/summary, status, dates, channel/audience and calculation preview | P1 |
| 11 | Loyalty & gift cards | Existing program/member/card views, points and balance display, expiry/status/summary consistency; no issuance/redemption | P1 |
| 12 | Head office & distribution | Location/company/franchisee/group lists, distribution settings, enabled/disabled and sync status | P1 |
| 13 | Payroll | Employee/roster/time-entry views, break/pay-cycle settings, approval permissions; no payroll submission or payment | P0 |
| 14 | Reports & settings | Reporting groups, tax GST/GST-free, units, stock areas, settings persistence only where read-only | P1 |
| 15 | Cross-browser/responsive | Desktop 1440, tablet 768, mobile 390/ Pixel viewport; overflow, menus, forms, tables, buttons | P1 |
| 16 | Regression & sign-off | Re-run smoke, API GET suite, role checks, financial/stock reconciliations, defect retest | P0 |

### Manual test case template
For every test record: Test ID, module, preconditions, test data (existing/read-only or test-owned product), numbered steps, expected result, actual result, Pass/Fail/Blocked, screenshot/video, defect ID, tester, date/build.

### Critical end-to-end scenarios (use existing records; do not submit transactions)
1. Login → verify dashboard → navigate all menu modules → logout.
2. Product search → open product detail → verify tax class, unit, barcode, price and stock display.
3. Product details → label preview → verify selected barcode format and label dimensions.
4. Product stock view → compare stock summary with stock adjustment/stock area views.
5. Supplier → PO → receipt → invoice → credit note: inspect linked records and statuses without creating/posting/payment.
6. POS device/register/printer setup → verify configured devices and receipt templates; do not trigger real print/payment.
7. Customer → loyalty member → gift card: inspect linked identity/status/balances without adjusting balances.
8. Promotion → price book → product: compare applicable dates, channels, prices and tax settings.
9. Staff role → permissions: verify cashier cannot open admin-only configuration unless explicitly authorized.
10. Payroll roster → time entries → summary: compare worked minutes and statuses without approving/exporting payroll.

### Defect severity
- **S1 Critical:** data loss, unauthorized access, incorrect charge/tax/payment, stock corruption, payroll exposure.
- **S2 High:** core workflow blocked, incorrect inventory/price, approval bypass.
- **S3 Medium:** validation, report, responsive or non-critical workflow issue.
- **S4 Low:** cosmetic, wording, alignment.

### Known checks / watch items (not confirmed defects)
- Empty supplier/customer/category/brand/member/register/device/printer arrays may be valid empty-state data.
- Business industry is General Retail although store name indicates grocery; confirm intended configuration.
- Location display name `Melbourn` and address consistency should be confirmed with business owner.
- Payroll employee list is empty while an owner staff account exists; staff identity and employee/payroll records may be separate.
- Distribution reports one location up-to-date while its per-location state is off; clarify metric definition.
- Pack/Inner/Case/Carton/Box units have null conversion factors; do not assume automatic conversion.
- Approval threshold null, receiving tolerance zero, price tolerance 2%, total tolerance 0.05: verify documented business rules.

### Exit criteria
- P0 tests passed or accepted defects documented; no unresolved S1/S2.
- All test-owned products cleaned up and cleanup verified.
- No existing business records modified.
- API/UI evidence, environment/build, execution timestamp and report attached.
- Senior QA signs off risks and release recommendation.


### One-by-one module execution scripts
Run these in sequence after `npm install` and `npx playwright install chromium`. Each module spec below performs GET-only API checks against the routes supplied for this UAT project. It does not create, update, approve, post, pay, or delete records. A failed HTTP assertion may indicate missing authentication or a route/contract difference; investigate before logging a product defect.

```powershell
npm run test:00:environment:account
npm run test:01:business:locations
npm run test:02:staff:roles
npm run test:03:products
npm run test:04:product:fields:labels
npm run test:05:inventory
npm run test:06:suppliers:purchasing
npm run test:07:price:management
npm run test:08:pos:devices
npm run test:09:customers
npm run test:10:promotions
npm run test:11:loyalty:giftcards
npm run test:12:head:office:distribution
npm run test:13:payroll
npm run test:14:settings:tax:units:reporting
```

Run all module API checks together: `npm run test:modules`. Run the entire project (UI smoke, responsive, financial reference checks, all read-only API modules and the gated product lifecycle): `npm test`.

### Module-by-module manual execution checklist
For every module: (1) open the module in the Admin UI, (2) verify page title and breadcrumbs, (3) verify loading/empty/error states, (4) verify list columns and displayed values against the GET response, (5) verify search/filter/sort/pagination where available, (6) open a record and compare detail fields, (7) verify role-based access, (8) inspect desktop/tablet/mobile layout, (9) capture screenshot and response evidence, (10) record Pass/Fail/Blocked and defect ID. Do not click Save, Approve, Post, Pay, Issue, Redeem, Publish, Send, Delete or Print in non-product modules. For Products, only use a uniquely named automation-owned test product and verify cleanup.


## Automation Coverage Analysis

> **History note:** The coverage tables and older execution records below preserve earlier test status. Current data rules and product/registration gates are in the “Product-only policy and local verification” section near the end of this document; older payload paths and generic mutation-gate references are historical.

This analysis maps the supplied QA plan to the Playwright project currently in this folder. The plan describes intended checks; it does not include a product create/update payload or verified API schemas for every module.

### Product field validation

| Field | Positive case in the plan | Negative case in the plan | Current coverage and status |
|---|---|---|---|
| Product name | Non-empty valid name | Blank, whitespace, excessive length | Product list checks returned names are non-empty. Create validation is not runnable without a valid product payload. |
| Short name | Valid abbreviation | Invalid length | Not covered. |
| SKU | Unique SKU | Duplicate, blank when required | Duplicate create check exists in the guarded CRUD suite, but the required payload fixture is absent. |
| Barcode | Valid EAN/UPC | Bad checksum, duplicate | Barcode type options are checked; checksum, duplicate and scan behavior are not covered. |
| PLU | Valid numeric code | Invalid format, duplicate | Not covered. |
| Item type | Supported standard/weighted/packaged | Unsupported value | Existing product records are checked against configured item types; create validation is not covered. |
| Status | Draft/active | Invalid status | Existing records are checked against configured statuses; status transitions are not covered. |
| Category | Existing category | Deleted/invalid ID | Form-data category tree and product category names are checked; invalid create references are not covered. |
| Brand | Existing brand | Unknown ID | Form-data brand uniqueness and product brand names are checked; invalid create references are not covered. |
| Description | Valid text | Excessive length, unsupported input | Not covered. |
| Images | Supported image upload | Wrong format, oversized file | Not covered. |
| Video URL | Valid URL | Malformed URL | Not covered. |
| Selling price | Positive price | Negative/text/zero where prohibited | Existing product prices are checked as numeric and non-negative. Create/update boundaries and zero policy are not covered. |
| Cost | Valid purchase cost | Negative cost | Missing-detail summary is reconciled; direct cost validation is not covered. |
| Tax | GST and GST-free | Invalid tax class | Tax class references/rates are checked in form data; tax calculation behavior is not covered. |
| RRP | Higher than sell price | Negative/inconsistent value | Not covered. |
| Minimum margin | Within allowed range | Below/above limits | Not covered. |
| Unit | Each/kg/litre | Invalid conversion | Unit options, kinds and positive factors are checked. Exact conversion cases are not covered. |
| Supplier | Existing supplier | Invalid supplier ID | Form-data supplier lookup is checked for presence; reference validation is not covered. |
| Stock | Positive opening quantity | Invalid/negative quantity | Existing `onHand` values are numeric; stock mutation and oversell behavior are not covered. |
| Locations | Existing location | Unknown location ID | Form-data locations are matched to account locations; invalid product location references are not covered. |
| Batch | Valid number/date | Missing number, invalid dates | Not covered. |
| Expiry | Future expiry | Before packed date | Not covered. |
| Variants | Valid size/color | Duplicate combination | Existing classification and variant counts are checked; variant CRUD is not covered. |
| Serial | Unique serial | Duplicate serial | Not covered. |
| Online | POS/online channels | Unsupported channel | Channel options are checked for valid/non-empty values; channel behavior is not covered. |
| Purchase limit | Valid limit | Negative/invalid | Not covered. |
| Return policy | Supported policy | Unsupported policy | Option configuration is checked generically; policy application is not covered. |
| Effective dates | Valid date range | End before start | Not covered. |

### Product configuration and dropdown audit

The current form-data suite checks top-level lookups, unique IDs, category hierarchy, unique brand names, tax class/rate shape, units/default/factors, account locations, industry capabilities, tabs, generic option values and attribute ordering.

| Configuration | Existing checks | Missing behavior checks |
|---|---|---|
| Tax classes (2) | Valid class IDs and rates | GST/GST-free calculations against saved products |
| Weight units (5) | Lookup uniqueness and positive factors | kg↔g conversion in purchasing, sales, stock and reports |
| Dimension units (4) | Lookup structure/uniqueness | m↔cm conversion |
| General units (15) | One default, valid kinds, positive factors | dozen↔each and pair↔each conversions |
| Barcode types (6) | Lookup list is populated and unique | EAN/UPC checksums, duplicate scans and printing |
| Sales channels (2) | Valid option list | POS vs online availability behavior |
| Industries (15) | Current industry matches account; capabilities resolve | Switching industry and conditional field behavior |
| Product statuses (4) | Existing product status is a configured value | Draft/active/archive transitions |
| Item types (9) | Existing values match configured values | Conditional fields and invalid type rejection |
| Return policies (5) | Generic option-list validation | Policy application on sale/return |
| Online stock rules (5) | Generic option-list validation, if present in options | Availability calculation and oversell behavior |
| Oversell rules (4) | Generic option-list validation, if present in options | Boundary behavior when stock is zero/negative |
| Ownership types (4) | Generic option-list validation, if present in options | Business/location permission effects |
| Approval types (4) | Generic option-list validation, if present in options | Approval workflow and unauthorized actions |

The current account reports `general_retail`; grocery-only scenarios (scale barcodes, PLU, batch/expiry, dietary details, storage temperature, deposits, substitutions and prepack labels) are not applicable to the selected configuration and have not been run.

### Module-by-module analysis

The registry-driven API suites provide generic list, permission, authentication, malformed-ID and response-shape checks where a route is known. They do not implement the full workflows in the plan for every module.

| Module | Current coverage | Planned workflow gaps |
|---|---|---|
| Overview | Navigation/permission smoke; no confirmed summary API | Widgets, totals, filters and date ranges |
| Sales | Navigation and permission smoke | Sale, payment, receipt, refund and void |
| Stock & purchasing | API smoke for discovered purchasing/inventory routes | Order receiving, adjustments, transfers and approvals |
| Products | Read-only list, pagination, form-data, missing-detail and navigation checks | Field-level validation and CRUD payload fixture |
| Inventory | API list/shape and malformed-ID checks where route resolves | Stock levels/movement, low stock, negative stock |
| Labels & barcodes | Form-data tests cover all 8 templates, 6 sizes, barcode formats, fields, embeds, defaults, grid dimensions and anonymous access | Generate, print, reprint and scan validation; printer list is empty in supplied UAT data |
| Bulk sales price change | Form-data options cover all statuses, directions, methods, roundings and reasons; list paging and anonymous access checked | Create/preview/apply/cancel/reverse workflows, price arithmetic, approval and rollback |
| Purchasing | Supplier, purchase-order, goods-receipt and supplier-invoice lists; form-data, invoice summary, paging and anonymous supplier access | Search semantics and all create/edit/approve/send/cancel/receive/invoice/payment/credit-note workflows |
| Stock adjustments | Account/me, stock-adjustment list paging, form-data options and invalid paging | Add/remove/status/batch/area mutations and stock balance reconciliation |
| Customers | List paging, search query handling, form-data groups/locations/countries, invalid paging and anonymous access | Create/edit, email/phone validation, group filtering/assignment and delete/deactivate history |
| Loyalty | Form-data, program, overview and paged member list reads; invalid paging and anonymous access | Program edit/activation, earning/redemption/refund, tier upgrades, points adjustment and expiry behavior |
| Gift cards | Form-data, paged list and summary reads; invalid paging and anonymous access | Issue/redeem/freeze/cancel/reload/refund, expiry and cross-location/PIN rules |
| Promotions | List, 12-type form-data, six statuses, weekday bit flags, summary counts, invalid paging and anonymous access | Create/edit/schedule/activate/pause/archive, eligibility, stacking, codes and discount calculations |
| Business settings | Business/form-data references, country/currency/ABN rules, industry and location-count lookups | Form submission validation and changing settings; grocery-vs-general-retail choice requires owner confirmation |
| Head office | Location/company/franchisee/location-group lists and form-data incl. 8 compliance requirements | CRUD, location assignments, compliance expiry, pricing zones and regional/franchise workflows |
| Price books | Paged list and invalid paging | Create/edit, product and location assignment, overlap/priority, POS/online prices and distribution |
| Distribution | Form-data, settings matrix and overview count reconciliation; checks supplied automatic mode and franchise supplier restriction | Switching modes, enable/disable, sending, audience behavior, retries and new-location propagation |
| Suppliers | API CRUD payload is configured; one CRUD run passed supplier create/update/delete | Contact details and purchase-history workflows |
| Customers | List/navigation checks | API create payload currently fails required-name validation; duplicate detection and UI workflows |
| Loyalty & gift cards | API smoke; `/api/loyalty/overview` observed in UI traffic | Earn, redeem, balances, expiry and card validation |
| Promotions | List/API smoke | Create payload is missing the required offer type; date/exclusion workflows |
| Reports | Navigation/permission smoke; no data API request observed | Sales/profit/GST/stock/purchasing reports and exports |
| Head office | Location-group API smoke | Store management, central pricing, approvals and synchronization |
| Payroll Staff | Payroll form options/breaks, employees, roster, time entries/summary, staff/roles, anonymous access and invalid paging | Employee create/edit, shift publish/cancel, clock/time entry, overtime, leave approval, exports and role-specific mutation checks |
| Settings | Custom item fields, form-data, 15 units/conversions, stock areas, tax, service charge, order types and refund reasons | Configuration CRUD, unit assignment and conversions in sales/stock, tax calculations/refunds and POS combined charges |
| POS devices | Device form data, printer/paper options, register paging and location filter | Register/printer setup, cash management, receipt printing, drawer control and device failure recovery |

### Missing-detail rules

Current tests validate summary shape, rule codes, count bounds, selected consistency checks (`no_stock`, `no_price`), fix targets and anonymous rejection. They do not create/fix each rule and verify that the summary changes afterward.

| Rule | Planned positive case | Planned negative case | Current status |
|---|---|---|---|
| `no_price` | Add valid selling price | Attempt sale without price | Summary/count consistency only; no mutation test |
| `below_cost` | Price above cost | Price below cost | Summary structure only |
| `no_cost` | Add purchase cost | Check profit report without cost | Summary structure only |
| `no_barcode` | Add valid barcode | Scan missing barcode | Summary structure only |
| `bad_barcode` | Valid checksum | Incorrect final digit | Summary structure only |
| `no_stock` | Receive stock | Sell at zero stock | Count comparison only; no sale/receipt workflow |
| `no_supplier` | Assign supplier | Reorder without supplier | Summary structure only |
| `no_photo` | Upload photo | Verify missing-photo warning | Summary structure only |

### Cross-cutting requirements

| Area | Current coverage | Gap |
|---|---|---|
| UI | Auth setup, navigation, generic page health, limited CRUD config | Useful field errors and saved-data assertions for all forms |
| API | Product list, form-data, missing-detail, module smoke/deep, selected CRUD | Invalid JSON, role without permission, concurrent update, business-rule schema |
| Database/relationships | Read-only consistency checks for product lookups and missing-detail counts | Create/update relationship persistence and rollback |
| Security | Anonymous/tampered token, malformed IDs, injection inputs | Role-specific 403 tests and broader field injection |
| Performance | Product and module list thresholds | Large-data performance baselines and stable repeat measurements |
| Responsive | Desktop/laptop/iPad/Pixel projects and overflow checks | Exact 1920×1080, 1440×900, 1024×768, 768×1024, 430×932, 390×844 and 360×800 assertions |
| Accessibility | Axe checks for configured routes | Keyboard/focus/label workflow assertions on every form |
| Reliability | Retry, screenshots, video/trace on failures | Refresh, network failure and session-expiry workflows |

### Execution record and blockers

- Focused product checks after adding fixture-independent invalid submissions: 48 passed, 5 skipped. The five skips are product CRUD checks requiring the missing `product.create.json`/`product.update.json` fixtures.
- New label/price-change/account/stock/purchasing read-only API suite: 28 passed, 0 skipped against UAT. It includes anonymous-access and invalid-pagination negative cases; no purchasing or price-changing records were created.
- New customer/loyalty/gift-card read-only API suite: 22 passed, 0 skipped against UAT. It checks customer list/search/form data, loyalty configuration/overview/program/member reads, gift-card configuration/list/summary, anonymous access and invalid paging. No records or program settings were changed.
- Promotions/business/head-office/price-book/distribution read-only API suite: 30 passed, 0 skipped against UAT. The suite checks the supplied distribution matrix and reconciles overview totals. Business industry/name mismatch is recorded as a review annotation rather than changed or treated as an automatic failure.
- Payroll/staff/settings/device read-only API suite: 50 passed, 0 skipped against UAT. It validates payroll options and paid/unpaid breaks, employee/roster/time-entry/staff/role reads, settings and unit/tax relationships, reporting groups, registers, POS devices, printers and receipt templates, including anonymous access and invalid paging. It also checks the supplied tax-inclusive GST example against the configured rate.
- Payroll/settings data observations differ from the pasted snapshot: UAT has one register, POS device and printer, no receipt templates, assigned SKUs in both GST classes, and empty stock-area/reporting-group lists. These are tested as current response data rather than assuming the older counts.
- Employee creation, roster/time-entry approvals, payroll exports, settings changes, register/printer mutations, and calculation workflows remain untested. The supplied notes do not include mutation request schemas, disposable records, or cleanup procedures.
- Full workflow component run: API auth 13 passed; discovery 2 passed; product 24 passed/5 skipped; form-data 15 passed; missing-detail 9 passed; registration API 27 passed/8 skipped/1 failed; labels/price changes 8 passed; account/stock/purchasing 20 passed; customer/loyalty/gift-card 22 passed; promotion/business/head-office/distribution 30 passed; payroll/staff/settings/devices 50 passed; module smoke 146 passed/30 skipped; module deep 106 passed/44 skipped; CRUD 46 passed/2 failed/10 skipped/12 not run.
- The registration API failure is reproducible: a 300-character email to `/api/account/register/email` returns HTTP 500 (`{"message":"Something went wrong."}`) instead of a client validation error. The customer CRUD payload is missing the API's required customer-name field, and the promotion CRUD payload omits its required offer type; these fixture failures need verified request schemas before they can pass.
- UI component run: session setup 1 passed; page discovery 2 passed; module UI 43 passed/107 skipped (routes or create controls not present in tested views; Inventory mobile screenshot passed on retry); registration UI 9 passed; responsive/visual 123 passed/2 skipped after generating missing snapshots only; accessibility 15 passed/1 failed. The Labels page has a serious axe `color-contrast` violation affecting three elements.
- `module:ui --update-snapshots`: 43 passed, 108 skipped, 0 failed. Screenshot baselines were generated. Overview's root URL assertion was corrected because Overview intentionally stays at `/`; other skips are for modules/add controls absent from the sidebar.
- `test:responsive --update-snapshots`: 63 passed, 3 skipped, 0 failed across the configured projects. The three skips are the mobile-only navigation test in non-mobile projects.
- `test:a11y`: 6 passed, 0 skipped, 0 failed. The current test configuration checks the root page across five browser projects.
- `module:api`: 146 passed, 30 skipped; missing list routes account for the skips.
- `module:deep`: 106 passed, 44 skipped; skips include missing routes, unpaged responses and unavailable detail records/routes.
- API discovery found no Swagger/OpenAPI document. Its common-path probe only identified product and account-me routes; browser traffic additionally exposed label form data and loyalty overview.
- The earlier full `npm test` run was stopped after CRUD failures began preventing cleanup. Brand/category unknown-ID and delete status assumptions were corrected afterward, but the full suite was not rerun.
- The latest CRUD run before those final fixes had 46 passed and failures for Customers and Promotions. Customer create still needs its actual API field mapping; Promotions requires an offer type. The UAT account has no listed customer or promotion records to use for detail tests.
- The product CRUD tests remain guarded because `tests/api/payloads/product.create.json` and `product.update.json` are absent. Without the real editor payload, the plan's product field-level positive/negative checks cannot be run safely.

To reach full behavioral coverage, provide the product POST/PUT request bodies from the editor and the actual endpoints/schemas for the modules without list routes. Tests that rely on unavailable backend behavior should remain reported as uncovered rather than being counted as passes.

### Safe runner verification (2026-12-15)

- `npm run check`: passed.
- `tests/api/mutation-gate.api.spec.ts`: 3 passed. `npm run test:mutations` exited at its safety gate because both explicit mutation flags are not enabled; no mutations were attempted.
- `npm test`: TypeScript and mutation-gate stages passed. API and UI/responsive/accessibility stages were blocked by network reachability preflight: this execution environment could not connect to either configured UAT host (`AggregateError`). The attempted initial live run before adding preflight also showed API session bootstrap and page checks failing; this run is **not** evidence of UAT test failures or passes.
- Re-run `npm test` from a machine with UAT network/VPN/DNS access and valid test credentials to execute the live endpoint and browser checks.

### Product-only policy and local verification (2026-12-15)

- All existing UAT data is read-only. Generic module CRUD is hard-disabled. A full registration flow can create a new business only when `ALLOW_REGISTRATION_FLOW=true` and dedicated registration test details are configured; it is excluded from `npm test`.
- Product lifecycle automation can run only through `npm run test:products`, with `ALLOW_PRODUCT_MUTATIONS=true`, verified `/api/product` collection/item routes, a response ID path, and both confirmed payload files. The guarded launcher sets an internal lifecycle flag; `npm test` and `npm run test:api` cannot invoke product writes, even if the opt-in flag is present.
- Registration lifecycle testing requires `ALLOW_REGISTRATION_FLOW=true`, an approved unused `REG_EMAIL`, its `REG_CODE`, a dedicated `REG_PASSWORD`, and a valid unused `REG_ABN`. It creates a persistent new business and is excluded from `npm test`; never use an existing account email or business data.
- Cleanup is limited to IDs returned by the current test run. Financial invariant tests perform reference arithmetic only.
- `npm run check`: passed. Financial arithmetic suite: 4 passed. Mutation policy suite: 3 passed. Product runner correctly refused to start while confirmed routes/payloads were absent.
- Latest `npm test`: local type, gate and financial stages passed. API/UI/responsive/accessibility were blocked because this execution environment could not connect to either UAT host. Re-run from the tester machine with UAT network access; no live UAT assertions were counted as passed in that run.

### Dedicated module API specs added (2026-12-15)

- Added 15 independently runnable module specs under `tests/modules/` covering environment/account, business/locations, staff/roles, product configuration, product fields/labels, inventory, suppliers/purchasing, price management, POS devices, customers, promotions, loyalty/gift cards, head office/distribution, payroll, and settings/tax/units/reporting.
- The module directory is assigned only to the API project. Every module assertion issues GET requests and expects a JSON HTTP 200 response; roster week defaults to the current Monday and can be overridden with `ROSTER_WEEK_START`.
- Playwright discovery confirmed 58 tests distributed across all 15 spec files. TypeScript compilation passed. Live endpoint execution remains blocked until this machine can reach the UAT API.

### Login and registration coverage (2026-12-15)

- The safe API run now includes positive valid-account login, wrong/unknown credentials, missing/blank fields, malformed email, and token-protection checks, plus registration lookup and validation checks.
- Browser registration checks cover valid and malformed email formats, available password browser constraints, empty required fields, field labels/names, and responsive layout on the registration page when reachable.
- UI authentication automatically uses `USER_EMAIL`/`USER_PASSWORD`, reuses a recent `.auth/user.json`, and supports `OTP_CODE` for automatic OTP entry. `npm run auth:fresh` forces a fresh browser login.
- The positive business-registration submission remains disabled under the project's read-only policy for non-product records. No new account or business was created by these checks.
