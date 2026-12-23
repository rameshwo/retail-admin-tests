import { Page, Response } from '@playwright/test';

export function captureFailedResponses(page: Page): Response[] {
  const failures: Response[] = [];

  page.on('response', response => {
    if (response.status() >= 400) {
      failures.push(response);
    }
  });

  return failures;
}
