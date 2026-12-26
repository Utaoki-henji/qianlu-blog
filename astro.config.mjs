// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// canonical / sitemap / RSS / JSON-LD / robots 都从 site 取
export default defineConfig({
  site: 'https://www.qianqianlulu.cn',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  integrations: [
    react(),
    sitemap({
      filter: (page) => !page.includes('/404')
    })
  ],

  vite: {
    plugins: [tailwindcss()]
  }
});
