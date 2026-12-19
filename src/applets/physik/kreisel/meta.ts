import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Schwerer Kreisel',
  description:
    'Präzession und Nutation eines schweren symmetrischen Kreisels mit Lagrange-Gleichungen, Energieanzeige und der einfachen Näherung zum Vergleich.',
  category: 'physik',
  tags: ['kreisel', 'präzession', 'nutation', 'drehimpuls', 'drehmoment', 'mechanik', 'euler'],
  icon: '<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8l8 13 8-13"/><path d="M12 2v3"/>',
  added: '2026-12-19',
  order: 20,
  studium: [
    {
      title: 'Kreisel, Stabilität und Elastizität (Experimentalphysik 1)',
      url: 'https://studium.erikskopp.de/exphy1/unterlagen/2026-12-15-kreisel-stabilitaet-und-elastizitaet/',
    },
  ],
};
