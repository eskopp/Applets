import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Matrizen und lineare Transformationen',
  description:
    '2×2-Matrizen als Abbildungen der Ebene: Gitter, Einheitsquadrat, Determinante, Eigenvektoren, Inverse und Hintereinanderausführung.',
  category: 'mathematik',
  tags: [
    'matrix',
    'lineare abbildung',
    'determinante',
    'eigenwert',
    'eigenvektor',
    'transformation',
    'inverse',
  ],
  icon: '<path d="M7 4H5v16h2M17 4h2v16h-2"/><path d="M9 9h2v2H9zM13 9h2v2h-2zM9 14h2v2H9zM13 14h2v2h-2z"/>',
  added: '2026-12-19',
  order: 30,
  studium: [
    {
      title: 'Übungsserie 4: Matrizenrechnung und Rechengesetze',
      url: 'https://studium.erikskopp.de/maphy1/uebung/04/',
    },
    {
      title: 'Übungsserie 5: Gleichungssysteme und inverse Matrizen',
      url: 'https://studium.erikskopp.de/maphy1/uebung/05/',
    },
  ],
};
