// @ts-check
import { defineConfig } from 'astro/config';
import { readdir, rename, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * With build.format 'directory', legacy redirect routes such as /gioi-thieu.html are emitted as
 * gioi-thieu.html/index.html. Flatten them into real files so the old URLs resolve without a
 * trailing-slash hop on any static host.
 */
const flattenHtmlRoutes = {
  name: 'flatten-html-routes',
  hooks: {
    /** @param {{ dir: URL }} opts */
    'astro:build:done': async ({ dir }) => {
      const root = fileURLToPath(dir);
      for (const name of await readdir(root)) {
        if (!name.endsWith('.html')) continue;
        const folder = join(root, name);
        try {
          const tmp = folder + '.tmp';
          await rename(join(folder, 'index.html'), tmp);
          await rmdir(folder);
          await rename(tmp, folder);
        } catch {
          /* a plain file (404.html, index.html), nothing to do */
        }
      }
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site: 'https://htit.com.vn',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [flattenHtmlRoutes],
  vite: {
    // ponytail: allow cloudflared quick tunnels during local preview; drop when previews end
    server: { allowedHosts: ['.trycloudflare.com'] },
    build: { chunkSizeWarningLimit: 900 },
  },
});
