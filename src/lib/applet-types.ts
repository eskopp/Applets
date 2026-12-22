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
  /** Names of the people who built it, shown on the page. */
  authors?: string[];
  /** ISO date of the first release. */
  added: string;
  /** Sort order inside a category, lower comes first. */
  order?: number;
  /**
   * Articles on https://studium.erikskopp.de that explain the theory behind the applet. Only link
   * to pages that exist. The url must be absolute and start with `STUDIUM_ORIGIN`.
   */
  studium?: StudiumLink[];
}

/** Origin of the textbook site that this platform links to. */
export const STUDIUM_ORIGIN = 'https://studium.erikskopp.de/';

export interface StudiumLink {
  /** Link text, German. */
  title: string;
  /** Absolute HTTPS url of the article. */
  url: string;
}

export interface Applet extends AppletMeta {
  slug: string;
  href: string;
}
