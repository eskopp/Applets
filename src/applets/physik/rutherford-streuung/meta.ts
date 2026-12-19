import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Rutherford-Streuung',
  description:
    'Bahnen von α-Teilchen und Protonen im Coulomb-Feld eines Kerns, Streuwinkel, kleinster Abstand und der Rutherford-Wirkungsquerschnitt im simulierten Strahl.',
  category: 'physik',
  tags: [
    'rutherford',
    'streuung',
    'atomkern',
    'coulomb',
    'wirkungsquerschnitt',
    'alpha',
    'geiger marsden',
  ],
  icon: '<circle cx="12" cy="12" r="2"/><path d="M2 8c6 0 8 1 9 3"/><path d="M2 16c4 0 6-1 8-3"/><path d="M22 4c-4 2-7 4-8 8"/><path d="M2 12h6"/>',
  added: '2026-12-19',
  order: 50,
  studium: [
    {
      title: 'Rutherford-Streuung (Experimentalphysik 1)',
      url: 'https://studium.erikskopp.de/exphy1/rutherford-streuung/',
    },
  ],
};
