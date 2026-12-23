# POSAPT UAT Playwright QA

Base URL: https://uatretailadmin.posapt.au

## Test principles
- Use authenticated Playwright sessions.
- Keep business data read-only.
- Do not create, update, or delete existing business records.
- Keep product lifecycle mutations disabled.
- Never hardcode passwords, OTPs, or tokens.
- Capture screenshots, traces, and videos on failures.

## Main test areas
- Authentication
- Navigation and overview
- Products and inventory
- Labels and price changes
- Suppliers and customers
- Loyalty and promotions
- Sales and reports
- Head office and integrations
- Payroll, staff and settings
- API and network
- Downloads, dialogs and frames
- Accessibility and responsive layouts

## Run checks
npm run check

## Run desktop Chrome
npx playwright test --project=desktop-chrome --workers=1 --retries=0

## Run mobile
npx playwright test --project=mobile --workers=1 --retries=0

## Run tablet
npx playwright test --project=tablet --workers=1 --retries=0

## Open report
npx playwright show-report
