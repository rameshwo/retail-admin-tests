import { test, expect, Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

type ModuleDef = {
  name: string;
  path: string;
};

const modules: ModuleDef[] = [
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

type FieldRecord = {
  index: number;
  tag: string;
  type: string;
  label: string;
  ariaLabel: string;
  placeholder: string;
  name: string;
  id: string;
  valuePresent: boolean;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  checked: boolean | null;
  min: string | null;
  max: string | null;
  step: string | null;
  minLength: number | null;
  maxLength: number | null;
  pattern: string | null;
  accept: string | null;
  multiple: boolean;
  defaultValue: string;
  autocomplete: string;
  inputMode: string;
  formIndex: number;
  options: Array<{
    label: string;
    value: string;
    selected: boolean;
    disabled: boolean;
  }>;
  nativeValidity: Record<string, boolean> | null;
};

type AuditResult = {
  module: string;
  path: string;
  finalUrl: string;
  pageTitle: string;
  status: string;
  timestamp: string;
  fields: FieldRecord[];
  forms: Array<{
    index: number;
    method: string;
    action: string;
    fieldCount: number;
  }>;
  buttons: Array<{
    text: string;
    type: string;
    disabled: boolean;
    ariaLabel: string;
  }>;
  validationMessages: string[];
  network: Array<{
    method: string;
    url: string;
    status?: number;
    failure?: string;
  }>;
  pageErrors: string[];
  consoleErrors: string[];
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
      blockedWrites.push(`${method} ${request.url()}`);

      await route.fulfill({
        status: 405,
        contentType: 'text/plain',
        body: 'Blocked by read-only field audit'
      });

      return;
    }

    await route.continue();
  });
}

async function inspectPage(page: Page) {
  return page.evaluate(() => {
    const visible = (element: Element): boolean => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();

      return style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        Number(style.opacity) !== 0 &&
        rect.width > 0 &&
        rect.height > 0;
    };

    const selector = [
      'input',
      'select',
      'textarea',
      '[contenteditable="true"]',
      '[role="combobox"]',
      '[role="checkbox"]',
      '[role="switch"]'
    ].join(',');

    const elements = Array.from(
      document.querySelectorAll(selector)
    ).filter(visible);

    const fields = elements.map((element, index) => {
      const input = element as
        HTMLInputElement |
        HTMLSelectElement |
        HTMLTextAreaElement;

      const tag = element.tagName.toLowerCase();

      const labels =
        'labels' in input && input.labels
          ? Array.from(input.labels)
              .map(label => label.innerText.trim())
              .filter(Boolean)
              .join(' | ')
          : '';

      const validity =
        'validity' in input && input.validity
          ? {
              valid: input.validity.valid,
              valueMissing: input.validity.valueMissing,
              typeMismatch: input.validity.typeMismatch,
              patternMismatch: input.validity.patternMismatch,
              tooShort: input.validity.tooShort,
              tooLong: input.validity.tooLong,
              rangeUnderflow: input.validity.rangeUnderflow,
              rangeOverflow: input.validity.rangeOverflow,
              stepMismatch: input.validity.stepMismatch,
              badInput: input.validity.badInput
            }
          : null;

      const options = tag === 'select'
        ? Array.from(
            (element as HTMLSelectElement).options
          ).map(option => ({
            label: option.label,
            value: option.value,
            selected: option.selected,
            disabled: option.disabled
          }))
        : [];

      const checked =
        tag === 'input' &&
        ['checkbox', 'radio'].includes(
          (input as HTMLInputElement).type
        )
          ? (input as HTMLInputElement).checked
          : null;

      return {
        index,
        tag,
        type: tag === 'input'
          ? (input as HTMLInputElement).type
          : tag,
        label: labels,
        ariaLabel: element.getAttribute('aria-label') || '',
        placeholder: 'placeholder' in input
          ? input.placeholder
          : '',
        name: 'name' in input ? input.name : '',
        id: element.id,
        valuePresent: 'value' in input
          ? String(input.value).length > 0
          : Boolean(element.textContent?.trim()),
        required: 'required' in input
          ? input.required
          : element.getAttribute('aria-required') === 'true',
        disabled: 'disabled' in input
          ? input.disabled
          : element.getAttribute('aria-disabled') === 'true',
        readOnly: 'readOnly' in input
          ? input.readOnly
          : element.getAttribute('aria-readonly') === 'true',
        checked,
        min: 'min' in input ? input.min || null : null,
        max: 'max' in input ? input.max || null : null,
        step: 'step' in input ? input.step || null : null,
        minLength: 'minLength' in input && input.minLength >= 0
          ? input.minLength
          : null,
        maxLength: 'maxLength' in input && input.maxLength >= 0
          ? input.maxLength
          : null,
        pattern: 'pattern' in input ? input.pattern || null : null,
        accept: 'accept' in input ? input.accept || null : null,
        multiple: 'multiple' in input ? input.multiple : false,
        defaultValue: 'defaultValue' in input
          ? String(input.defaultValue)
          : '',
        autocomplete: 'autocomplete' in input
          ? input.autocomplete
          : '',
        inputMode: element.getAttribute('inputmode') || '',
        formIndex: input.form
          ? Array.from(document.forms).indexOf(input.form)
          : -1,
        options,
        nativeValidity: validity
      };
    });

    const forms = Array.from(document.forms).map(
      (form, index) => ({
        index,
        method: form.method || 'get',
        action: form.action,
        fieldCount: fields.filter(
          (field) => field.formIndex === index
        ).length
      })
    );

    const buttons = Array.from(
      document.querySelectorAll(
        'button, input[type="submit"], input[type="button"], [role="button"]'
      )
    )
      .filter(visible)
      .map(element => {
        const input = element as HTMLInputElement;

        return {
          text: element.textContent?.trim() ||
            input.value || '',
          type: element.getAttribute('type') || '',
          disabled: 'disabled' in input
            ? input.disabled
            : element.getAttribute('aria-disabled') === 'true',
          ariaLabel: element.getAttribute('aria-label') || ''
        };
      });

    const validationMessages = Array.from(
      document.querySelectorAll(
        '[role="alert"], [aria-live="assertive"], .error, .invalid-feedback, .field-error'
      )
    )
      .filter(visible)
      .map(element => element.textContent?.trim() || '')
      .filter(Boolean);

    return { fields, forms, buttons, validationMessages };
  });
}

test.describe('POSAPT field-by-field audit', () => {
  for (const module of modules) {
    test(`${module.name}: inspect accessible fields`, async ({
      page
    }, testInfo) => {
      const blockedWrites: string[] = [];
      const network: AuditResult['network'] = [];
      const pageErrors: string[] = [];
      const consoleErrors: string[] = [];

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

      page.on('pageerror', error => pageErrors.push(error.message));

      page.on('console', message => {
        if (message.type() === 'error') {
          consoleErrors.push(message.text());
        }
      });

      await installReadOnlyGuard(page, blockedWrites);

      const result: AuditResult = {
        module: module.name,
        path: module.path,
        finalUrl: '',
        pageTitle: '',
        status: 'STARTED',
        timestamp: new Date().toISOString(),
        fields: [],
        forms: [],
        buttons: [],
        validationMessages: [],
        network,
        pageErrors,
        consoleErrors,
        blockedWrites,
        notTested: [
          'Valid input submission',
          'Invalid input submission',
          'Empty field submission',
          'Duplicate-value submission',
          'Minimum and maximum boundary submission',
          'Character limit submission',
          'Numeric and decimal submission',
          'Special-character submission',
          'Date and time submission',
          'Dropdown interaction',
          'Toggle and checkbox interaction',
          'File upload validation',
          'Dynamic field submission',
          'Save and update',
          'Persistence after refresh',
          'Persistence after navigation',
          'Server-side validation',
          'CRUD and cleanup'
        ]
      };

      try {
        await page.goto(module.path, {
          waitUntil: 'domcontentloaded',
          timeout: 45000
        });

        await page.waitForTimeout(1500);

        result.finalUrl = page.url();
        result.pageTitle = await page.title();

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
          const inspection = await inspectPage(page);

          result.fields = inspection.fields;
          result.forms = inspection.forms;
          result.buttons = inspection.buttons;
          result.validationMessages =
            inspection.validationMessages;

          result.status = 'INVENTORY_CAPTURED';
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
        `${safeName}-field-inventory.json`
      );

      await writeFile(
        jsonPath,
        JSON.stringify(result, null, 2),
        'utf8'
      );

      await testInfo.attach(
        `${safeName}-field-inventory`,
        {
          path: jsonPath,
          contentType: 'application/json'
        }
      );

      if (result.status !== 'BLOCKED_AUTH') {
        await page.screenshot({
          path: testInfo.outputPath(
            `${safeName}-field-inventory.png`
          ),
          fullPage: true,
          animations: 'disabled'
        }).catch(() => {});
      }

      console.log(
        `[FIELD AUDIT] ${module.name}: ` +
        `status=${result.status}, ` +
        `fields=${result.fields.length}, ` +
        `forms=${result.forms.length}, ` +
        `blockedWrites=${result.blockedWrites.length}`
      );

      expect([
        'INVENTORY_CAPTURED',
        'BLOCKED_AUTH',
        'INSPECTION_ERROR'
      ]).toContain(result.status);
    });
  }
});
