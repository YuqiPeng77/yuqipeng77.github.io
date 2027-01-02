import { defineConfig } from 'astro/config'
export default defineConfig({
  site: process.env.SITE_URL || 'https://yuqipeng77.github.io',
  compressHTML: false,
})
