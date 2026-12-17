/**
 * Every module from the account's permission list (brand.view, gift_card.manage, ...).
 * `key`      -> tag used to run one module:  npm run module -- @brand
 * `api`      -> candidate list endpoints (first non-404 wins). Fix with real paths as you learn them.
 * `ui`       -> regex for the sidebar link text.
 */
export interface ModuleEntry {
  key: string;
  label: string;
  permission: string;      // permission prefix, e.g. "brand" -> brand.view / brand.manage
  api: string[];
  ui: RegExp;
}

export const MODULES: ModuleEntry[] = [
  { key: 'overview',   label: 'Overview',         permission: 'overview',          api: ['/api/overview', '/api/dashboard', '/api/overview/summary', '/api/dashboard/summary', '/api/home/summary', '/api/analytics/overview'], ui: /overview|dashboard/i },
  { key: 'product',    label: 'Products',         permission: 'product',           api: ['/api/product?page=1&pageSize=5'], ui: /products?/i },
  { key: 'category',   label: 'Categories',       permission: 'category',          api: ['/api/category', '/api/categories'], ui: /categor/i },
  { key: 'brand',      label: 'Brands',           permission: 'brand',             api: ['/api/brand', '/api/brands'], ui: /brands?/i },
  { key: 'supplier',   label: 'Suppliers',        permission: 'supplier',          api: ['/api/supplier', '/api/suppliers'], ui: /suppliers?/i },
  { key: 'customer',   label: 'Customers',        permission: 'customer',          api: ['/api/customer', '/api/customers'], ui: /^customers?$/i },
  { key: 'customer_account', label: 'Customer accounts', permission: 'customer_account', api: ['/api/customer-account', '/api/customer-accounts'], ui: /account/i },
  { key: 'inventory',  label: 'Inventory',        permission: 'inventory',         api: ['/api/inventory', '/api/inventory/summary', '/api/stock', '/api/stock-on-hand', '/api/stock-movement', '/api/stock-adjustment', '/api/stocktake', '/api/inventory/stock', '/api/inventory/levels', '/api/stock-transfer', '/api/stock-take'], ui: /inventory|stock/i },
  { key: 'purchasing', label: 'Purchasing',       permission: 'purchasing',        api: ['/api/purchase-order', '/api/purchasing', '/api/purchase-orders'], ui: /purchas/i },
  { key: 'price_change', label: 'Price changes',  permission: 'price_change',      api: ['/api/price-change', '/api/price-changes'], ui: /price change/i },
  { key: 'promotion',  label: 'Promotions',       permission: 'promotion',         api: ['/api/promotion', '/api/promotions'], ui: /promotion/i },
  { key: 'gift_card',  label: 'Gift cards',       permission: 'gift_card',         api: ['/api/gift-card', '/api/gift-cards'], ui: /gift/i },
  { key: 'loyalty',    label: 'Loyalty',          permission: 'loyalty',           api: ['/api/loyalty', '/api/loyalty/summary', '/api/loyalty-program', '/api/loyalty/program', '/api/loyalty/members', '/api/loyalty-member', '/api/loyalty/settings', '/api/loyalty/tiers'], ui: /loyalty/i },
  { key: 'store_credit', label: 'Store credit',   permission: 'store_credit',      api: ['/api/store-credit', '/api/store-credits'], ui: /store credit/i },
  { key: 'sales',      label: 'Sales',            permission: 'sales',             api: ['/api/sale', '/api/sales', '/api/sale/summary', '/api/sales/summary', '/api/order', '/api/orders', '/api/sales-history', '/api/sale-history', '/api/transaction'], ui: /^sales$/i },
  { key: 'pos',        label: 'POS',              permission: 'pos',               api: ['/api/pos', '/api/pos/sale-history', '/api/sale-history', '/api/pos/sales', '/api/pos/register', '/api/register', '/api/terminal', '/api/pos/settings', '/api/device'], ui: /pos|sale history/i },
  { key: 'report',     label: 'Reports',          permission: 'report',            api: ['/api/report', '/api/reports', '/api/report/summary', '/api/report/sales', '/api/report/list', '/api/reporting'], ui: /report/i },
  { key: 'payroll',    label: 'Payroll',          permission: 'payroll',           api: ['/api/payroll', '/api/payroll/runs', '/api/payroll-run', '/api/payroll/summary', '/api/pay-run', '/api/employee', '/api/employees', '/api/timesheet'], ui: /payroll/i },
  { key: 'metal_price', label: 'Metal prices',    permission: 'metal_price',       api: ['/api/metal-price', '/api/metal-prices'], ui: /metal/i },
  { key: 'recall',     label: 'Recalls',          permission: 'recall',            api: ['/api/recall', '/api/recalls'], ui: /recall/i },
  { key: 'label',      label: 'Label printing',   permission: 'label',             api: ['/api/label', '/api/labels', '/api/label/templates', '/api/label-template', '/api/label-templates', '/api/label/queue', '/api/label-print'], ui: /label/i },
  { key: 'location_settings', label: 'Location settings', permission: 'location_settings', api: ['/api/location', '/api/location-settings', '/api/locations'], ui: /location|store settings/i },
  { key: 'head_office', label: 'Head office',     permission: 'head_office',       api: ['/api/head-office', '/api/head-office/summary', '/api/headoffice', '/api/location-group', '/api/location-groups', '/api/area', '/api/areas', '/api/business', '/api/business/current'], ui: /head office/i },
  { key: 'migration', label: 'Migration', permission: 'migration', api: [], ui: /migration/i },
  { key: 'role',       label: 'Roles',            permission: 'role',              api: ['/api/role', '/api/roles'], ui: /roles?/i },
  { key: 'user',       label: 'Users',            permission: 'user',              api: ['/api/user', '/api/users', '/api/staff', '/api/team', '/api/team-member', '/api/account/users', '/api/business/users', '/api/user/list'], ui: /^users?$/i },
];
