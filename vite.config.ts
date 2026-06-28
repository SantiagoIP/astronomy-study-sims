import { defineConfig } from 'vite'
import { VITE_HTML_INPUTS } from './src/catalog/viteInputs'

export default defineConfig({
  base: './',
  server: { allowedHosts: true },
  preview: { allowedHosts: true },
  build: {
    rollupOptions: {
      input: VITE_HTML_INPUTS,
    },
  },
  test: { include: ['src/**/*.test.ts'] },
})
