import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  base: './',
  server: {
    allowedHosts: true,
  },
  preview: {
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        keplerSecondLaw: resolve(__dirname, 'kepler-second-law.html'),
        ellipseEccentricity: resolve(__dirname, 'ellipse-eccentricity.html'),
        keplerThirdLaw: resolve(__dirname, 'kepler-third-law.html'),
      },
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
})
