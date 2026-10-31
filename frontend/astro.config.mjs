// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import sentry from '@sentry/astro';

// https://astro.build/config
export default defineConfig({
  output: 'server', // Server-side rendering for API routes
  // Sign-in state is the Supabase cookie, not Astro's session store, so the
  // adapter must not provision a Cloudflare KV namespace for it.
  session: false,
  // Cloudflare Workers (Pages builds on this same adapter). Passthrough
  // skips image optimization; the app does not use Astro's Image component.
  adapter: cloudflare({ imageService: 'passthrough' }),
  // The dev toolbar injects its own headings and landmarks into every page,
  // which Playwright locators and axe scans pick up. Off for E2E runs.
  devToolbar: { enabled: process.env.PW_E2E !== '1' },
  integrations: [
    react(),
    // authToken is only needed to upload source maps at build time - if
    // it's unset (e.g. a local `bun run build` without it configured),
    // the integration skips the upload rather than failing the build.
    sentry({
      project: 'stacki-fp',
      org: 'bennu-o0',
      authToken: process.env.SENTRY_AUTH_TOKEN,
    }),
  ],
  vite: {
    css: {
      transformer: 'postcss',
    },
  },
});
