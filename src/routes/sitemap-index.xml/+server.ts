import { SITE } from '#lib/site.ts';
import { applets } from '../../data/applets';
import { categories } from '../../data/categories';

export const prerender = true;
export const trailingSlash = 'never';

export function GET() {
  const paths = [
    '/',
    '/datenschutz/',
    ...categories.map((category) => `/${category.id}/`),
    ...applets.map((applet) => applet.href),
  ];
  const urls = paths.map((path) => `<url><loc>${SITE}${path}</loc></url>`).join('');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
