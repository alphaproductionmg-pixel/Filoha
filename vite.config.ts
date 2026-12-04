import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Configuration du projet (Vite + Vitest)
export default defineConfig({
  // « base » obligatoire pour GitHub Pages : le jeu est servi depuis https://…github.io/Filoha/
  base: '/Filoha/',
  plugins: [react()],
  // Autorise l'aperçu du jeu depuis n'importe quel hôte (utile pour la
  // prévisualisation en ligne ; sans effet sur la publication GitHub Pages).
  server: {
    allowedHosts: true,
  },
  // Configuration des tests (Vitest) : environnement navigateur simulé (jsdom)
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
