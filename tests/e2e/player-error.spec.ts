import { test, expect, Page } from '../fixtures/browser';

const movie = {
  id: 550,
  media_type: 'movie',
  title: 'Bug Movie',
  overview: 'Mô tả',
  poster_path: null,
  backdrop_path: null,
  vote_average: 8,
  release_date: '',
  genre_ids: []
};

async function mocktmdb(page: Page) {
  await page.route('**/api/tmdb?**', async route => {
    const ep = new URL(route.request().url()).searchParams.get('ep') || '';
    let body: unknown = { results: [] };
    if (ep.startsWith('/search/multi')) body = { results: [movie] };
    await route.fulfill({ json: body });
  });
}

test('a playback service outage shows an error and lets viewers return to search', async ({ page }) => {
  await mocktmdb(page);
  await page.route('**/api/vyla-auth', route => route.fulfill({
    status: 503,
    json: { error: 'Service unavailable' }
  }));
  await page.goto('/');
  await expect(page.locator('#loader-screen')).toHaveClass(/hidden/);
  await page.evaluate(() => localStorage.setItem('vk_player', 'vyla'));
  await page.reload();
  await expect(page.locator('#loader-screen')).toHaveClass(/hidden/);
  await page.locator('#search-btn').click();
  await page.locator('#search-input').fill('bug');
  await page.locator('#search-input').press('Enter');
  await expect(page.locator('#search-grid .card')).toHaveCount(1);
  await page.locator('#search-grid .card').first().locator('.play-c').click();
  await expect(page.locator('#player-overlay')).toBeVisible();
  await expect(page.locator('#error-screen')).toBeVisible();
  await expect(page.locator('#error-msg')).toHaveText('Xác thực thất bại');
  await page.locator('#player-back-btn').click();
  await expect(page.locator('#player-overlay')).toHaveCount(0);
  await expect(page.locator('#search-grid')).toBeVisible();
});
