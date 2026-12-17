import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

// Custom tag-name selector engine.
const createTagNameEngine = () => ({
  query(root: any, selector: string) {
    return root.querySelector(selector);
  },

  queryAll(root: any, selector: string) {
    return Array.from(root.querySelectorAll(selector));
  },
});

// Register once per worker, before creating pages.
export const test = base.extend<{}, {
  selectorRegistration: void;
}>({
  selectorRegistration: [
    async ({ playwright }, use) => {
      await playwright.selectors.register(
        'tag',
        createTagNameEngine,
        { contentScript: true }
      );

      await use();
    },
    { scope: 'worker', auto: true },
  ],
});
