import katex from 'katex';

const TEX = /<Tex((?:\s+display)?)\s+tex=\{t`([^`]*)`\}((?:\s+display)?)\s*\/>/g;

/**
 * Renders `<Tex tex={t`...`} />` at build time, so KaTeX never reaches the browser.
 * @returns {import('svelte/compiler').PreprocessorGroup}
 */
export function texPreprocess() {
  return {
    name: 'tex',
    markup({ content, filename }) {
      if (!filename?.endsWith('Applet.svelte')) return;
      const code = content.replace(TEX, (_, before, tex, after) => {
        const html = katex.renderToString(tex, {
          displayMode: Boolean(before || after),
          throwOnError: true,
          strict: 'error',
        });
        return `{@html ${JSON.stringify(html)}}`;
      });
      if (/<Tex\s/.test(code)) throw new Error(`${filename}: <Tex> needs a literal tex={t\`...\`}`);
      return { code };
    },
  };
}
