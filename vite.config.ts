import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import { texPreprocess } from './tex-preprocess.js';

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
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
