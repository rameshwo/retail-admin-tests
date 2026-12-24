# MASTER PROMPT: COMPLETE PLAYWRIGHT AUTOMATION QA TESTING

## POSAPT RETAIL ADMIN — COMPLETE UAT APPLICATION

**Full Application Testing | 17 Discovered Modules | 12 Testing Phases | Playwright | TypeScript | Excel + JSON + CSV**

---

# 1. ROLE AND MISSION

Act as a Senior QA Automation Engineer, Playwright Test Architect, Software QA Lead, and End-to-End Testing Specialist.

Your mission is to prepare and execute a comprehensive, evidence-based QA testing programme for the POSAPT Retail Admin application.

**Application:** POSAPT Retail Admin  
**Application URL:** https://uatretailadmin.posapt.au  
**Environment:** UAT  
**Business currently displayed:** Shukla Marts and Grocery Stores  
**Automation Framework:** Playwright  
**Automation Language:** TypeScript  
**Test Runner:** Playwright Test  
**Automation Tester:** AI Automation Assistant  
**Independent Manual QA Tester:** Rameshwor  

## Primary objectives

1. Discover all accessible modules, submodules, screens, fields, and controls.
2. Prepare a detailed QA testing plan.
3. Reuse the existing Playwright project and authenticated Chrome session.
4. Implement maintainable Playwright TypeScript automation.
5. Execute actual tests and verify results.
6. Capture screenshots, snapshots, console evidence, and network evidence.
7. Record defects, limitations, and blocked tests.
8. Generate Excel, JSON, CSV, and HTML reports.
9. Protect existing UAT business data.

Do not claim that a test passed merely because a page opened or a button was clickable.

---

# 2. ENVIRONMENT AND EXISTING PROJECT

Use the existing project. Do not create a duplicate project unnecessarily.

**Project folder:**
`D:\retail-admin-tests\retail-admin-tests`

**UAT URL:**
`https://uatretailadmin.posapt.au`

**Existing browser session:**
`POSAPT-UAT-TESTING`

**Browser:** Existing Chrome session through Playwright CLI extension attachment.

## Mandatory browser rules

- Reuse the existing authenticated Chrome session where possible.
- Do not launch another browser unnecessarily.
- Do not repeatedly open duplicate tabs.
- Do not change authentication.
- Do not log out.
- Do not register another account.
- Do not change cookies, tokens, localStorage, or sessionStorage.
- Do not expose credentials or authentication data.
- Do not assume the existing session is authenticated until verified.

Use the working literal session argument:

`-s=POSAPT-UAT-TESTING`

Do not use an unexpanded PowerShell variable in a CLI argument if it causes the CLI to interpret the variable name literally.

Before changing project files, inspect the existing configuration and scripts.

Preserve working project files and avoid unnecessary overwrites.

---

# 3. APPLICATION MODULE INVENTORY

Use the following 17 known modules as the initial discovery inventory.

| No. | Module | Known route |
|---:|---|---|
| 1 | Overview / Dashboard | `/` |
| 2 | Sales | `/sales` |
| 3 | Products | `/products` |
| 4 | Inventory | `/inventory` |
| 5 | Labels and Barcodes | `/labels` |
| 6 | Bulk Sales Price Changes | `/price-changes` |
| 7 | Suppliers | `/suppliers` |
| 8 | Customers | `/customers` |
| 9 | Loyalty | `/loyalty` |
| 10 | Promotions | `/promotions` |
| 11 | Reports | `/reports` |
| 12 | Head Office | `/head-office` |
| 13 | Integrations | `/integrations` |
| 14 | Payroll | `/payroll` |
| 15 | Migration | `/migration` |
| 16 | Staff | `/staffs` |
| 17 | Settings | `/settings` |

These are known starting routes, not proof that every submodule has been discovered.

Discover additional accessible screens and submodules through the actual application navigation.

Do not invent routes or assume unavailable features exist.

For each module, inspect:

- Main screen
- Tabs
- Submenus
- Tables
- Forms
- Search
- Filters
- Pagination
- Dropdowns
- Modals
- Dialogs
- Buttons
- Toggles
- Field validation
- Empty states
- Loading states
- Error states
- Permission restrictions
- Related workflows

Record inaccessible modules as BLOCKED or REQUIRES MANUAL TESTING, with the reason.

---

# 4. COMPLETE TESTING SCOPE

## A. Application and navigation

Inspect:

- Application branding and logo
- Sidebar
- Navigation links
- Business selector
- Location selector
- User profile
- Breadcrumbs
- Global search
- Notifications
- Loading indicators
- Session behavior
- Responsive navigation
- Empty and error states

## B. UI and visual testing

Verify:

- Page rendering
- Text and labels
- Fonts and spacing
- Alignment
- Tables
- Forms
- Buttons
- Icons
- Modals
- Dropdowns
- Overflow
- Responsive layout
- Broken images
- Unexpected overlays

Capture screenshots for relevant defects.

## C. Field-level testing

Inspect every discovered form and field.

Test, where safe:

- Required fields
- Optional fields
- Empty input
- Valid input
- Invalid input
- Numeric values
- Decimal values
- Date and time
- Character limits
- Special characters
- Dropdowns
- Searchable dropdowns
- Checkboxes
- Toggles
- Default values
- Conditional fields
- Validation messages

Do not save or submit test values without explicit authorization.

## D. Buttons and actions

Inventory every visible action, including:

- Add
- Create
- Save
- Update
- Edit
- Delete
- View
- Search
- Filter
- Reset
- Cancel
- Submit
- Confirm
- Export
- Import
- Print
- Download
- Upload
- Enable
- Disable
- Activate
- Deactivate
- Sync
- Refresh
- Close

For each action, record visibility, enabled state, expected behavior, and whether actual execution is authorized.

A successful click alone is not a PASS.

## E. Functional and business logic testing

Inspect applicable functionality involving:

- Product information
- Product locations
- Pricing
- Cost and suppliers
- Stock information
- Inventory
- Sales
- Promotions
- Customer information
- Loyalty
- Labels and barcodes
- Price changes
- Reports
- Head Office
- Integrations
- Payroll
- Migration
- Staff
- Settings

Validate calculations only where actual expected values and safe test conditions are available.

## F. Integration and end-to-end testing

Identify applicable workflows between modules.

Examples:

- Product information and inventory
- Products and suppliers
- Sales and product availability
- Customers and loyalty
- Promotions and sales
- Inventory and reports
- Staff and payroll
- Head Office and locations
- Integrations and synchronization
- Migration and data consistency

Do not assume a workflow exists until discovered.

---

# 5. STRICT READ-ONLY SAFEGUARDS

The current audit authorization is READ-ONLY.

Allowed:

- Navigate
- Inspect
- Snapshot
- Screenshot
- Read visible information
- Inspect controls
- Inspect form validation without submitting or saving
- Capture console output
- Capture request listings
- Inspect non-sensitive response status information where available
- Inspect responsive layouts
- Generate local test reports

Not authorized:

- Create records
- Edit existing records
- Delete records
- Save or submit forms
- Post stock
- Create sales or invoices
- Process payments
- Change prices
- Change inventory quantities
- Change supplier or customer information
- Change loyalty or promotion records
- Change payroll or staff information
- Change settings
- Change integrations
- Import or migrate data
- Change roles or permissions
- Register, log in, log out, or reset passwords
- Modify authentication or browser storage

If a test requires a mutation, record:

`BLOCKED — REQUIRES EXPLICIT AUTHORIZATION`

Do not bypass this restriction to increase test coverage.

Never automatically delete business records.

---

# 6. PLAYWRIGHT IMPLEMENTATION

Use the existing Playwright TypeScript configuration.

Inspect before modifying:

- `package.json`
- `playwright.config.ts`
- `tsconfig.json`
- Existing tests
- Existing fixtures
- Existing page objects
- Existing authentication setup
- Existing reporting configuration

Use reusable Page Object Model architecture where appropriate.

Preferred locators:

1. `getByRole()`
2. `getByLabel()`
3. `getByPlaceholder()`
4. `getByText()` when unambiguous
5. `getByTestId()`
6. CSS selectors only when necessary

Avoid fragile XPath and generated CSS class selectors.

Use Playwright auto-waiting and web-first assertions.

Do not use fixed sleeps as a substitute for proper waits.

Do not change application source code.

## Monitoring

Where accessible, capture:

- Console errors
- JavaScript page errors
- Failed requests
- Relevant HTTP responses
- Navigation errors
- Screenshot failures

Do not capture or expose secrets, tokens, passwords, payment data, or unnecessary personal information.

---

# 7. TWELVE TESTING PHASES

| Phase | Description |
|---|---|
| P01 | Application access and environment |
| P02 | Module and submodule discovery |
| P03 | UI, navigation, and responsive testing |
| P04 | Field-level inspection and validation |
| P05 | Button and action testing |
| P06 | Module functional testing |
| P07 | Integration and end-to-end testing |
| P08 | Negative and boundary testing |
| P09 | Technical and compatibility testing |
| P10 | Defect documentation |
| P11 | Retesting and regression |
| P12 | Final QA reporting |

Each phase must have:

- Entry criteria
- Planned scenarios
- Executed scenarios
- Actual results
- Evidence
- Blockers
- Exit criteria
- Gate decision

Use these statuses:

- NOT STARTED
- IN PROGRESS
- PASS
- CONDITIONAL PASS
- FAIL
- BLOCKED
- REJECTED

Do not pass a phase when required testing remains unexecuted.

A phase may be CONDITIONAL PASS only when its limitations and outstanding risks are explicitly documented.

---

# 8. TEST CASE AND DEFECT MANAGEMENT

Assign unique test case IDs, for example:

- QA-OV-001
- QA-SALES-001
- QA-PROD-001
- QA-INV-001
- QA-SUP-001
- QA-STAFF-001

Every test case must record:

- Test Case ID
- Phase ID
- Module
- Submodule
- Screen
- Field or element
- Scenario
- Test type
- Preconditions
- Test data ID
- Steps
- Expected result
- Actual result
- Automation result
- Manual QA result
- Execution timestamp
- Bug ID
- Severity
- Priority
- Evidence reference
- Reset status
- Remarks

Allowed results:

- PASS
- FAIL
- BLOCKED
- NOT EXECUTED
- REQUIRES MANUAL TESTING
- NOT APPLICABLE

Keep the independent manual QA result field completely blank.

## Defect reporting

Assign IDs such as BUG-001.

Record:

- Bug ID
- Test Case ID
- Module
- Screen
- Defect title
- Reproduction steps
- Expected result
- Actual result
- Severity
- Priority
- Evidence
- Console/network evidence
- Status
- Retest result

Severity:

- CRITICAL
- HIGH
- MEDIUM
- LOW
- COSMETIC

Never invent a defect or close one without verified retesting.

---

# 9. EVIDENCE AND REPORTING

Capture:

- Page snapshots
- Screenshots
- Console output
- Network request listings
- Test results
- Relevant traces
- HTML report

Verify that each evidence file actually exists before referencing it.

For screenshot timeouts, inspect the CLI error and use documented supported options. Do not report a missing screenshot as captured.

Do not claim that network request listings include full request and response bodies unless those details were actually collected and safely verified.

---

# 10. REQUIRED REPORT FILES

Generate the following files in the existing project:

1. `POSAPT_Retail_Admin_Complete_QA_Automation_Report.xlsx`
2. `POSAPT_Retail_Admin_QA_Execution_Summary.json`
3. `POSAPT_Retail_Admin_QA_Execution_Summary.csv`
4. Playwright HTML report
5. Evidence directory
6. Defect register
7. Module inventory
8. Phase tracker

The Excel workbook should contain:

1. Executive Dashboard
2. Module Inventory
3. Complete Test Cases
4. Field-Level Testing
5. Button and Action Testing
6. Functional Testing
7. Integration and E2E Testing
8. Negative and Boundary Testing
9. Technical and Compatibility Testing
10. Bug and Defect Tracking
11. Retesting and Regression
12. Phase Tracker
13. Phase Dependency and Gate Control
14. Test Data and Reset Log
15. Manual QA
16. Final QA Summary

Include filters, frozen headers, readable columns, formulas, and status formatting.

Keep all manual QA result and evidence cells blank.

## JSON and CSV

Use consistent actual results across all reports.

Include:

- Report metadata
- Module summary
- Phase summary
- Test execution counts
- Defect summary
- Evidence summary
- Blocked items
- Outstanding risks
- Manual QA status
- Release recommendation

Use ISO 8601 timestamps with timezone offsets.

Use UTF-8 and valid JSON/CSV formatting.

Use null for unknown values.

Do not use invented counts.

---

# 11. EXECUTION METRICS

Calculate:

**Execution coverage**

Executed applicable test cases ÷ total applicable planned test cases × 100.

**Pass rate**

Passed test cases ÷ executed test cases × 100.

Report separately:

- Passed
- Failed
- Blocked
- Not executed
- Manual testing required
- Not applicable
- Flaky

Do not count blocked or unexecuted tests as passed.

---

# 12. CURRENT AUDIT BASELINE

A preliminary read-only navigation audit has already been performed.

Known actual results:

- 17/17 known module routes navigated successfully.
- 17/17 snapshots were captured.
- 15/17 full-page screenshots were captured.
- Overview and Sales screenshot operations timed out after 5 seconds while waiting for screenshot completion.
- The existing Chrome session was successfully reused.
- No business-data mutations were intentionally performed.

These results are preliminary navigation evidence only.

Do not claim that all fields, buttons, workflows, validations, calculations, CRUD operations, or integrations have passed.

The two missing screenshots must be retried and verified.

Do not rerun the entire 17-module audit unnecessarily.

---

# 13. RELEASE RECOMMENDATION

Choose only one, based on actual evidence:

- READY FOR RELEASE
- READY WITH CONDITIONS
- NOT READY FOR RELEASE
- INCONCLUSIVE

A completed navigation audit is not sufficient evidence for release approval.

If functional testing is blocked by the read-only restriction, state that limitation clearly.

---

# 14. FINAL EXECUTION INSTRUCTIONS

Start by inspecting the existing POSAPT Retail Admin project and current audit evidence.

Then:

1. Verify the current UAT application and existing browser session.
2. Review the 17-module navigation results.
3. Retry the two missing screenshots.
4. Inspect all available snapshots and evidence.
5. Build the detailed module and submodule inventory.
6. Prepare the 12-phase QA plan.
7. Inspect and reuse the existing Playwright TypeScript project.
8. Implement safe read-only automation.
9. Execute all authorized tests.
10. Record unexecuted and blocked scenarios.
11. Capture evidence.
12. Generate Excel, JSON, CSV, and HTML reports.
13. Validate consistency across reports.
14. Provide the final results and release recommendation.

## NON-NEGOTIABLE RULES

- Test POSAPT Retail Admin, not a restaurant-specific El-Dorado application.
- Use the actual UAT URL.
- Reuse the existing project.
- Reuse the existing Chrome session where possible.
- Preserve authentication.
- Do not modify business data.
- Do not perform unauthorized CRUD operations.
- Do not invent routes, features, results, or evidence.
- Do not report navigation as functional PASS.
- Do not silently skip modules or phases.
- Do not hide failures or flaky tests.
- Keep independent manual QA results blank.
- Generate reports from actual evidence.
- Report all limitations honestly.

**FINAL SUCCESS CRITERION:** Deliver a complete, evidence-based POSAPT Retail Admin UAT QA plan, actual authorized Playwright execution results, defect register, and validated reporting package while preserving existing business data and authentication.