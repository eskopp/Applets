import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Vektorräume, Basen und lineare Unabhängigkeit',
  description:
    'Vektoren im R³ eingeben und sehen, ob sie linear unabhängig sind, was sie aufspannen, ob sie eine Basis bilden und welche Koordinaten ein Vektor hat.',
  category: 'mathematik',
  tags: [
    'vektorraum',
    'basis',
    'lineare unabhängigkeit',
    'lineare hülle',
    'dimension',
    'koordinaten',
    'rang',
  ],
  icon: '<path d="M5 19L19 5"/><path d="M5 19h10"/><path d="M5 19V9"/><path d="M12 12l3 0"/>',
  added: '2026-12-19',
  order: 40,
  studium: [
    {
      title: 'Übungsserie 6: Vektorräume, Basis und Dimension',
      url: 'https://studium.erikskopp.de/maphy1/uebung/06/',
    },
    {
      title: 'Übungsserie 7: Lineare Hülle, lineare Unabhängigkeit und Basis',
      url: 'https://studium.erikskopp.de/maphy1/uebung/07/',
    },
  ],
};
