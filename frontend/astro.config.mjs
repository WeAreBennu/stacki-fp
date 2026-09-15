// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  output: 'server', // Server-side rendering for API routes
  integrations: [react()],
  vite: {
    css: {
      transformer: 'postcss',
    },
  },
});
