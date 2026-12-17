import { test, expect, devices, type Locator } from '@playwright/test';

test.use({ ...devices['Pixel 7'] });

async function pan(
  locator: Locator,
  deltaX = 100,
  deltaY = 50,
  steps = 5
) {
  const { centerX, centerY } = await locator.evaluate(
    (target: HTMLElement) => {
      const bounds = target.getBoundingClientRect();
      return {
        centerX: bounds.left + bounds.width / 2,
        centerY: bounds.top + bounds.height / 2,
      };
    }
  );

  const startTouches = [{
    identifier: 0,
    clientX: centerX,
    clientY: centerY,
  }];

  await locator.dispatchEvent('touchstart', {
    touches: startTouches,
    changedTouches: startTouches,
    targetTouches: startTouches,
  });

  for (let i = 1; i <= steps; i++) {
    const touches = [{
      identifier: 0,
      clientX: centerX + (deltaX * i) / steps,
      clientY: centerY + (deltaY * i) / steps,
    }];

    await locator.dispatchEvent('touchmove', {
      touches,
      changedTouches: touches,
      targetTouches: touches,
    });
  }

  await locator.dispatchEvent('touchend', {
    touches: [],
    changedTouches: startTouches,
    targetTouches: [],
  });
}

async function pinch(
  locator: Locator,
  options: {
    deltaX?: number;
    steps?: number;
    direction?: 'in' | 'out';
  } = {}
) {
  const deltaX = options.deltaX ?? 60;
  const steps = options.steps ?? 5;
  const direction = options.direction ?? 'in';

  const { centerX, centerY } = await locator.evaluate(
    (target: HTMLElement) => {
      const bounds = target.getBoundingClientRect();
      return {
        centerX: bounds.left + bounds.width / 2,
        centerY: bounds.top + bounds.height / 2,
      };
    }
  );

  const startOffset = direction === 'in'
    ? deltaX
    : deltaX / (steps + 1);

  const endOffset = direction === 'in'
    ? deltaX / (steps + 1)
    : deltaX;

  const createTouches = (offset: number) => [
    {
      identifier: 0,
      clientX: centerX - offset,
      clientY: centerY,
    },
    {
      identifier: 1,
      clientX: centerX + offset,
      clientY: centerY,
    },
  ];

  const initialTouches = createTouches(startOffset);

  await locator.dispatchEvent('touchstart', {
    touches: initialTouches,
    changedTouches: initialTouches,
    targetTouches: initialTouches,
  });

  for (let i = 1; i <= steps; i++) {
    const offset =
      startOffset + ((endOffset - startOffset) * i) / steps;

    const touches = createTouches(offset);

    await locator.dispatchEvent('touchmove', {
      touches,
      changedTouches: touches,
      targetTouches: touches,
    });
  }

  const finalTouches = createTouches(endOffset);

  await locator.dispatchEvent('touchend', {
    touches: [],
    changedTouches: finalTouches,
    targetTouches: [],
  });
}

test.describe('Legacy touch events', () => {
  test.beforeEach(async ({ page }) => {
    await page.setContent(`
      <!DOCTYPE html>
      <html>
        <body>
          <div
            id="touch-surface"
            style="
              width: 320px;
              height: 400px;
              border: 2px solid black;
              touch-action: none;
            "
          >
            Touch test surface
          </div>

          <script>
            const surface = document.querySelector('#touch-surface');

            surface.dataset.panX = '0';
            surface.dataset.panY = '0';
            surface.dataset.zoom = '120';

            surface.addEventListener('touchmove', event => {
              event.preventDefault();

              if (event.touches.length === 1) {
                const touch = event.touches[0];

                surface.dataset.panX = String(
                  Number(surface.dataset.panX) + touch.clientX
                );

                surface.dataset.panY = String(
                  Number(surface.dataset.panY) + touch.clientY
                );
              }

              if (event.touches.length === 2) {
                const [first, second] = event.touches;

                const distance = Math.abs(
                  second.clientX - first.clientX
                );

                surface.dataset.zoom = String(distance);
              }
            });
          </script>
        </body>
      </html>
    `);
  });

  test('dispatches a one-finger pan gesture', async ({ page }) => {
    const surface = page.locator('#touch-surface');

    await pan(surface, 100, 50);

    await expect(surface).not.toHaveAttribute('data-pan-x', '0');
    await expect(surface).not.toHaveAttribute('data-pan-y', '0');
  });

  test('dispatches a two-finger pinch-in gesture', async ({ page }) => {
    const surface = page.locator('#touch-surface');

    await pinch(surface, {
      deltaX: 60,
      direction: 'in',
      steps: 5,
    });

    await expect(surface).toHaveAttribute('data-zoom', '20');
  });

  test('dispatches a two-finger pinch-out gesture', async ({ page }) => {
    const surface = page.locator('#touch-surface');

    await pinch(surface, {
      deltaX: 60,
      direction: 'out',
      steps: 5,
    });

    await expect(surface).toHaveAttribute('data-zoom', '120');
  });
});
