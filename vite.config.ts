import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  base: './',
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
