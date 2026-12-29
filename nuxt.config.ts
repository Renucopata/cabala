import { fileURLToPath } from 'node:url'
import { INTRO_SCRIPT } from './app/utils/intro'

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
      script: [{ tagPosition: 'head', innerHTML: INTRO_SCRIPT }],
    },
  },
  runtimeConfig: {
    // Used for link previews. Change with NUXT_PUBLIC_SITE_URL when the real domain is connected.
    public: {
      siteUrl: 'https://cabala-demo.vercel.app',
      // The shop's WhatsApp, digits only with country code. NUXT_PUBLIC_WHATSAPP overrides it.
      // Empty: WhatsApp opens and asks who to send the order to.
      whatsapp: '59177289399',
    },
  },
  routeRules: {
    // Demo only: keeps search engines away. REMOVE AT LAUNCH, or the real site will not be indexed.
    '/**': { headers: { 'X-Robots-Tag': 'noindex' } },
  },
  nitro: {
    serverAssets: [
      { baseName: 'fixtures', dir: fileURLToPath(new URL('./content/fixtures', import.meta.url)) },
      { baseName: 'issues', dir: fileURLToPath(new URL('./content/issues', import.meta.url)) },
      { baseName: 'ads', dir: fileURLToPath(new URL('./content/ads', import.meta.url)) },
      { baseName: 'editions', dir: fileURLToPath(new URL('./content/editions', import.meta.url)) },
      { baseName: 'shop', dir: fileURLToPath(new URL('./content/shop', import.meta.url)) },
      { baseName: 'sponsors', dir: fileURLToPath(new URL('./content/sponsors', import.meta.url)) },
    ],
  },
})
