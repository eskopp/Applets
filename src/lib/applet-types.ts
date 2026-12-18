import type { CategoryId } from '../data/categories';

export interface AppletMeta {
  /** Display title, German. */
  title: string;
  /** One or two sentences shown on cards and in search results, German. */
  description: string;
  /** Must match the folder the applet lives in. */
  category: CategoryId;
  /** Search keywords, lower case, German. */
  tags: string[];
  /** Inner markup of a 24x24 SVG icon drawn with `currentColor`. */
  icon: string;
  /** ISO date of the first release. */
  added: string;
  /** Sort order inside a category, lower comes first. */
  order?: number;
}

export interface Applet extends AppletMeta {
  slug: string;
  href: string;
}
