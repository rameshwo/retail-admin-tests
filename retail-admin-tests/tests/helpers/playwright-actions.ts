import { expect, type Locator, type Page } from '@playwright/test';
import path from 'node:path';

export class PlaywrightActions {
  constructor(private readonly page: Page) {}

  // Text input
  async fill(locator: Locator, value: string) {
    await locator.fill(value);
    await expect(locator).toHaveValue(value);
  }

  async fillDate(locator: Locator, value: string) {
    await locator.fill(value);
    await expect(locator).toHaveValue(value);
  }

  async fillTime(locator: Locator, value: string) {
    await locator.fill(value);
    await expect(locator).toHaveValue(value);
  }

  async fillLocalDateTime(locator: Locator, value: string) {
    await locator.fill(value);
    await expect(locator).toHaveValue(value);
  }

  async fillContentEditable(locator: Locator, value: string) {
    await locator.fill(value);
    await expect(locator).toContainText(value);
  }

  // Checkbox and radio
  async check(locator: Locator) {
    await locator.check();
    await expect(locator).toBeChecked();
  }

  async uncheck(locator: Locator) {
    await locator.uncheck();
    await expect(locator).not.toBeChecked();
  }

  async selectRadio(locator: Locator) {
    await locator.check();
    await expect(locator).toBeChecked();
  }

  // Select options
  async selectValue(locator: Locator, value: string) {
    await locator.selectOption(value);
  }

  async selectLabel(locator: Locator, label: string) {
    await locator.selectOption({ label });
  }

  async selectMultiple(locator: Locator, values: string[]) {
    await locator.selectOption(values);
  }

  // Mouse actions
  async click(locator: Locator) {
    await locator.click();
  }

  async doubleClick(locator: Locator) {
    await locator.dblclick();
  }

  async rightClick(locator: Locator) {
    await locator.click({ button: 'right' });
  }

  async shiftClick(locator: Locator) {
    await locator.click({ modifiers: ['Shift'] });
  }

  async controlOrMetaClick(locator: Locator) {
    await locator.click({ modifiers: ['ControlOrMeta'] });
  }

  async hover(locator: Locator) {
    await locator.hover();
  }

  async clickPosition(locator: Locator, x: number, y: number) {
    await locator.click({ position: { x, y } });
  }

  // Use only after confirming that bypassing actionability
  // checks is safe and intentional.
  async forceClick(locator: Locator) {
    await locator.click({ force: true });
  }

  // Diagnostic only: bypasses normal user interaction.
  async programmaticClick(locator: Locator) {
    await locator.dispatchEvent('click');
  }

  // Keyboard input
  async typeSequentially(locator: Locator, value: string, delay = 0) {
    await locator.pressSequentially(value, { delay });
  }

  async press(locator: Locator, key: string) {
    await locator.press(key);
  }

  async pressEnter(locator: Locator) {
    await locator.press('Enter');
  }

  async pressShortcut(locator: Locator, shortcut: string) {
    await locator.press(shortcut);
  }

  // File upload
  async uploadFile(locator: Locator, filePath: string) {
    await locator.setInputFiles(path.resolve(filePath));
  }

  async uploadFiles(locator: Locator, filePaths: string[]) {
    await locator.setInputFiles(filePaths.map(file => path.resolve(file)));
  }

  async uploadBuffer(
    locator: Locator,
    name: string,
    mimeType: string,
    content: string,
  ) {
    await locator.setInputFiles({
      name,
      mimeType,
      buffer: Buffer.from(content),
    });
  }

  async clearUploadedFiles(locator: Locator) {
    await locator.setInputFiles([]);
  }

  async uploadDirectory(locator: Locator, directoryPath: string) {
    await locator.setInputFiles(path.resolve(directoryPath));
  }

  async chooseFileThroughDialog(
    locator: Locator,
    filePath: string,
  ) {
    const chooserPromise = this.page.waitForEvent('filechooser');
    await locator.click();
    const chooser = await chooserPromise;
    await chooser.setFiles(path.resolve(filePath));
  }

  // Focus and keyboard navigation
  async focus(locator: Locator) {
    await locator.focus();
    await expect(locator).toBeFocused();
  }

  async tabForward() {
    await this.page.keyboard.press('Tab');
  }

  async tabBackward() {
    await this.page.keyboard.press('Shift+Tab');
  }

  // Drag and drop
  async dragTo(source: Locator, target: Locator) {
    await source.dragTo(target);
  }

  async manualDrag(source: Locator, target: Locator) {
    await source.hover();
    await this.page.mouse.down();
    try {
      await target.hover();
      await target.hover();
    } finally {
      await this.page.mouse.up();
    }
  }

  // Scrolling
  async scrollIntoView(locator: Locator) {
    await locator.scrollIntoViewIfNeeded();
  }

  async mouseWheel(locator: Locator, deltaX = 0, deltaY = 300) {
    await locator.hover();
    await this.page.mouse.wheel(deltaX, deltaY);
  }

  async scrollElement(locator: Locator, amount = 300) {
    await locator.evaluate((element, distance) => {
      element.scrollTop += distance;
    }, amount);
  }
}

