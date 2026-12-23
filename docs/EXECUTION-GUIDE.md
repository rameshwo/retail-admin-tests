# Execution Guide

Run type checks:
npm run check

Run desktop Chrome:
npx playwright test --project=desktop-chrome --workers=1 --retries=0

Run mobile:
npx playwright test --project=mobile --workers=1 --retries=0

Run tablet:
npx playwright test --project=tablet --workers=1 --retries=0

Open report:
npx playwright show-report
