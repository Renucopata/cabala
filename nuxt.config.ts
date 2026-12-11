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
      // Decide before first paint whether the intro plays (mirrors shouldPlayIntro in app/utils/intro.ts),
      // so returning readers never see it flash. Articles only, until the album gets its own intro.
      script: [{
        tagPosition: 'head',
        innerHTML: "(function(){try{var k='cabala:intro';if(location.pathname.indexOf('/articulos/')===0&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&sessionStorage.getItem(k)===null){document.documentElement.classList.add('has-intro');sessionStorage.setItem(k,'1')}}catch(e){}})()",
      }],
    },
  },
  runtimeConfig: {
    // Used for link previews. Change with NUXT_PUBLIC_SITE_URL when the real domain is connected.
    public: { siteUrl: 'https://cabala-demo.vercel.app' },
  },
  routeRules: {
    // Demo only: keeps search engines away. REMOVE AT LAUNCH, or the real site will not be indexed.
    '/**': { headers: { 'X-Robots-Tag': 'noindex' } },
  },
  nitro: {
    serverAssets: [
      { baseName: 'fixtures', dir: fileURLToPath(new URL('./content/fixtures', import.meta.url)) },
      { baseName: 'issues', dir: fileURLToPath(new URL('./content/issues', import.meta.url)) },
    ],
  },
})
