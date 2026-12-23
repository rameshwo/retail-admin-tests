# Execution guide

1. Install dependencies: `npm ci`.
2. Install Google Chrome or the Playwright browser required by the project.
3. Copy `.env.example` to `.env` and add dedicated UAT credentials locally. Never commit `.env`, `.auth`, or tokens.
4. Authenticate using the supported setup flow; OTP must be handled interactively/securely and never hardcoded.
5. Run `npm run check`.
6. Run the consolidated Chrome suite: `npm run qa:chrome:all`.
7. Review `playwright-report/index.html`, `test-results/junit.xml`, traces, screenshots, and videos.

All standard tests are read-only. Do not enable registration or product mutation flows without explicit approval and a disposable test-data/cleanup plan. CRUD scripts are disabled for ordinary UAT execution.
