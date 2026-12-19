import { test as base } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

export const test = base.extend({
  context: async ({ context, baseURL }, run) => {
    if (!baseURL) throw new Error('Browser tests require the local app baseURL');
    const origin = new URL(baseURL).origin;
    await context.route(
      url => (url.protocol === 'https:' || url.protocol === 'http:') && url.origin !== origin,
      route => route.abort('blockedbyclient')
    );
    await context.route(
      url => url.origin === origin && ['/api/tmdb', '/api/vyla-auth', '/api/vyla-proxy', '/api/vyla-sub', '/_next/image'].includes(url.pathname),
      route => route.fulfill({ status: 503, json: { error: 'No local test fixture for this request' } })
    );
    await run(context);
  }
});
