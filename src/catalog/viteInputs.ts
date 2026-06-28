import { resolve } from 'path'

const root = resolve(import.meta.dirname, '../..')

export const VITE_HTML_INPUTS = {
  main: resolve(root, 'index.html'),
  sim: resolve(root, 'sim.html'),
  u1: resolve(root, 'units/u1-foundations.html'),
  u2: resolve(root, 'units/u2-motion.html'),
  u3: resolve(root, 'units/u3-light.html'),
  u4: resolve(root, 'units/u4-solar-system.html'),
  u5: resolve(root, 'units/u5-stars.html'),
  u6: resolve(root, 'units/u6-cosmos.html'),
}
