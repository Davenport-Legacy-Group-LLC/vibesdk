import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const runIntegrationTests = process.env.VIBESDK_RUN_INTEGRATION_TESTS === '1';

export default defineConfig({
  plugins: [cloudflareTest({
    main: './test/worker-entry.ts',
    wrangler: { configPath: './wrangler.test.jsonc' },
    miniflare: {
      compatibilityDate: '2024-12-12',
      compatibilityFlags: ['nodejs_compat'],
    },
  })],
  resolve: {
    alias: {
      'bun:test': 'vitest',
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      shared: fileURLToPath(new URL('./shared', import.meta.url)),
      worker: fileURLToPath(new URL('./worker', import.meta.url)),
    },
  },
  test: {
    globals: true,
    coverage: {
      // Vitest 4 otherwise reports only modules loaded by the tests.
      include: ['**/*.{js,cjs,mjs,ts,mts,cts,tsx,jsx,vue,svelte}'],
      exclude: ['**/dist/**', '**/coverage/**'],
    },
    deps: {
      optimizer: {
        ssr: {
          enabled: true,
          include: [
            '@cloudflare/containers',
            '@cloudflare/sandbox',
            '@babel/traverse',
            '@babel/types',
          ],
        },
      },
    },
    include: ['**/*.{test,spec}.{js,ts,jsx,tsx}'],
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.git/**',
      '**/worker/api/routes/**',
      '**/test/worker-entry.ts',
      '**/container/monitor-cli.test.ts',
      '**/cf-git/**',
      '**/sdk/test/**', // SDK tests run with bun test, not vitest
      ...(runIntegrationTests ? [] : ['**/sdk/test/integration/**']),
    ],
  },
});