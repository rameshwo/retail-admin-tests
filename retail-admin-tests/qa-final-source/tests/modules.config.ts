/**
 * One entry per module. Run `npm run discover` first, open modules.json,
 * then add each module here with its real path and form field labels.
 * Test data is prefixed with AUTO so it is easy to find/clean on UAT.
 */
export interface ModuleDef {
  name: string;
  path: string;
  /** field label/placeholder/name -> value */
  create: Record<string, string>;
  edit: Record<string, string>;
  /** key from `create` used to find the row in the list */
  identity: string;
  /** set false to skip delete (e.g. not allowed) */
  canDelete?: boolean;
  /** set true to skip entirely until configured */
  skip?: boolean;
}

const stamp = Date.now().toString().slice(-6);

export const modules: ModuleDef[] = [
  {
    name: 'Products', path: '/products', identity: 'Name',
    create: { Name: `AUTO Product ${stamp}`, Price: '10', SKU: `AUTO-${stamp}` },
    edit: { Name: `AUTO Product ${stamp} Edited`, Price: '15' },
  },
  {
    name: 'Categories', path: '/categories', identity: 'Name',
    create: { Name: `AUTO Category ${stamp}` },
    edit: { Name: `AUTO Category ${stamp} Edited` },
  },
  {
    name: 'Customers', path: '/customers', identity: 'Name',
    create: { Name: `AUTO Customer ${stamp}`, Email: `auto${stamp}@example.com`, Phone: '0400000000' },
    edit: { Name: `AUTO Customer ${stamp} Edited` },
  },
  {
    name: 'Stores', path: '/stores', identity: 'Name',
    create: { Name: `AUTO Store ${stamp}` },
    edit: { Name: `AUTO Store ${stamp} Edited` },
  },
  {
    name: 'Users', path: '/users', identity: 'Name',
    create: { Name: `AUTO User ${stamp}`, Email: `autouser${stamp}@example.com`, Password: 'Test@12345' },
    edit: { Name: `AUTO User ${stamp} Edited` },
  },
  // Add more modules here (Suppliers, Orders, Inventory, Discounts, Taxes, Reports...)
];
