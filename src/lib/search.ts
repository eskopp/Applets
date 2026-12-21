function normalize(text: string): string {
  return text.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function matches(haystack: string, query: string): boolean {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  const target = normalize(haystack);
  return tokens.every((token) => target.includes(token));
}

/** Live filter on the start page. On other pages the search sends the visitor to the start page. */
export function initSearch(): void {
  const input = document.querySelector<HTMLInputElement>('[data-search-input]');
  const form = document.querySelector<HTMLFormElement>('[data-search-form]');
  if (!input || !form) return;

  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-applet-card]'));
  const state = document.querySelector<HTMLElement>('[data-search-state]');
  const onHome = document.querySelector('[data-search-root]') !== null;

  const apply = () => {
    const query = input.value.trim();
    let visible = 0;
    for (const card of cards) {
      const show = query === '' || matches(card.dataset.search ?? '', query);
      card.hidden = !show;
      if (show) visible += 1;
    }
    if (state) {
      state.textContent =
        query === ''
          ? ''
          : visible === 0
            ? 'Keine Treffer. Versuche einen anderen Begriff.'
            : `${visible} Treffer für „${query}“`;
    }
    const url = new URL(window.location.href);
    if (query === '') url.searchParams.delete('q');
    else url.searchParams.set('q', query);
    history.replaceState(null, '', url);
  };

  if (onHome) {
    input.addEventListener('input', apply);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      apply();
    });
    const initial = new URL(window.location.href).searchParams.get('q');
    if (initial) {
      input.value = initial;
      apply();
    }
  }

  window.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    event.preventDefault();
    input.focus();
  });
}
