require('dotenv/config');
const { spawnSync } = require('child_process');

const required = ['PRODUCT_COLLECTION_PATH', 'PRODUCT_ITEM_PATH', 'PRODUCT_ID_PATH'];
const missing = required.filter(key => !process.env[key]);
if (process.env.ALLOW_PRODUCT_MUTATIONS !== 'true' || missing.length) {
  console.error(`Product lifecycle blocked. Set ALLOW_PRODUCT_MUTATIONS=true and confirm ${missing.length ? missing.join(', ') : 'the disposable UAT product and cleanup plan'} before running.`);
  process.exit(2);
}
if (!/^\/api\/product(?:\/|$)/.test(process.env.PRODUCT_COLLECTION_PATH) || !/^\/api\/product\/.*\{id\}/.test(process.env.PRODUCT_ITEM_PATH)) {
  console.error('Product lifecycle blocked: configured collection/item paths must be confirmed /api/product routes and the item path must contain {id}.');
  process.exit(2);
}
const payloads = ['config/product-create.payload.json', 'config/product-update.payload.json'];
const fs = require('fs');
const absent = payloads.filter(file => !fs.existsSync(file));
if (absent.length) {
  console.error(`Product lifecycle blocked: provide verified request payloads first: ${absent.join(', ')}`);
  process.exit(2);
}
const command = 'npx playwright test tests/api/product.api.spec.ts --project=api';
const result = spawnSync(command, { shell: true, stdio: 'inherit', env: { ...process.env, RUN_PRODUCT_LIFECYCLE: 'true' } });
process.exit(result.status ?? 1);
