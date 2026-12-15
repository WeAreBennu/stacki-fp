import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { realpathSync } from 'node:fs';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  // In a git worktree node_modules can be a link to the main checkout. Vite
  // checks the real path, and would refuse the PDF fonts loaded from there.
  server: { fs: { allow: [__dirname, realpathSync(path.resolve(__dirname, 'node_modules'))] } },
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/unit/**/*.{test,spec}.{ts,tsx}', 'tests/integration/**/*.{test,spec}.{ts,tsx}'],
    exclude: [
      'tests/e2e/**/*',
      'tests/integration/api/**/*',  // Requires dev server running
      'node_modules/**/*'
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'node_modules/',
        'tests/',
        '**/*.config.*',
        '**/*.d.ts',
        '**/dist/**',
        '**/.astro/**',
        'src/pages/**/*',
        'src/layouts/**/*',
        'src/components/ui/*.astro',
        'src/components/**/*.astro',
      ],
      thresholds: {
        lines: 100,
        functions: 100,
        branches: 100,
        statements: 100,
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/components': path.resolve(__dirname, './src/components'),
      '@/lib': path.resolve(__dirname, './src/lib'),
      '@/layouts': path.resolve(__dirname, './src/layouts'),
      '@/styles': path.resolve(__dirname, './src/styles'),
      'astro:middleware': path.resolve(__dirname, './tests/stubs/astro-middleware.ts'),
    },
  },
});
