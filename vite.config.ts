import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Rutas relativas: funciona en GitHub Pages sin importar el nombre del repo.
  base: './',
  plugins: [react()],
  test: { include: ['pruebas/**/*.test.js'], testTimeout: 60000 },
});
