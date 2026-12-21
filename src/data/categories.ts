export const categories = [
  {
    id: 'mathematik',
    title: 'Mathematik',
    description: 'Funktionen, Geometrie, Zahlen und Verfahren zum Ausprobieren.',
  },
  {
    id: 'physik',
    title: 'Physik',
    description: 'Simulationen von Bewegung, Feldern, Wellen und Energie.',
  },
  {
    id: 'chemie',
    title: 'Chemie',
    description: 'Reaktionen, Moleküle und Gleichgewichte anschaulich erkunden.',
  },
  {
    id: 'informatik',
    title: 'Informatik',
    description: 'Algorithmen, Datenstrukturen und Automaten sichtbar gemacht.',
  },
  {
    id: 'kryptografie',
    title: 'Kryptografie',
    description: 'Verschlüsselung, Hashfunktionen und Protokolle zum Nachvollziehen.',
  },
  {
    id: 'astronomie',
    title: 'Astronomie',
    description: 'Bahnen, Himmelsmechanik und Beobachtung.',
  },
  {
    id: 'spiele-und-logik',
    title: 'Spiele und Logik',
    description: 'Rätsel, Strategie und logisches Denken.',
  },
  {
    id: 'werkzeuge',
    title: 'Allgemeine Werkzeuge',
    description: 'Rechner, Umrechner und kleine Helfer für den Alltag.',
  },
] as const;

export type CategoryId = (typeof categories)[number]['id'];
export type Category = (typeof categories)[number];

export function getCategory(id: string): Category | undefined {
  return categories.find((category) => category.id === id);
}
