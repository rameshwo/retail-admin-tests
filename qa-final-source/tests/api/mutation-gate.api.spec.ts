import { test, expect } from '@playwright/test';
import { assertSafeMethod, assertProductMutation } from './api-helpers';

test.describe('mutation safety gate', () => {
  test('read methods are always allowed', () => {
    for (const method of ['GET', 'HEAD', 'OPTIONS']) expect(() => assertSafeMethod(method)).not.toThrow();
  });

  test('non-product writes are always blocked', () => {
    for (const method of ['POST', 'PUT', 'PATCH']) {
      expect(() => assertSafeMethod(method)).toThrow(/non-read requests are disabled/);
    }
  });

  test('product writes require the dedicated launcher, opt-in and confirmed product routes', () => {
    const enabled = process.env.ALLOW_PRODUCT_MUTATIONS === 'true' && process.env.RUN_PRODUCT_LIFECYCLE === 'true';
    const configured = /^\/api\/product(?:\/|$)/.test(process.env.PRODUCT_COLLECTION_PATH || '') &&
      /^\/api\/product\/.*\{id\}/.test(process.env.PRODUCT_ITEM_PATH || '') && !!process.env.PRODUCT_ID_PATH;
    if (!enabled || !configured) {
      expect(() => assertProductMutation('POST')).toThrow();
      return;
    }
    expect(() => assertProductMutation('POST')).not.toThrow();
  });
});
