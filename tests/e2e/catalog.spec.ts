import { test, expect } from '@playwright/test';

test('TV browse cards without a media_type open series details', async ({ page }) => {
  await page.route('**/api/tmdb?**', async route => {
    const ep = new URL(route.request().url()).searchParams.get('ep');
    const json = ep === '/tv/popular'
      ? { results: [{ id: 41, name: 'Catalog series' }] }
      : ep === '/tv/41'
        ? { number_of_seasons: 2 }
        : { results: [] };
    await route.fulfill({ json });
  });

  await page.goto('/');
  const card = page.locator('.content-row .card').filter({ hasText: 'Catalog series' });
  await expect(card.locator('.card-tags')).toContainText('Phim bộ');
  await card.click();
  await expect(page.locator('#detail-title')).toHaveText('Catalog series');
  await expect(page.locator('#season-picker option')).toHaveCount(2);
});

test('search paginates past people and stops on the last TMDB page', async ({ page }) => {
  const pages: number[] = [];
  await page.route('**/api/tmdb?**', async route => {
    const params = new URL(route.request().url()).searchParams;
    const number = Number(params.get('page'));
    if (params.get('ep') === '/search/multi' && number) {
      pages.push(number);
      const results = number === 1
        ? [{ id: 1, media_type: 'person', name: 'Catalog person' }]
        : [{ id: 2, media_type: 'tv', name: 'Second page show' }];
      await route.fulfill({ json: { total_pages: 2, results } });
    } else {
      await route.fulfill({ json: { results: [] } });
    }
  });

  await page.goto('/');
  await page.locator('#search-btn').click();
  await page.locator('#search-input').fill('catalog');
  await page.locator('#search-input').press('Enter');

  await expect(page.locator('#search-grid .card')).toHaveCount(1);
  await expect(page.locator('#search-grid')).toContainText('Second page show');
  await expect(page.locator('#search-grid')).not.toContainText('Catalog person');
  await expect(page.locator('#infinite-scroll-sentinel')).toHaveCount(0);
  expect([...new Set(pages)]).toEqual([1, 2]);
});
