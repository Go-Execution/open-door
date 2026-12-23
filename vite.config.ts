import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { VITE_PUBLIC_SITE_URL, VERCEL_PROJECT_PRODUCTION_URL } = loadEnv(mode, '.', [
    'VITE_PUBLIC_SITE_URL', 'VERCEL_PROJECT_PRODUCTION_URL',
  ])
  const configuredUrl = VITE_PUBLIC_SITE_URL || (VERCEL_PROJECT_PRODUCTION_URL ? `https://${VERCEL_PROJECT_PRODUCTION_URL}` : '')
  const siteUrl = configuredUrl ? new URL(configuredUrl).origin : ''

  return {
    plugins: [
      {
        name: 'open-door-social-metadata',
        transformIndexHtml(html) {
          const replaced = html.replaceAll('__OPEN_DOOR_SOCIAL_ORIGIN__', siteUrl)
          return {
            html: replaced,
            tags: siteUrl ? [
              { tag: 'link', attrs: { rel: 'canonical', href: `${siteUrl}/` }, injectTo: 'head' },
              { tag: 'meta', attrs: { property: 'og:url', content: `${siteUrl}/` }, injectTo: 'head' },
            ] : [],
          }
        },
      },
      react(),
      tailwindcss(),
    ],
  }
})
