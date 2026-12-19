import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Kardanisch aufgehängter Kreisel',
  description:
    'Rotor mit zwei Kardanrahmen, dessen drei Achsen sich im Massenmittelpunkt schneiden: feste Drehimpulsachse im Raum, Kardanwinkel, Gimbal Lock, äußeres Drehmoment und Zusatzgewicht.',
  category: 'physik',
  tags: [
    'kreisel',
    'kardan',
    'gimbal',
    'gimbal lock',
    'drehimpuls',
    'drehmoment',
    'gyroskop',
    'präzession',
  ],
  icon: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="9" ry="4"/><circle cx="12" cy="12" r="2.2"/><path d="M12 3v18" stroke-dasharray="2 2"/>',
  added: '2026-12-19',
  order: 65,
  studium: [
    {
      title:
        'Kreisel, Stabilität und Elastizität: kardanisch aufgehängter Kreisel (Vorlesung vom 15.12.2026)',
      url: 'https://studium.erikskopp.de/exphy1/unterlagen/2026-12-15-kreisel-stabilitaet-und-elastizitaet/',
    },
  ],
};
