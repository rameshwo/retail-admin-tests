/**
 * One entry per API resource. Paths are guesses based on the permission names;
 * a module whose list endpoint returns 404 is skipped automatically with a note.
 * Fix `path` and the payloads using api-endpoints.json / api-probe.json.
 */
export interface ApiModule {
  name: string;
  path: string;               // collection endpoint, e.g. /api/brand
  alt?: string[];             // other paths to try if `path` returns 404
  viewPermission: string;
  managePermission: string;
  create: Record<string, unknown>;
  update: Record<string, unknown>;
  idKey?: string;             // default 'id'
  canDelete?: boolean;
}

const t = Date.now().toString().slice(-6);

export const apiModules: ApiModule[] = [
  { name: 'Brands', path: '/api/brand', alt: ['/api/brands'], viewPermission: 'brand.view', managePermission: 'brand.manage',
    create: { name: `AUTO Brand ${t}` }, update: { name: `AUTO Brand ${t} Edited` } },
  { name: 'Categories', path: '/api/category', alt: ['/api/categories'], viewPermission: 'category.view', managePermission: 'category.manage',
    create: { name: `AUTO Category ${t}` }, update: { name: `AUTO Category ${t} Edited` } },
  { name: 'Customers', path: '/api/customer', alt: ['/api/customers'], viewPermission: 'customer.view', managePermission: 'customer.manage',
    create: { name: `AUTO Customer ${t}`, email: `auto${t}@example.com`, phone: '0400000000' },
    update: { name: `AUTO Customer ${t} Edited`, email: `auto${t}@example.com`, phone: '0400000000' } },
  { name: 'Suppliers', path: '/api/supplier', alt: ['/api/suppliers'], viewPermission: 'supplier.view', managePermission: 'supplier.manage',
    create: { name: `AUTO Supplier ${t}`, code: `AUTO-${t}` }, update: { name: `AUTO Supplier ${t} Edited`, code: `AUTO-${t}` } },
  { name: 'Promotions', path: '/api/promotion', alt: ['/api/promotions'], viewPermission: 'promotion.view', managePermission: 'promotion.manage',
    create: { name: `AUTO Promo ${t}` }, update: { name: `AUTO Promo ${t} Edited` } },
  { name: 'Roles', path: '/api/role', alt: ['/api/roles'], viewPermission: 'role.view', managePermission: 'role.manage',
    create: { name: `AUTO Role ${t}`, permissions: [] }, update: { name: `AUTO Role ${t} Edited`, permissions: [] } },
  { name: 'Users', path: '/api/user', alt: ['/api/users'], viewPermission: 'user.view', managePermission: 'user.manage',
    create: { fullName: `AUTO User ${t}`, email: `autouser${t}@example.com`, password: 'Test@12345' },
    update: { fullName: `AUTO User ${t} Edited`, email: `autouser${t}@example.com` } },
];
