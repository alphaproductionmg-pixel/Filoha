import { defineConfig } from 'vitest/config';

// Configuration reservee a l'audit (npm run verifier) : ce fichier n'est pas
// lance par `npm test`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['scripts/audit/audit.test.ts'],
    testTimeout: 600000,
  },
});
