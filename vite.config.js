import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/* Ask for the landing page's code from the HTML itself, instead of discovering it only after
   the main file arrived. Preloading the fonts or the account library too was measured and made
   the first paint slower: they compete with the code that draws the page. */
const preloadLanding = () => ({
  name: 'preload-landing',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle }) {
      const file = Object.keys(bundle || {}).find((f) => /\/LandingPage-.*\.js$/.test(f));
      return file ? [{ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: '/' + file }, injectTo: 'head' }] : [];
    },
  },
});

export default defineConfig({
  plugins: [react(), preloadLanding()],
  build: {
    rollupOptions: {
      output: {
        // Libraries go in their own files: they rarely change, so returning visitors
        // keep them cached when only the app's code is updated.
        manualChunks(id) {
          if (id.includes('node_modules/@supabase') ) return 'supabase';
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react';
        },
      },
    },
  },
});
