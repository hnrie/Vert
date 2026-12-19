import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/tmdb?**', route => route.fulfill({ json: { results: [] } }));
  await page.goto('/');
  await expect(page.locator('#loader-screen')).toHaveClass(/hidden/);
});

test('desktop navigation can be used from the keyboard', async ({ page }) => {
  const nav = page.getByRole('navigation', { name: 'Điều hướng chính' });
  const logo = nav.getByRole('button', { name: 'VERT', exact: true });
  await logo.focus();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('button', { name: 'Trang chủ' })).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(nav.getByRole('button', { name: 'Phim lẻ' })).toHaveAttribute('aria-current', 'page');
  await logo.press('Space');
  await expect(nav.getByRole('button', { name: 'Trang chủ' })).toHaveAttribute('aria-current', 'page');
  const profile = nav.getByRole('button', { name: 'Hồ sơ' });
  await profile.press('Enter');
  await expect(profile).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(page.locator('#settings-clear-history')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(profile).toBeFocused();
  await expect(profile).toHaveAttribute('aria-expanded', 'false');
});

test('mobile users can zoom and select pages or genres with a keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('meta[name="viewport"]')).not.toHaveAttribute('content', /maximum-scale=1(?:,|$)|user-scalable=no/);
  const bottom = page.getByRole('navigation', { name: 'Điều hướng di động' });
  const series = bottom.getByRole('button', { name: 'Phim bộ' });
  await series.press('Space');
  await expect(series).toHaveAttribute('aria-current', 'page');
  const filter = bottom.getByRole('button', { name: 'Lọc' });
  await filter.press('Enter');
  await expect(filter).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#filter-dropdown button').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(filter).toBeFocused();
  await expect(filter).toHaveAttribute('aria-expanded', 'false');
});
