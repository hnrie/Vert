import { expect, test } from '@playwright/test';

test('clearing playback progress removes Continue Watching after reload without erasing history or the watchlist', async ({ page }) => {
  await page.route('**/api/tmdb?**', route => route.fulfill({ json: { results: [] } }));
  await page.goto('/');
  await expect(page.locator('#loader-screen')).toHaveClass(/hidden/);
  await page.evaluate(() => {
    const item = { id: '123', title: 'Saved movie' };
    localStorage.setItem('vk_mylist', JSON.stringify([{ ...item, type: 'movie' }]));
    localStorage.setItem('vk_hist', JSON.stringify([{ ...item, mediatype: 'movie', currenttime: 20, duration: 100, progress: 20, updatedat: 12345 }]));
    localStorage.setItem('vk_p_movie_123', JSON.stringify({ currenttime: 20 }));
  });
  await page.reload();
  const watching = page.getByText('Tiếp tục xem dành cho bạn', { exact: true });
  await expect(watching).toBeVisible();

  await page.locator('#nav-avatar').click();
  await page.locator('#settings-clear-progress').click();
  await expect(watching).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#loader-screen')).toHaveClass(/hidden/);
  await expect(watching).toHaveCount(0);
  const saved = await page.evaluate(() => ({
    checkpoint: localStorage.getItem('vk_p_movie_123'),
    history: JSON.parse(localStorage.getItem('vk_hist') || '[]'),
    list: JSON.parse(localStorage.getItem('vk_mylist') || '[]')
  }));
  expect(saved.checkpoint).toBeNull();
  expect(saved.history).toEqual([expect.objectContaining({ id: '123', mediatype: 'movie', currenttime: 0, progress: 0, updatedat: 12345 })]);
  expect(saved.list).toEqual([expect.objectContaining({ id: '123', type: 'movie' })]);
});
