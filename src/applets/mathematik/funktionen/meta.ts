import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Funktionenplotter',
  description:
    'Bis zu drei Funktionen mit Parametern zeichnen, verschieben und zoomen, mit Tangente, Nullstellen, Extrema und Integral.',
  category: 'mathematik',
  tags: [
    'funktion',
    'graph',
    'plotter',
    'ableitung',
    'nullstelle',
    'extremum',
    'integral',
    'parameter',
  ],
  icon: '<path d="M3 20V4"/><path d="M3 20h18"/><path d="M5 17c3-1 4-12 7-12s3 11 7 11"/>',
  added: '2026-12-19',
  order: 10,
  studium: [
    {
      title: 'Verkettung von Funktionen',
      url: 'https://studium.erikskopp.de/maphy1/verkettung/',
    },
    {
      title: 'Injektiv, surjektiv und bijektiv',
      url: 'https://studium.erikskopp.de/maphy1/injektiv-und-surjektiv/',
    },
    {
      title: 'Übungsserie 4: Injektivität und Surjektivität',
      url: 'https://studium.erikskopp.de/maphy1/uebung/04/',
    },
  ],
};
