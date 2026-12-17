import { test, expect } from '@playwright/test';

test.describe('financial reference arithmetic (no live transactions)', () => {
  test('10 percent GST inclusive amount reconciles to net plus tax', () => {
    const gross = 110;
    const net = gross / 1.1;
    const tax = gross - net;
    expect(Number(net.toFixed(2))).toBe(100);
    expect(Number(tax.toFixed(2))).toBe(10);
    expect(Number((net + tax).toFixed(2))).toBe(gross);
  });

  test('percentage increases and decreases are calculated from the base price', () => {
    const base = 80;
    expect(Number((base * (1 + 12.5 / 100)).toFixed(2))).toBe(90);
    expect(Number((base * (1 - 12.5 / 100)).toFixed(2))).toBe(70);
  });

  test('fixed price changes and cent rounding stay non-negative and reproducible', () => {
    const base = 12.34;
    const increase = Math.round((base + 1.235) * 100) / 100;
    const decrease = Math.round((base - 1.235) * 100) / 100;
    expect(increase).toBe(13.58);
    expect(decrease).toBe(11.11);
    expect(Number.isFinite(increase) && increase >= 0).toBe(true);
    expect(Number.isFinite(decrease) && decrease >= 0).toBe(true);
  });

  test('discount does not produce a negative payable amount', () => {
    const total = 19.99;
    const discount = 25;
    const payable = Math.max(0, Math.round((total - discount) * 100) / 100);
    expect(payable).toBe(0);
  });
});
