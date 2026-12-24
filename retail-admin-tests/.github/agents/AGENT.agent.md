Use the POSAPT Playwright UAT agent and its configured Playwright MCP Extension tools.

FIRST:
1. List all available Playwright MCP tools.
2. Confirm the Playwright MCP server is running.
3. Confirm the existing Chrome Extension connection is available.
4. Connect only to my existing Chrome tab.
5. Do not launch a browser, create a new tab, or create a new browser profile.
SECOND:
Inspect https://uatretailadmin.posapt.au/:
- Current URL
- Page title
- Visible headings
- Authentication status

If redirected to /login, report the exact URL and STOP. Do not log in.

THIRD:
If authenticated, perform the complete 20-module READ-ONLY UAT audit defined in this agent file.

Do not create, edit, delete, submit, post stock, import, migrate, or change any application data or settings.

Record actual PASS, FAIL, BLOCKED, and NOT TESTED results. Collect permitted evidence and create a final report in test-results if supported.

Do not claim any test passed unless it was actually executed. Report unavailable tools or permissions precisely.