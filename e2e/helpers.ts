// What every touch test needs: the thumb-size check.
import { type Page, expect } from '@playwright/test';

export type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export async function noSmallButtons(p: Page) {
  const small = await p.evaluate(() => [...document.querySelectorAll('button')]
    .map((el) => ({ label: el.getAttribute('aria-label') ?? el.textContent, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && (r.width < 44 || r.height < 44))
    .map(({ label, r }) => `${label} ${Math.round(r.width)}×${Math.round(r.height)}`));
  expect(small).toEqual([]);
}
