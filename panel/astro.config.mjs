// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough' }),
  // Identity comes from Cloudflare Access (ADR-003); the panel keeps no session of its own.
  session: false,
  devToolbar: { enabled: false },
  // Everything external, so the CSP in src/middleware.ts needs no 'unsafe-inline'.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
