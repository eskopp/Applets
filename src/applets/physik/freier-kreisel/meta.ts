import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Freier Kreisel und die labile mittlere Achse',
  description:
    'Der drehmomentfreie starre Körper nach den Eulerschen Gleichungen: stabile Drehung um die kleinste und größte Achse, Umkippen um die mittlere Achse (Tennisschläger-Effekt), Polhodien auf der Drehimpulskugel.',
  category: 'physik',
  tags: [
    'kreisel',
    'euler',
    'freie drehachsen',
    'trägheitstensor',
    'tennisschläger',
    'dschanibekow',
    'polhodie',
    'starrer körper',
  ],
  icon: '<path d="M4 8h16l-3 5H7z"/><path d="M12 13v7"/><path d="M12 4v4" stroke-dasharray="2 2"/><path d="M5 20c3 1 11 1 14 0" stroke-dasharray="2 2"/>',
  added: '2026-12-19',
  order: 60,
  studium: [
    {
      title: 'Rotation um freie Achsen (Vorlesung vom 09.12.2026)',
      url: 'https://studium.erikskopp.de/exphy1/unterlagen/2026-12-09-rotation-um-freie-achsen/',
    },
    {
      title: 'Kreisel, Stabilität und Elastizität (Vorlesung vom 15.12.2026)',
      url: 'https://studium.erikskopp.de/exphy1/unterlagen/2026-12-15-kreisel-stabilitaet-und-elastizitaet/',
    },
  ],
};
