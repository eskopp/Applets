import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'N-Körper-Gravitationssimulation',
  description:
    'Zwei, drei oder viele Körper unter Gravitation: Keplerbahn, Figur-Acht, Lagrange-Dreieck, Pythagoräisches Problem und Sternhaufen mit Vergleich der Integrationsverfahren.',
  category: 'physik',
  tags: [
    'gravitation',
    'n-körper',
    'dreikörperproblem',
    'kepler',
    'planetenbahn',
    'integrator',
    'leapfrog',
    'chaos',
  ],
  icon: '<circle cx="12" cy="12" r="3"/><circle cx="5" cy="6" r="1.6"/><circle cx="19" cy="9" r="1.6"/><circle cx="16" cy="19" r="1.6"/><path d="M12 9c-2-2-4-3-6-3M15 12c2 0 3 0 4-3M12 15c1 2 2 3 4 4" stroke-dasharray="2 2"/>',
  added: '2026-12-19',
  order: 30,
  studium: [
    {
      title: 'Keplersche Gesetze',
      url: 'https://studium.erikskopp.de/exphy1/keplersche-gesetze/',
    },
    {
      title: 'Planetenbahnen',
      url: 'https://studium.erikskopp.de/exphy1/planetenbahnen/',
    },
    {
      title: 'Newtonsches Gravitationsgesetz',
      url: 'https://studium.erikskopp.de/exphy1/newtonsches-gravitationsgesetz/',
    },
  ],
};
