import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { fileURLToPath } from 'node:url';
import { normalizePath } from 'vite';
import { defineConfig } from 'vitest/config';

const runIntegrationTests = process.env.VIBESDK_RUN_INTEGRATION_TESTS === '1';
const rootPath = normalizePath(fileURLToPath(new URL('.', import.meta.url)));

export default defineConfig({
  plugins: [
    {
      name: 'vitest-analytics-script-shebang',
      enforce: 'pre',
      transform(code, id) {
        if (id !== `${rootPath}debug-tools/test-ai-gateway-analytics.ts`) return;
        // Keep the script executable; Vite's SSR preamble cannot precede a shebang.
        return { code: code.replace(/^#![^\r\n]*/, (line) => ' '.repeat(line.length)), map: null };
      },
    },
    cloudflareTest({
      main: './test/worker-entry.ts',
      wrangler: { configPath: './wrangler.test.jsonc' },
      miniflare: {
        compatibilityDate: '2024-12-12',
        compatibilityFlags: ['nodejs_compat'],
      },
    }),
  ],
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
      // Restore Vitest 3's coverage exclusions without excluding nested SDK/Space fixtures.
      exclude: [
        '**/dist/**',
        '**/coverage/**',
        '**/*.d.ts',
        `${rootPath}test?(s)/**`,
        `${rootPath}test?(-*).?(c|m)[jt]s?(x)`,
        `${rootPath}packages/*/test?(s)/**`,
        '**/__tests__/**',
        '**/*{.,-}{test,spec,bench,benchmark}?(-d).?(c|m)[jt]s?(x)',
        '**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build,eslint,prettier}.config.*',
        '**/vitest.{workspace,projects}.[jt]s?(on)',
      ],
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