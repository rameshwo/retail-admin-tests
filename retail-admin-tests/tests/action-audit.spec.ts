import { test, expect, Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const modules = [
  { name: 'Overview', path: '/' },
  { name: 'Sales', path: '/sales' },
  { name: 'Products', path: '/products' },
  { name: 'Inventory', path: '/inventory' },
  { name: 'Labels', path: '/labels' },
  { name: 'Price changes', path: '/price-changes' },
  { name: 'Suppliers', path: '/suppliers' },
  { name: 'Customers', path: '/customers' },
  { name: 'Loyalty', path: '/loyalty' },
  { name: 'Promotions', path: '/promotions' },
  { name: 'Reports', path: '/reports' },
  { name: 'Head office', path: '/head-office' },
  { name: 'Payroll', path: '/payroll' },
  { name: 'Staff', path: '/staffs' },
  { name: 'Settings', path: '/settings' },
  { name: 'Integrations', path: '/integrations' },
  { name: 'Migration', path: '/migration' }
];

type ActionRecord = {
  index: number;
  tag: string;
  role: string;
  text: string;
  ariaLabel: string;
  title: string;
  testId: string;
  href: string;
  type: string;
  visible: boolean;
  enabled: boolean;
  disabled: boolean;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;
  pointerEvents: string;
  cursor: string;
  accessibleName: string;
  classification: string;
  clickTest: string;
  functionalTest: string;
};

type ActionAudit = {
  module: string;
  path: string;
  finalUrl: string;
  status: string;
  timestamp: string;
  actions: ActionRecord[];
  pageErrors: string[];
  consoleErrors: string[];
  network: Array<{
    method: string;
    url: string;
    status?: number;
    failure?: string;
  }>;
  blockedWrites: string[];
  notTested: string[];
};

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

async function installReadOnlyGuard(
  page: Page,
  blockedWrites: string[]
) {
  await page.route('**/*', async route => {
    const request = route.request();
    const method = request.method().toUpperCase();

    if (!safeMethods.has(method)) {
      blockedWrites.push(
        `${method} ${request.url()}`
      );

      await route.fulfill({
        status: 405,
        contentType: 'text/plain',
        body: 'Blocked by read-only action audit'
      });

      return;
    }

    await route.continue();
  });
}

async function inspectActions(page: Page) {
  return page.evaluate(() => {
    const selector = [
      'button',
      'a',
      '[role="button"]',
      '[role="link"]',
      '[role="menuitem"]',
      '[role="tab"]',
      '[role="switch"]',
      '[role="checkbox"]',
      '[role="radio"]',
      '[role="option"]',
      '[role="combobox"]',
      '[onclick]',
      '[tabindex]:not([tabindex="-1"])',
      'input[type="button"]',
      'input[type="submit"]',
      'input[type="reset"]'
    ].join(',');

    const elements = Array.from(
      document.querySelectorAll(selector)
    );

    const visible = (element: Element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();

      return style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        Number(style.opacity) !== 0 &&
        rect.width > 0 &&
        rect.height > 0;
    };

    const unique = Array.from(new Set(elements));

    return unique.filter(visible).map((element, index) => {
      const html = element as HTMLElement;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const tag = element.tagName.toLowerCase();
      const role = element.getAttribute('role') || '';
      const text = (
        element.textContent ||
        (element as HTMLInputElement).value ||
        ''
      ).trim().replace(/\s+/g, ' ').slice(0, 250);

      const disabled =
        ('disabled' in html &&
          Boolean((html as HTMLButtonElement).disabled)) ||
        element.getAttribute('aria-disabled') === 'true';

      const href = element instanceof HTMLAnchorElement
        ? element.href
        : '';

      const accessibleName =
        element.getAttribute('aria-label') ||
        element.getAttribute('title') ||
        text;

      const description = (
        accessibleName + ' ' +
        element.getAttribute('data-testid') + ' ' +
        tag + ' ' + role
      ).toLowerCase();

      const risky = [
        'delete', 'remove', 'save', 'update', 'create',
        'add', 'submit', 'confirm', 'post to stock',
        'import', 'upload', 'activate', 'deactivate',
        'enable', 'disable', 'sync', 'payroll',
        'register', 'checkout', 'payment'
      ];

      const classification = risky.some(word =>
        description.includes(word)
      ) ? 'MUTATION_OR_HIGH_IMPACT_REVIEW' : 'REVIEW_BEFORE_CLICK';

      return {
        index,
        tag,
        role,
        text,
        ariaLabel: element.getAttribute('aria-label') || '',
        title: element.getAttribute('title') || '',
        testId: element.getAttribute('data-testid') || '',
        href,
        type: element.getAttribute('type') || '',
        visible: true,
        enabled: !disabled,
        disabled,
        boundingBox: {
          x: Math.round(rect.x),
          y: Math.round(rect.y),
          width: Math.round(rect.width),
          height: Math.round(rect.height)
        },
        pointerEvents: style.pointerEvents,
        cursor: style.cursor,
        accessibleName,
        classification,
        clickTest: disabled
          ? 'BLOCKED_DISABLED'
          : style.pointerEvents === 'none'
            ? 'NOT_POINTER_INTERACTIVE'
            : 'CANDIDATE_ONLY_NOT_CLICKED',
        functionalTest: 'NOT_TESTED'
      };
    });
  });
}

test.describe('POSAPT button and action inventory', () => {
  for (const module of modules) {
    test(`${module.name}: inspect visible actions`, async ({
      page
    }, testInfo) => {
      const blockedWrites: string[] = [];
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];
      const network: ActionAudit['network'] = [];

      page.on('request', request => {
        network.push({
          method: request.method(),
          url: request.url()
        });
      });

      page.on('response', response => {
        const entry = [...network].reverse().find(
          item => item.url === response.url() &&
            item.status === undefined
        );
        if (entry) entry.status = response.status();
      });

      page.on('requestfailed', request => {
        const entry = [...network].reverse().find(
          item => item.url === request.url() &&
            item.failure === undefined
        );
        if (entry) {
          entry.failure =
            request.failure()?.errorText || 'Request failed';
        }
      });

      page.on('pageerror', error =>
        pageErrors.push(error.message)
      );

      page.on('console', message => {
        if (message.type() === 'error') {
          consoleErrors.push(message.text());
        }
      });

      await installReadOnlyGuard(page, blockedWrites);

      const result: ActionAudit = {
        module: module.name,
        path: module.path,
        finalUrl: '',
        status: 'STARTED',
        timestamp: new Date().toISOString(),
        actions: [],
        pageErrors,
        consoleErrors,
        network,
        blockedWrites,
        notTested: [
          'Actual button clicks',
          'Correct operation and resulting data',
          'Success and error feedback after action',
          'Persistence after refresh',
          'Persistence after navigation',
          'Duplicate-action prevention',
          'Create, edit, update, delete',
          'Import, export, upload, download',
          'Print and sync operations',
          'Confirmation and cancellation workflows'
        ]
      };

      try {
        await page.goto(module.path, {
          waitUntil: 'domcontentloaded',
          timeout: 45000
        });

        await page.waitForTimeout(1500);

        result.finalUrl = page.url();

        const passwordVisible = await page
          .locator('input[type="password"]')
          .isVisible()
          .catch(() => false);

        if (
          /\/login(?:[/?#]|$)/i.test(page.url()) ||
          passwordVisible
        ) {
          result.status = 'BLOCKED_AUTH';
        } else {
          result.actions = await inspectActions(page);
          result.status = 'ACTION_INVENTORY_CAPTURED';
        }
      } catch (error) {
        result.status = 'INSPECTION_ERROR';
        pageErrors.push(
          error instanceof Error ? error.message : String(error)
        );
      }

      result.finalUrl = page.url();
      result.network = network;
      result.pageErrors = pageErrors;
      result.consoleErrors = consoleErrors;
      result.blockedWrites = blockedWrites;

      const safeName = module.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      const jsonPath = testInfo.outputPath(
        `${safeName}-action-inventory.json`
      );

      await writeFile(
        jsonPath,
        JSON.stringify(result, null, 2),
        'utf8'
      );

      await testInfo.attach(
        `${safeName}-action-inventory`,
        {
          path: jsonPath,
          contentType: 'application/json'
        }
      );

      if (result.status !== 'BLOCKED_AUTH') {
        await page.screenshot({
          path: testInfo.outputPath(
            `${safeName}-action-inventory.png`
          ),
          fullPage: true,
          animations: 'disabled'
        }).catch(() => {});
      }

      console.log(
        `[ACTION AUDIT] ${module.name}: ` +
        `status=${result.status}, ` +
        `actions=${result.actions.length}, ` +
        `disabled=${result.actions.filter(a => a.disabled).length}, ` +
        `reviewRequired=${result.actions.filter(a =>
          a.classification === 'MUTATION_OR_HIGH_IMPACT_REVIEW'
        ).length}, ` +
        `blockedWrites=${result.blockedWrites.length}`
      );

      expect([
        'ACTION_INVENTORY_CAPTURED',
        'BLOCKED_AUTH',
        'INSPECTION_ERROR'
      ]).toContain(result.status);
    });
  }
});
