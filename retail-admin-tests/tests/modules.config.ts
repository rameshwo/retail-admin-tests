/**
 * Read-only UI module routes. Do not add create/update/delete payloads here.
 * Mutating workflows are intentionally excluded from UAT automation.
 */
export interface ModuleDef { name: string; path: string; }
export const modules: ModuleDef[] = [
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
];
