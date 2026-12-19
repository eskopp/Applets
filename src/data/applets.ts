import { STUDIUM_ORIGIN, type Applet, type AppletMeta } from '../lib/applet-types';
import { categories, type CategoryId } from './categories';

const modules = import.meta.glob<{ meta: AppletMeta }>('../applets/*/*/meta.ts', { eager: true });

function toApplet(path: string, meta: AppletMeta): Applet {
  const match = path.match(/applets\/([^/]+)\/([^/]+)\/meta\.ts$/);
  if (!match) throw new Error(`Unexpected applet path: ${path}`);
  const [, category, slug] = match as unknown as [string, CategoryId, string];
  if (meta.category !== category) {
    throw new Error(
      `Applet "${slug}" lives in "${category}" but declares category "${meta.category}"`,
    );
  }
  if (!categories.some((entry) => entry.id === category)) {
    throw new Error(`Applet "${slug}" uses the unknown category folder "${category}"`);
  }
  for (const link of meta.studium ?? []) {
    if (!link.url.startsWith(STUDIUM_ORIGIN) || link.url === STUDIUM_ORIGIN) {
      throw new Error(`Applet "${slug}": the Studium link "${link.url}" must point to an article`);
    }
  }
  return { ...meta, slug, href: `/${category}/${slug}/` };
}

export const applets: Applet[] = Object.entries(modules)
  .map(([path, module]) => toApplet(path, module.meta))
  .sort(
    (a, b) =>
      categories.findIndex((c) => c.id === a.category) -
        categories.findIndex((c) => c.id === b.category) ||
      (a.order ?? 100) - (b.order ?? 100) ||
      a.title.localeCompare(b.title, 'de'),
  );

export function appletsIn(category: CategoryId): Applet[] {
  return applets.filter((applet) => applet.category === category);
}
