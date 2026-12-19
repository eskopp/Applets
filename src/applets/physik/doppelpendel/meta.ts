import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Doppelpendel und deterministisches Chaos',
  description:
    'Zwei Pendel hintereinander: reguläre Normalmoden bei kleinen Winkeln, chaotische Bewegung bei großen, mit zwei fast gleichen Kopien und gemessenem Lyapunov-Exponenten.',
  category: 'physik',
  tags: [
    'doppelpendel',
    'chaos',
    'lyapunov',
    'lagrange',
    'nichtlinear',
    'normalmoden',
    'schmetterlingseffekt',
  ],
  icon: '<path d="M12 3v6"/><circle cx="12" cy="10" r="1.6"/><path d="M12 11.5l5 6"/><circle cx="17.5" cy="18.5" r="2.4"/>',
  added: '2026-12-19',
  order: 40,
  studium: [
    {
      title: 'Freier Fall und Pendel (Experimentalphysik 1)',
      url: 'https://studium.erikskopp.de/exphy1/freier-fall-und-pendel/',
    },
  ],
};
