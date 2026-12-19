import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Molekülorbitaldiagramme',
  description:
    'MO-Schemata der zweiatomigen Moleküle H₂ bis Ne₂ und ihrer Ionen mit Elektronenbesetzung, Bindungsordnung und Magnetismus.',
  category: 'chemie',
  tags: [
    'molekülorbital',
    'mo-theorie',
    'bindungsordnung',
    'sauerstoff',
    'paramagnetismus',
    'lcao',
    'stickstoff',
  ],
  icon: '<circle cx="7" cy="17" r="3"/><circle cx="17" cy="17" r="3"/><path d="M5 9h4M15 9h4M10 5h4M10 13h4"/>',
  added: '2026-12-19',
  order: 30,
  studium: [
    {
      title: 'Wasserstoffperoxid und Ozon: MO-Theorie von O₂ (Vorlesung vom 09.12.2026)',
      url: 'https://studium.erikskopp.de/grundchem/unterlagen/2026-12-09-wasserstoffperoxid-und-ozon/',
    },
    {
      title: 'Sauerstoff und Chalkogene',
      url: 'https://studium.erikskopp.de/grundchem/wasser-und-sauerstoff/sauerstoff-und-chalkogene/',
    },
  ],
};
