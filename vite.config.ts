import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { execSync } from 'node:child_process';
import { defineConfig } from 'vitest/config';
import { texPreprocess } from './tex-preprocess.js';

const git = (args: string) => execSync(`git ${args}`, { encoding: 'utf8' }).trim();

// Commit date and hash, the same for every build of a clean checkout.
function appVersion() {
  const commit = git('log -1 --no-show-signature --format=%cs-%h');
  return git('status --porcelain') ? `${commit}-dev${Date.now()}` : commit;
}

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      compilerOptions: {
        // `role="img"` with a label is how the canvases are announced to screen readers.
        warningFilter: (warning) =>
          warning.code !== 'a11y_no_interactive_element_to_noninteractive_role',
      },
      preprocess: [texPreprocess(), vitePreprocess()],
      adapter: adapter({ pages: 'dist', assets: 'dist', fallback: '404.html' }),
      files: { assets: 'public' },
      // Registered by hand in `src/lib/pwa`, which also handles updates.
      serviceWorker: { register: false },
      version: { name: appVersion(), pollInterval: 0 },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
