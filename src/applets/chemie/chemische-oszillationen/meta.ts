import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Chemische Oszillationen',
  description:
    'Der Brusselator als dokumentiertes Modell oszillierender Reaktionen: Phasenraum, Zeitverlauf, Grenzzyklus und Bifurkationsdiagramm.',
  category: 'chemie',
  tags: [
    'oszillation',
    'brusselator',
    'grenzzyklus',
    'bifurkation',
    'hopf',
    'belousov',
    'zhabotinsky',
    'nichtlineare dynamik',
  ],
  icon: '<path d="M3 12c2.5-8 4.5-8 7 0s4.5 8 7 0 2.5-4 4-4"/><path d="M3 20h18"/>',
  added: '2026-12-19',
  order: 40,
  studium: [
    {
      title: 'Wasserstoffperoxid und Ozon: chemische Oszillationen (Vorlesung vom 09.12.2026)',
      url: 'https://studium.erikskopp.de/grundchem/unterlagen/2026-12-09-wasserstoffperoxid-und-ozon/',
    },
  ],
};
