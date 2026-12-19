import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('vk_player', 'vyla'));
  await page.route('**/api/tmdb?**', route => {
    const ep = new URL(route.request().url()).searchParams.get('ep');
    return route.fulfill({ json: { results: ep === '/trending/all/day' ? [{
      id: 101, media_type: 'movie', title: 'Keyboard fixture', genre_ids: []
    }] : [] } });
  });
  await page.route('**/api/vyla-auth', route => route.fulfill({ status: 503 }));
  await page.goto('/');
  await expect(page.locator('#loader-screen')).toHaveClass(/hidden/);
  const card = page.locator('#main-rows .card').first();
  await card.hover();
  await card.locator('.play-c').click();
  await expect(page.locator('#player-overlay #video')).toBeAttached();
});

test('Space activates the focused player control rather than the global play shortcut', async ({ page }) => {
  const mute = page.locator('#mute-btn');
  await page.mouse.move(0, 0);
  await mute.focus();
  await expect(page.locator('#controls')).toHaveCSS('opacity', '1');
  await mute.press('Space');
  await expect(page.locator('#video')).toHaveJSProperty('muted', true);
  await expect(mute).toHaveAccessibleName('Bật tiếng');
  await expect(page.locator('#play-btn')).toHaveAccessibleName('Phát');
  await expect(page.locator('#volume')).toHaveAccessibleName('Âm lượng');
  await page.locator('#player-back-btn').press('Space');
  await expect(page.locator('#player-overlay')).toHaveCount(0);
});

test('modified keypresses leave the player alone but plain shortcuts still work', async ({ page }) => {
  const video = page.locator('#video');
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  await page.keyboard.press('Control+m');
  await expect(video).toHaveJSProperty('muted', false);
  await page.keyboard.press('m');
  await expect(video).toHaveJSProperty('muted', true);
});
