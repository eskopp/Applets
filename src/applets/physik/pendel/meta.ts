import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Mathematisches Pendel',
  description:
    'Nichtlineare Pendelbewegung mit Dämpfung und Energieanzeige, im Vergleich zur Kleinwinkelnäherung.',
  category: 'physik',
  tags: ['pendel', 'schwingung', 'mechanik', 'energie', 'differentialgleichung'],
  icon: '<path d="M12 3 7 15"/><circle cx="6" cy="17.5" r="3"/><path d="M12 3v11" stroke-dasharray="2 2.2"/><path d="M8 3h8"/><path d="M12 9.5a6.5 6.5 0 0 0-2.1.5"/>',
  added: '2026-12-18',
  order: 10,
  studium: [
    {
      title: 'Freier Fall und Pendel (Experimentalphysik 1)',
      url: 'https://studium.erikskopp.de/exphy1/freier-fall-und-pendel/',
    },
  ],
};
