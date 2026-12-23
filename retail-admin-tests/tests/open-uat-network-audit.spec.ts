import { test, expect, Page, Request, Response } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

test.setTimeout(20 * 60 * 1000);

const BASE_URL = 'https://uatretailadmin.posapt.au';
const OUTPUT = path.resolve('test-results');
const RUN_ID = new Date().toISOString().replace(/[:.]/g, '-');

const jsonlPath = path.join(OUTPUT, `uat-audit-${RUN_ID}.jsonl`);
const csvPath = path.join(OUTPUT, `uat-network-${RUN_ID}.csv`);
const screenshotPath = path.join(OUTPUT, `uat-audit-home-${RUN_ID}.png`);

fs.mkdirSync(OUTPUT, { recursive: true });

function redact(value: unknown): unknown {
  if (typeof value === 'string') {
    return value
      .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [REDACTED]')
      .replace(/("(?:password|token|access_token|refresh_token|secret|api_key)"\s*:\s*")[^"]*/gi, '$1[REDACTED]')
      .replace(/((?:password|token|secret|api[_-]?key)=)[^&\s]+/gi, '$1[REDACTED]');
  }

  if (Array.isArray(value)) return value.map(redact);

  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      result[key] = /authorization|cookie|set-cookie|token|password|secret|api[-_]?key/i.test(key)
        ? '[REDACTED]'
        : redact(item);
    }
    return result;
  }

  return value;
}

function safeHeaders(headers: Record<string, string>) {
  return redact(headers) as Record<string, string>;
}

function writeEvent(event: Record<string, unknown>) {
  fs.appendFileSync(jsonlPath, JSON.stringify(redact({
    timestamp: new Date().toISOString(),
    ...event
  })) + '\n', 'utf8');

  const type = String(event.type ?? 'event');
  const method = String(event.method ?? '');
  const status = String(event.status ?? '');
  const url = String(event.url ?? '');

  console.log(`[UAT AUDIT] ${type} ${method} ${status} ${url}`.trim());
}

const csvColumns = [
  'timestamp', 'type', 'method', 'url', 'resourceType',
  'status', 'statusText', 'durationMs',
  'requestHeaders', 'requestBody',
  'responseHeaders', 'responseBody', 'error'
];

function csvEscape(value: unknown): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value ?? '');
  return `"${String(text).replace(/"/g, '""')}"`;
}

fs.writeFileSync(csvPath, csvColumns.join(',') + '\n', 'utf8');

function writeCsv(row: Record<string, unknown>) {
  fs.appendFileSync(
    csvPath,
    csvColumns.map(column => csvEscape(row[column])).join(',') + '\n',
    'utf8'
  );
}

const requestTimes = new WeakMap<Request, number>();

test('Complete POSAPT UAT browser network and console audit', async ({ page, context }) => {
  test.setTimeout(16 * 60 * 1000);
  const captureRequest = async (request: Request) => {
    requestTimes.set(request, Date.now());

    let headers: Record<string, string> = {};
    let body: string | null = null;

    try {
      headers = safeHeaders(await request.allHeaders());
      body = request.postData();
    } catch {}

    const event = {
      type: 'request',
      method: request.method(),
      url: request.url(),
      resourceType: request.resourceType(),
      requestHeaders: headers,
      requestBody: body
    };

    writeEvent(event);

    writeCsv({
      timestamp: new Date().toISOString(),
      type: 'request',
      method: request.method(),
      url: request.url(),
      resourceType: request.resourceType(),
      requestHeaders: headers,
      requestBody: body
    });
  };

  const captureResponse = async (response: Response) => {
    const request = response.request();
    const started = requestTimes.get(request);
    const durationMs = started ? Date.now() - started : null;

    let responseHeaders: Record<string, string> = {};
    let responseBody: string | null = null;

    try {
      responseHeaders = safeHeaders(await response.allHeaders());

      const contentType = responseHeaders['content-type'] || '';
      const contentLength = Number(responseHeaders['content-length'] || 0);

      if (
        !/image|video|audio|font|octet-stream|pdf/i.test(contentType) &&
        (!contentLength || contentLength <= 250000)
      ) {
        const buffer = await response.body();
        if (buffer.length <= 250000) {
          responseBody = buffer.toString('utf8');
        }
      }
    } catch {
      responseBody = '[Body unavailable or not captured]';
    }

    const event = {
      type: 'response',
      method: request.method(),
      url: response.url(),
      resourceType: request.resourceType(),
      status: response.status(),
      statusText: response.statusText(),
      durationMs,
      responseHeaders,
      responseBody
    };

    writeEvent(event);

    writeCsv({
      timestamp: new Date().toISOString(),
      type: 'response',
      method: request.method(),
      url: response.url(),
      resourceType: request.resourceType(),
      status: response.status(),
      statusText: response.statusText(),
      durationMs,
      responseHeaders,
      responseBody
    });
  };

  const capturePage = (target: Page) => {
    target.on('console', message => {
      writeEvent({
        type: 'console',
        level: message.type(),
        text: message.text(),
        url: target.url()
      });
    });

    target.on('pageerror', error => {
      writeEvent({
        type: 'pageerror',
        error: error.message,
        stack: error.stack,
        url: target.url()
      });
    });

    target.on('crash', () => {
      writeEvent({ type: 'page-crash', url: target.url() });
    });

    target.on('framenavigated', frame => {
      if (frame === target.mainFrame()) {
        writeEvent({
          type: 'navigation',
          url: frame.url()
        });
      }
    });

    target.on('websocket', socket => {
      writeEvent({
        type: 'websocket-open',
        url: socket.url()
      });

      socket.on('framesent', frame => {
        writeEvent({
          type: 'websocket-sent',
          url: socket.url(),
          payload: frame.payload
        });
      });

      socket.on('framereceived', frame => {
        writeEvent({
          type: 'websocket-received',
          url: socket.url(),
          payload: frame.payload
        });
      });

      socket.on('close', () => {
        writeEvent({
          type: 'websocket-close',
          url: socket.url()
        });
      });

      socket.on('socketerror', error => {
        writeEvent({
          type: 'websocket-error',
          url: socket.url(),
          error
        });
      });
    });
  };

  context.on('request', captureRequest);
  context.on('response', captureResponse);

  context.on('requestfailed', request => {
    const error = request.failure()?.errorText ?? 'Unknown request failure';

    writeEvent({
      type: 'requestfailed',
      method: request.method(),
      url: request.url(),
      error
    });

    writeCsv({
      timestamp: new Date().toISOString(),
      type: 'requestfailed',
      method: request.method(),
      url: request.url(),
      error
    });
  });

  context.on('requestfinished', request => {
    writeEvent({
      type: 'requestfinished',
      method: request.method(),
      url: request.url()
    });
  });

  context.on('page', capturePage);
  capturePage(page);

  writeEvent({
    type: 'audit-start',
    baseUrl: BASE_URL,
    jsonlPath,
    csvPath
  });

  await page.goto(BASE_URL, {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });

  await page.screenshot({
    path: screenshotPath,
    fullPage: true
  });

  writeEvent({
    type: 'initial-screenshot',
    path: screenshotPath,
    pageTitle: await page.title(),
    currentUrl: page.url()
  });

  console.log('\n========== POSAPT UAT AUDIT STARTED ==========');
  console.log('Chrome is ready. Log in if required.');
  console.log('Browse all modules and use read-only actions.');
  console.log('Audit duration: 15 minutes.');
  console.log('Do not perform create, edit, update or delete operations.');
  console.log('JSONL:', jsonlPath);
  console.log('CSV:', csvPath);
  console.log('PNG:', screenshotPath);
  console.log('==============================================\n');

  await page.waitForTimeout(15 * 60 * 1000);

  writeEvent({
    type: 'audit-complete',
    finalUrl: page.url(),
    jsonlPath,
    csvPath,
    screenshotPath
  });

  await page.screenshot({
    path: path.join(OUTPUT, `uat-audit-final-${RUN_ID}.png`),
    fullPage: true
  });

  expect(fs.existsSync(jsonlPath)).toBeTruthy();
  expect(fs.existsSync(csvPath)).toBeTruthy();

  console.log('\n========== AUDIT COMPLETED ==========');
  console.log('JSONL:', jsonlPath);
  console.log('CSV:', csvPath);
  console.log('Initial screenshot:', screenshotPath);
  console.log('=====================================\n');
});

