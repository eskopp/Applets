import { error } from '@sveltejs/kit';
import type { Component } from 'svelte';
import { applets } from '../../../data/applets';
import { getCategory } from '../../../data/categories';

const components = import.meta.glob<{ default: Component }>('../../../applets/*/*/Applet.svelte');

export const entries = () => applets.map(({ category, slug }) => ({ category, slug }));

export async function load({ params }) {
  const applet = applets.find((a) => a.category === params.category && a.slug === params.slug);
  const component = components[`../../../applets/${params.category}/${params.slug}/Applet.svelte`];
  if (!applet || !component) error(404);
  return {
    applet,
    category: getCategory(applet.category)!,
    Body: (await component()).default,
  };
}
