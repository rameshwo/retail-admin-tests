import { expect as baseExpect, test } from '@playwright/test';
import type { Locator, ExpectMatcherState } from '@playwright/test';

export { test };

export const expect = baseExpect;
export const slowExpect = baseExpect.configure({ timeout: 15000 });
export const fastExpect = baseExpect.configure({ timeout: 3000 });
export const softExpect = baseExpect.configure({ soft: true });

export const customExpect = baseExpect.extend({
  async toHaveAmount(
    locator: Locator,
    expected: number,
    options?: { timeout?: number },
  ) {
    let pass = false;
    let actual: unknown;

    try {
      await baseExpect(locator).toHaveAttribute(
        'data-amount',
        String(expected),
        options,
      );
      pass = true;
    } catch {
      actual = await locator.getAttribute('data-amount').catch(() => null);
    }

    return {
      name: 'toHaveAmount',
      pass,
      expected,
      actual,
      message: () =>
        `Expected ${locator} ${this.isNot ? 'not ' : ''}to have data-amount="${expected}". Received "${actual ?? 'missing'}".`,
    };
  },
});

export const genericExpect = baseExpect.extend({
  toSatisfy<T>(
    this: ExpectMatcherState,
    received: T,
    predicate: (value: T) => boolean,
  ) {
    const pass = predicate(received);

    return {
      pass,
      message: () =>
        `Expected ${this.utils.printReceived(received)} to satisfy the supplied predicate.`,
    };
  },
});

declare global {
  namespace PlaywrightTest {
    interface Matchers<R, T = unknown> {
      toHaveAmount(expected: number, options?: { timeout?: number }): R;
      toSatisfy(predicate: (value: T) => boolean): R;
    }
  }
}
