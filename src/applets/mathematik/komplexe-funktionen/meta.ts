import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Komplexe Funktionen und Abbildungen',
  description:
    'Gebietsfärbung und Bild des Gitters unter Funktionen wie z², 1/z, e^z oder sin z, mit Testpunkt und eigenem Ausdruck.',
  category: 'mathematik',
  tags: [
    'komplex',
    'abbildung',
    'gebietsfärbung',
    'holomorph',
    'joukowski',
    'euler',
    'cauchy-riemann',
  ],
  icon: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16" stroke-dasharray="2 2"/><path d="M12 12l5-4"/>',
  added: '2026-12-19',
  order: 20,
  studium: [
    {
      title: 'Eulerform und Potenzen komplexer Zahlen',
      url: 'https://studium.erikskopp.de/maphy1/eulerform-und-potenzen/',
    },
    {
      title: 'Wurzeln und Gleichungen mit komplexen Zahlen',
      url: 'https://studium.erikskopp.de/maphy1/wurzeln-und-gleichungen/',
    },
    {
      title: 'Übungsserie 2: komplexe Zahlen und Schwingungen',
      url: 'https://studium.erikskopp.de/maphy1/uebung/02/',
    },
    {
      title: 'Hausaufgabenserie 2',
      url: 'https://studium.erikskopp.de/maphy1/hausaufgaben/02/',
    },
  ],
};
