import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Link previews need the full address of their picture. Vercel tells us what
// the site is called while it builds
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
const shareLinks = {
  name: 'share-links',
  transformIndexHtml: (html) =>
    host
      ? html
          .replace('content="/share.jpg"', `content="https://${host}/share.jpg"`)
          .replace('<title>', `<meta property="og:url" content="https://${host}/" />\n  <title>`)
      : html,
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), shareLinks],
})
