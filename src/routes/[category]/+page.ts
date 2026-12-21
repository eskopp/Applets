import { error } from '@sveltejs/kit';
import { categories, getCategory } from '../../data/categories';

export const entries = () => categories.map((category) => ({ category: category.id }));

export function load({ params }) {
  const category = getCategory(params.category);
  if (!category) error(404);
  return { category };
}
