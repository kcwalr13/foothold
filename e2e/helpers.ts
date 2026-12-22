// What every touch test needs: the thumb-size check.
import { type Page, expect } from '@playwright/test';

export type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export async function noSmallButtons(p: Page) {
  const small = await p.evaluate(() => [...document.querySelectorAll('button')]
    .map((el) => ({ label: el.getAttribute('aria-label') ?? el.textContent, r: el.getBoundingClientRect() }))
    // (A hundredth of a pixel is allowed for: a panel that is sliding into place measures 43.99999.)
    .filter(({ r }) => r.width > 0 && (r.width < 43.99 || r.height < 43.99))
    .map(({ label, r }) => `${label} ${Math.round(r.width)}×${Math.round(r.height)}`));
  expect(small).toEqual([]);
}
