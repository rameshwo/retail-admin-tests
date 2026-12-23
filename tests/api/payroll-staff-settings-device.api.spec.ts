import { test, expect } from '@playwright/test';
import { createSession, disposeSession, Session } from './api-helpers';

let s: Session;
test.beforeAll(async () => { s = await createSession(); });
test.afterAll(async () => { await disposeSession(s); });

async function getJson(path: string) {
  const response = await s.ctx.get(path);
  expect(response.status(), path).toBe(200);
  expect(response.headers()['content-type'], path).toContain('json');
  return response.json();
}

function expectPage(body: any, pageSize = 10) {
  expect(body.page).toBe(1);
  expect(body.pageSize).toBe(pageSize);
  expect(typeof body.total).toBe('number');
  expect(body.total).toBeGreaterThanOrEqual(0);
  expect(Array.isArray(body.data)).toBe(true);
}

test.describe('Payroll and roster reads', () => {
  test('payroll form data exposes employment, pay, shift, entry, request and leave options', async () => {
    const data = await getJson('/api/form-data/payroll');
    for (const key of ['locations', 'employees', 'candidates', 'breaks', 'employmentTypes', 'payBases', 'payCycles', 'shiftStatuses', 'entryStatuses', 'requestTypes', 'requestStatuses', 'leaveTypes'])
      expect(Array.isArray(data[key]), key).toBe(true);
    expect(data.employmentTypes.map((x: any) => x.label)).toEqual(expect.arrayContaining(['Full time', 'Part time', 'Casual']));
    expect(data.payBases.map((x: any) => x.value)).toEqual(expect.arrayContaining(['not_configured', 'hourly', 'salary']));
    expect(data.payCycles.map((x: any) => x.value)).toEqual(expect.arrayContaining(['weekly', 'fortnightly', 'monthly']));
    expect(data.shiftStatuses.map((x: any) => x.value)).toEqual(expect.arrayContaining(['draft', 'published', 'cancelled']));
    expect(data.entryStatuses.map((x: any) => x.label)).toEqual(expect.arrayContaining(['Pending', 'Approved', 'Sent back', 'Cancelled']));
    expect(data.requestTypes.map((x: any) => x.value)).toEqual(expect.arrayContaining(['time_off', 'availability', 'shift_change', 'hours_correction']));
    expect(data.leaveTypes.map((x: any) => x.value)).toEqual(expect.arrayContaining(['annual', 'sick', 'carers', 'unpaid', 'other']));
    for (const key of ['canManage', 'canApprove', 'canExport', 'canChangeSettings']) expect(typeof data[key], key).toBe('boolean');
  });

  test('configured payroll breaks distinguish paid and unpaid time', async () => {
    const data = await getJson('/api/form-data/payroll');
    const meal = data.breaks.find((x: any) => /meal/i.test(x.name));
    const rest = data.breaks.find((x: any) => /rest/i.test(x.name));
    expect(meal).toBeTruthy();
    expect(meal.minutes).toBe(30);
    expect(meal.isPaid).toBe(false);
    expect(rest).toBeTruthy();
    expect(rest.minutes).toBe(15);
    expect(rest.isPaid).toBe(true);
  });

  test('employee list is paged and inactive filter is accepted', async () => {
    const data = await getJson('/api/employee?page=1&pageSize=10&isActive=true');
    expectPage(data);
    for (const employee of data.data) expect(employee && typeof employee).toBe('object');
  });

  test('roster response has a valid week range and shift summary', async () => {
    const data = await getJson('/api/roster-shift?weekStart=2026-12-14');
    expect(data.weekStart).toBe('2026-12-14');
    expect(typeof data.weekEnd).toBe('string');
    expect(Array.isArray(data.shifts)).toBe(true);
    for (const key of ['draftCount', 'publishedCount', 'workedMinutes', 'today'])
      expect(data[key]).toBeDefined();
    for (const key of ['draftCount', 'publishedCount', 'workedMinutes']) {
      expect(Number.isFinite(data[key]), key).toBe(true);
      expect(data[key]).toBeGreaterThanOrEqual(0);
    }
  });

  test('time-entry list and summary have valid shapes', async () => {
    const [list, summary] = await Promise.all([
      getJson('/api/time-entry?page=1&pageSize=10'),
      getJson('/api/time-entry/summary'),
    ]);
    expectPage(list);
    for (const key of ['count', 'workedMinutes', 'overtimeMinutes']) {
      expect(Number.isFinite(summary[key]), key).toBe(true);
      expect(summary[key]).toBeGreaterThanOrEqual(0);
    }
  });
});

test.describe('Staff and roles', () => {
  test('staff list is paged and owner accounts remain separate from employees', async () => {
    const data = await getJson('/api/staff?page=1&pageSize=10');
    expectPage(data);
    for (const staff of data.data) {
      expect(typeof staff.isEmployee).toBe('boolean');
      expect(typeof staff.isOwner).toBe('boolean');
      if (staff.isOwner) expect(staff.isEmployee, 'owner is not implicitly a payroll employee').toBe(false);
    }
  });

  test('role list is paged and locked system roles are identified', async () => {
    const data = await getJson('/api/role?page=1&pageSize=10');
    expectPage(data);
    for (const role of data.data) {
      expect(typeof role.isSystem).toBe('boolean');
      expect(typeof role.isLocked).toBe('boolean');
      if (role.isLocked) expect(role.isSystem).toBe(true);
    }
    const admin = data.data.find((x: any) => /admin/i.test(x.name));
    if (admin) expect(admin.isLocked).toBe(true);
  });
});

test.describe('Product and general settings reads', () => {
  test('item-field settings have valid field metadata and configured product fields', async () => {
    const data = await getJson('/api/settings/item-field');
    expect(data.industryName).toBeTruthy();
    expect(Array.isArray(data.fields)).toBe(true);
    expect(data.fields.length).toBeGreaterThan(0);
    for (const field of data.fields) {
      for (const key of ['id', 'key', 'label', 'dataType', 'appliesTo']) expect(field[key]).toBeTruthy();
      expect(typeof field.isVisible).toBe('boolean');
      expect(typeof field.isRequired).toBe('boolean');
      expect(Array.isArray(field.options)).toBe(true);
    }
    if (/general retail/i.test(data.industryName) && data.fields.some((x: any) => /age|safety/i.test(x.label))) {
      test.info().annotations.push({ type: 'configuration-review', description: 'General Retail includes age-grading or product-safety fields; confirm they fit the intended catalogue.' });
    }
  });

  test('settings form data provides location, stock area, unit and custom-field options', async () => {
    const data = await getJson('/api/form-data/settings');
    for (const key of ['channels', 'locations', 'stockLocations', 'areaTypes', 'sectionTypes', 'unitKinds', 'itemFieldTypes', 'itemFieldLevels'])
      expect(Array.isArray(data[key]), key).toBe(true);
    expect(data.areaTypes.length).toBeGreaterThan(0);
    expect(data.sectionTypes.length).toBeGreaterThan(0);
    expect(data.itemFieldLevels.length).toBeGreaterThan(0);
  });

  test('unit list includes conversion factors, one default and product-specific pack units', async () => {
    const units = await getJson('/api/settings/unit');
    expect(Array.isArray(units)).toBe(true);
    expect(units).toHaveLength(15);
    expect(new Set(units.map((x: any) => x.id)).size).toBe(units.length);
    expect(units.filter((x: any) => x.isDefault)).toHaveLength(1);
    const byName = new Map(units.map((x: any) => [String(x.name).toLowerCase(), x]));
    expect((byName.get('pair') as any).factor).toBe(2);
    expect((byName.get('dozen') as any).factor).toBe(12);
    expect((byName.get('gram') as any).factor).toBe(1);
    expect((byName.get('kilogram') as any).factor).toBe(1000);
    expect((byName.get('millilitre') as any).factor).toBe(1);
    expect((byName.get('litre') as any).factor).toBe(1000);
    expect((byName.get('centimetre') as any).factor).toBe(0.01);
    expect((byName.get('metre') as any).factor).toBe(1);
    for (const name of ['pack', 'inner', 'case', 'carton', 'box'])
      expect((byName.get(name) as any).factor, `${name} is configured per product`).toBeNull();
  });

  test('stock-area settings endpoint returns data for the account location', async () => {
    const locations = s.account.locations || [];
    expect(locations.length).toBeGreaterThan(0);
    const locationId = locations[0].id;
    const areas = await getJson(`/api/settings/stock-area?locationId=${encodeURIComponent(locationId)}`);
    expect(Array.isArray(areas)).toBe(true);
    for (const area of areas) {
      expect(area && typeof area).toBe('object');
      expect(area.locationId).toBe(locationId);
    }
  });

  test('tax settings reference the default rate and use valid non-negative rates', async () => {
    const data = await getJson('/api/settings/tax');
    expect(typeof data.registered).toBe('boolean');
    expect(typeof data.pricesIncludeTax).toBe('boolean');
    expect(Array.isArray(data.rates)).toBe(true);
    expect(data.rates.some((x: any) => x.id === data.defaultTaxClassId)).toBe(true);
    for (const rate of data.rates) {
      expect(rate.name).toBeTruthy();
      expect(rate.ratePercent).toBeGreaterThanOrEqual(0);
      expect(typeof rate.skuCount).toBe('number');
      expect(rate.skuCount).toBeGreaterThanOrEqual(0);
    }
    expect(data.rates.some((x: any) => /gst/i.test(x.name) && x.ratePercent === 10)).toBe(true);
    expect(data.rates.some((x: any) => /free/i.test(x.name) && x.ratePercent === 0)).toBe(true);
  });

  test('tax-inclusive GST example reconciles to the configured 10 percent rate', async () => {
    const data = await getJson('/api/settings/tax');
    const gstRate = data.rates.find((x: any) => /gst/i.test(x.name) && x.ratePercent === 10);
    expect(gstRate).toBeTruthy();
    const inclusive = 110;
    const rate = gstRate.ratePercent / 100;
    const tax = inclusive * rate / (1 + rate);
    expect(Number(tax.toFixed(2))).toBe(10);
    expect(Number((inclusive - tax).toFixed(2))).toBe(100);
  });

  test('reporting-group settings return a list, including the valid empty state', async () => {
    const groups = await getJson('/api/settings/reporting-group');
    expect(Array.isArray(groups)).toBe(true);
    for (const group of groups) expect(group && typeof group).toBe('object');
  });

  test('service-charge and refund-reason settings return list shapes, including valid empty states', async () => {
    for (const path of ['/api/settings/service-charge', '/api/settings/refund-reason']) {
      const data = await getJson(path);
      expect(Array.isArray(data), path).toBe(true);
      for (const item of data) expect(item && typeof item).toBe('object');
    }
  });

  test('order-type settings include a single active default', async () => {
    const data = await getJson('/api/settings/order-type');
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThan(0);
    expect(data.filter((x: any) => x.isDefault && x.isActive)).toHaveLength(1);
    for (const item of data) {
      expect(item.name).toBeTruthy();
      expect(typeof item.isActive).toBe('boolean');
      expect(typeof item.isDefault).toBe('boolean');
    }
  });
});

test.describe('POS devices and registers', () => {
  test('device form data lists supported printers, paper sizes and configured resources', async () => {
    const data = await getJson('/api/form-data/device');
    for (const key of ['printerTypes', 'paperWidths', 'locations', 'printers', 'registers'])
      expect(Array.isArray(data[key]), key).toBe(true);
    expect(data.printerTypes.map((x: any) => x.name)).toEqual(expect.arrayContaining(['Ethernet', 'Bluetooth', 'USB']));
    expect(data.paperWidths.map((x: any) => x.name)).toEqual(expect.arrayContaining(['80mm', '50mm']));
  });
test('staff list is paged and owner/employee flags have valid types', async () => {
  const data = await getJson('/api/staff?page=1&pageSize=10');
  expectPage(data);

  for (const staff of data.data) {
    expect(typeof staff.isEmployee).toBe('boolean');
    expect(typeof staff.isOwner).toBe('boolean');
  }
});
  test('register list supports paging and optional location filter', async () => {
    const locationId = s.account.locations[0].id;
    const [all, filtered] = await Promise.all([
      getJson('/api/device/register?page=1&pageSize=10'),
      getJson(`/api/device/register?page=1&pageSize=10&locationId=${encodeURIComponent(locationId)}`),
    ]);
    expectPage(all);
    expectPage(filtered);
    for (const register of filtered.data) expect(register.locationId).toBe(locationId);
  });

  for (const [path, resource] of [
    ['/api/device/pos-device?page=1&pageSize=10', 'POS device'],
    ['/api/device/printer?page=1&pageSize=10', 'printer'],
    ['/api/receipt-template?page=1&pageSize=10', 'receipt template'],
  ] as const) {
    test(`${resource} list has a valid paged response`, async () => {
      const data = await getJson(path);
      expectPage(data);
      for (const item of data.data) expect(item && typeof item).toBe('object');
    });
  }
});

const anonReads = [
  ['/api/form-data/payroll', 'payroll form data'],
  ['/api/employee?page=1&pageSize=10&isActive=true', 'employee list'],
  ['/api/roster-shift?weekStart=2026-12-14', 'roster'],
  ['/api/time-entry?page=1&pageSize=10', 'time entries'],
  ['/api/time-entry/summary', 'time-entry summary'],
  ['/api/staff?page=1&pageSize=10', 'staff'],
  ['/api/role?page=1&pageSize=10', 'roles'],
  ['/api/settings/item-field', 'item-field settings'],
  ['/api/form-data/settings', 'general settings form data'],
  ['/api/settings/unit', 'units'],
  ['/api/settings/tax', 'tax settings'],
  ['/api/settings/stock-area?locationId=invalid', 'stock areas'],
  ['/api/settings/reporting-group', 'reporting groups'],
  ['/api/settings/service-charge', 'service-charge settings'],
  ['/api/settings/order-type', 'order-type settings'],
  ['/api/settings/refund-reason', 'refund-reason settings'],
  ['/api/device/register?page=1&pageSize=10', 'registers'],
  ['/api/device/pos-device?page=1&pageSize=10', 'POS devices'],
  ['/api/device/printer?page=1&pageSize=10', 'printers'],
  ['/api/receipt-template?page=1&pageSize=10', 'receipt templates'],
  ['/api/form-data/device', 'device form data'],
] as const;

for (const [path, name] of anonReads) {
  test(`anonymous caller cannot read ${name}`, async () => {
    const response = await s.anon.get(path);
    expect([401, 403]).toContain(response.status());
  });
}

const invalidPaging = [
  ['/api/employee', 'employees'],
  ['/api/time-entry', 'time entries'],
  ['/api/staff', 'staff'],
  ['/api/role', 'roles'],
  ['/api/device/register', 'registers'],
  ['/api/device/pos-device', 'POS devices'],
  ['/api/device/printer', 'printers'],
  ['/api/receipt-template', 'receipt templates'],
] as const;

for (const [path, name] of invalidPaging) {
  test(`invalid ${name} pagination does not cause a server error`, async () => {
    const response = await s.ctx.get(`${path}?page=-1&pageSize=0`);
    expect(response.status()).toBeLessThan(500);
  });
}
