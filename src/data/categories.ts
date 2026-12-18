export const categories = [
  {
    id: 'mathematik',
    title: 'Mathematik',
    description: 'Funktionen, Geometrie, Zahlen und Verfahren zum Ausprobieren.',
    hue: 255,
  },
  {
    id: 'physik',
    title: 'Physik',
    description: 'Simulationen von Bewegung, Feldern, Wellen und Energie.',
    hue: 215,
  },
  {
    id: 'chemie',
    title: 'Chemie',
    description: 'Reaktionen, Moleküle und Gleichgewichte anschaulich erkunden.',
    hue: 150,
  },
  {
    id: 'informatik',
    title: 'Informatik',
    description: 'Algorithmen, Datenstrukturen und Automaten sichtbar gemacht.',
    hue: 285,
  },
  {
    id: 'kryptografie',
    title: 'Kryptografie',
    description: 'Verschlüsselung, Hashfunktionen und Protokolle zum Nachvollziehen.',
    hue: 35,
  },
  {
    id: 'astronomie',
    title: 'Astronomie',
    description: 'Bahnen, Himmelsmechanik und Beobachtung.',
    hue: 320,
  },
  {
    id: 'spiele-und-logik',
    title: 'Spiele und Logik',
    description: 'Rätsel, Strategie und logisches Denken.',
    hue: 0,
  },
  {
    id: 'werkzeuge',
    title: 'Allgemeine Werkzeuge',
    description: 'Rechner, Umrechner und kleine Helfer für den Alltag.',
    hue: 185,
  },
] as const;

export type CategoryId = (typeof categories)[number]['id'];
export type Category = (typeof categories)[number];

export function getCategory(id: string): Category | undefined {
  return categories.find((category) => category.id === id);
}
