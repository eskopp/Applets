import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Wasserstoffatom und Spektroskopie',
  description:
    'Energieniveaus und Spektrallinien von Wasserstoff, Deuterium und He⁺: Lyman-, Balmer- und Paschen-Serie mit Wellenlänge, Energie und Farbe.',
  category: 'chemie',
  tags: [
    'spektrum',
    'balmer',
    'lyman',
    'paschen',
    'rydberg',
    'bohr',
    'linienspektrum',
    'wasserstoff',
  ],
  icon: '<path d="M3 20V4"/><path d="M3 20h18"/><path d="M6 8h3M6 12h5M6 15h7M6 17h9"/><path d="M15 5v4M18 5v4M20 5v4" stroke-dasharray="1 0"/>',
  added: '2026-12-19',
  order: 20,
  studium: [
    {
      title: 'Bohr-Modell und Spektroskopie (Vorlesung vom 27.11.2026)',
      url: 'https://studium.erikskopp.de/grundchem/unterlagen/2026-11-27-bohr-modell-und-spektroskopie/',
    },
    {
      title: 'Linienspektren und Welle-Teilchen-Dualismus',
      url: 'https://studium.erikskopp.de/grundchem/linienspektren-und-welle-teilchen/',
    },
    {
      title: 'Das Bohrsche Atommodell',
      url: 'https://studium.erikskopp.de/grundchem/bohrsches-atommodell/',
    },
  ],
};
