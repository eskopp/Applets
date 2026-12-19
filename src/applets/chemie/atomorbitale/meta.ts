import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Atomorbitale in 3D',
  description:
    'Orbitale des Wasserstoffatoms als dreidimensionale Punktwolke mit Vorzeichen der Wellenfunktion, radialer Aufenthaltswahrscheinlichkeit und Knotenflächen.',
  category: 'chemie',
  tags: [
    'orbital',
    'atom',
    'quantenmechanik',
    'wasserstoff',
    'wellenfunktion',
    'knoten',
    's p d f',
  ],
  icon: '<ellipse cx="12" cy="12" rx="3.2" ry="8"/><ellipse cx="12" cy="12" rx="3.2" ry="8" transform="rotate(90 12 12)"/><circle cx="12" cy="12" r="1.2"/>',
  added: '2026-12-19',
  order: 10,
  studium: [
    {
      title: 'Quantenmechanik und Atomorbitale (Vorlesung vom 11.12.2026)',
      url: 'https://studium.erikskopp.de/grundchem/unterlagen/2026-12-11-quantenmechanik-und-atomorbitale/',
    },
    {
      title: 'Bohr-Modell und Spektroskopie (Vorlesung vom 27.11.2026)',
      url: 'https://studium.erikskopp.de/grundchem/unterlagen/2026-11-27-bohr-modell-und-spektroskopie/',
    },
  ],
};
