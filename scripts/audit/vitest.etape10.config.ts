import { defineConfig } from 'vitest/config';
export default defineConfig({test:{environment:'node',include:['scripts/audit/etape10_audit.test.ts'],testTimeout:600000}});
