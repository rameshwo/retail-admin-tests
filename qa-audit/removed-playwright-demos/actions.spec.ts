import { test, expect } from '@playwright/test';
import { PlaywrightActions } from './helpers/playwright-actions';

test.describe('Playwright action capabilities', () => {
  test('text, keyboard, focus, checkbox and select actions', async ({ page }) => {
    await page.setContent(`
      <label for="name">Name</label>
      <input id="name" type="text" />

      <label for="birth">Birth date</label>
      <input id="birth" type="date" />

      <label for="appointment">Appointment time</label>
      <input id="appointment" type="time" />

      <label for="agree">Agree</label>
      <input id="agree" type="checkbox" />

      <label for="size">Size</label>
      <input id="size" type="radio" value="XL" />

      <label for="color">Color</label>
      <select id="color">
        <option value="red">Red</option>
        <option value="blue">Blue</option>
      </select>

      <div id="editable" contenteditable="true"></div>

      <button id="normal">Normal click</button>
      <div id="source" draggable="true">Drag me</div>
      <div id="target">Drop here</div>
      <input id="file" type="file" />
      <div id="scroll" style="height:50px;overflow:auto">
        <div style="height:500px">Scrollable content</div>
      </div>
    `);

    const actions = new PlaywrightActions(page);

    await actions.fill(page.locator('#name'), 'QA Test');
    await actions.fillDate(page.locator('#birth'), '2020-02-02');
    await actions.fillTime(page.locator('#appointment'), '13:15');
    await actions.check(page.locator('#agree'));
    await actions.selectRadio(page.locator('#size'));
    await actions.selectValue(page.locator('#color'), 'blue');
    await actions.fillContentEditable(page.locator('#editable'), 'Test content');
    await actions.focus(page.locator('#name'));
    await actions.typeSequentially(page.locator('#name'), '!');
    await actions.press(page.locator('#name'), 'End');
    await actions.scrollIntoView(page.locator('#target'));

    await expect(page.locator('#name')).toHaveValue('QA Test!');
    await expect(page.locator('#agree')).toBeChecked();
    await expect(page.locator('#size')).toBeChecked();
    await expect(page.locator('#color')).toHaveValue('blue');
    await expect(page.locator('#editable')).toContainText('Test content');
  });

  test('file upload and clear using an in-memory test file', async ({ page }) => {
    await page.setContent('<input id="file" type="file" />');

    const actions = new PlaywrightActions(page);
    const file = page.locator('#file');

    await actions.uploadBuffer(
      file,
      'qa-test.txt',
      'text/plain',
      'Playwright test file',
    );

    await expect(file).toHaveJSProperty('files.length', 1);

    await actions.clearUploadedFiles(file);
    await expect(file).toHaveJSProperty('files.length', 0);
  });

  test('mouse and drag actions on controlled elements', async ({ page }) => {
    await page.setContent(`
      <button id="button" onclick="this.dataset.clicked='yes'">Click</button>
      <div id="source" draggable="true">Source</div>
      <div id="target" style="width:200px;height:100px">Target</div>
    `);

    const actions = new PlaywrightActions(page);

    await actions.click(page.locator('#button'));
    await expect(page.locator('#button')).toHaveAttribute('data-clicked', 'yes');

    await actions.hover(page.locator('#target'));
    await actions.scrollIntoView(page.locator('#target'));
    await actions.dragTo(
      page.locator('#source'),
      page.locator('#target'),
    );
  });
});

