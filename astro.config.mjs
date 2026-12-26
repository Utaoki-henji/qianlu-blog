// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

// canonical / sitemap / RSS / JSON-LD / robots 都从 site 取
export default defineConfig({
  site: 'https://www.qianqianlulu.cn',
  trailingSlash: 'always',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  devToolbar: { enabled: false },
  integrations: [react()],

  vite: {
    plugins: [tailwindcss()]
  }
});
