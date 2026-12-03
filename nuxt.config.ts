import { fileURLToPath } from 'node:url'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/image'],
  image: { format: ['avif', 'webp'], quality: 72, screens: { xs: 360, sm: 640, md: 960, lg: 1280, xl: 1600, xxl: 2048 } },
  css: ['~/assets/css/tokens.css', '~/assets/css/base.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'es' },
      meta: [{ name: 'theme-color', content: '#000000' }],
      link: [{ rel: 'preload', href: '/fonts/anybody-var-latin.woff2', as: 'font', type: 'font/woff2', crossorigin: '' }],
    },
  },
  nitro: {
    serverAssets: [{ baseName: 'fixtures', dir: fileURLToPath(new URL('./content/fixtures', import.meta.url)) }],
  },
})
