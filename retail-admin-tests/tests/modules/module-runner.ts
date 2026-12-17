import { APIRequestContext, expect } from '@playwright/test';

function currentWeekStart(): string {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() - day + 1);
  return date.toISOString().slice(0, 10);
}

export async function assertModuleEndpoint(ctx: APIRequestContext, template: string) {
  const endpoint = template.replace('${ROSTER_WEEK_START}', process.env.ROSTER_WEEK_START || currentWeekStart());
  const response = await ctx.get(endpoint);
  expect(response.status(), `${endpoint} should return HTTP 200`).toBe(200);
  expect((response.headers()['content-type'] || '').toLowerCase()).toContain('application/json');
  const body = await response.json();
  expect(body).not.toBeNull();
  expect(typeof body).toBe('object');
}
