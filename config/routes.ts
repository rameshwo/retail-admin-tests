export const UAT_BASE_URL =
  process.env.BASE_URL || 'https://uatretailadmin.posapt.au';

export const ROUTES = {
  overview: '/',
  sales: '/sales',
  products: '/products',
  inventory: '/inventory',
  labels: '/labels',
  priceChanges: '/price-changes',
  suppliers: '/suppliers',
  customers: '/customers',
  loyalty: '/loyalty',
  promotions: '/promotions',
  reports: '/reports',
  headOffice: '/head-office',
  payroll: '/payroll',
  staff: '/staffs',
  settings: '/settings',
} as const;
