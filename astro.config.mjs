// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// 正式上线前把 site 换成实际域名；canonical / sitemap / RSS / JSON-LD / robots 都从这里取
export default defineConfig({
  site: 'https://qianlu.example',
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
