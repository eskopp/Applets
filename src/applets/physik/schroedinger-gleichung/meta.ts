import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Schrödinger-Gleichung in einer Dimension',
  description:
    'Stationäre Zustände und Wellenpakete im harmonischen Oszillator, Potentialtopf, Doppelmulde und an Barriere und Stufe, mit Tunneleffekt und Vergleich mit der Theorie.',
  category: 'physik',
  tags: [
    'schrödinger',
    'quantenmechanik',
    'wellenpaket',
    'tunneleffekt',
    'potentialtopf',
    'harmonischer oszillator',
    'crank-nicolson',
  ],
  icon: '<path d="M3 12c2-6 3-6 5 0s3 6 5 0 3-6 5 0"/><path d="M3 20V4M3 20h18"/>',
  added: '2026-12-19',
  order: 70,
  studium: [
    {
      title: 'Quantenmechanik und Atomorbitale (Vorlesung vom 11.12.2026)',
      url: 'https://studium.erikskopp.de/grundchem/unterlagen/2026-12-11-quantenmechanik-und-atomorbitale/',
    },
  ],
};
