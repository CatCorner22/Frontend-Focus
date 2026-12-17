import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['packages/**/test/**/*.test.ts', 'apps/studio/test/**/*.test.ts', 'plugin/fit/test/**/*.test.ts'], environment: 'node' } });
