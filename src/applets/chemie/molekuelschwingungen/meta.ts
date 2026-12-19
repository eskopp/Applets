import type { AppletMeta } from '../../../lib/applet-types';

export const meta: AppletMeta = {
  title: 'Molekülschwingungen und IR-Spektroskopie',
  description:
    'Morse-Potential, Schwingungsniveaus und Obertöne zweiatomiger Moleküle sowie die Normalschwingungen von CO₂ und H₂O mit IR-Aktivität.',
  category: 'chemie',
  tags: [
    'schwingung',
    'morse',
    'infrarot',
    'ir-spektroskopie',
    'normalmoden',
    'co2',
    'anharmonizität',
    'hcl',
  ],
  icon: '<circle cx="5" cy="12" r="3"/><circle cx="19" cy="12" r="3"/><path d="M8 12c1-3 2-3 3 0s2 3 3 0 1-1.5 2 0"/>',
  added: '2026-12-19',
  order: 50,
  studium: [
    {
      title: 'Anregung und Spektroskopie',
      url: 'https://studium.erikskopp.de/grundchem/anregung-und-spektroskopie/',
    },
    {
      title: 'Bohr-Modell und Spektroskopie (Vorlesung vom 27.11.2026)',
      url: 'https://studium.erikskopp.de/grundchem/unterlagen/2026-11-27-bohr-modell-und-spektroskopie/',
    },
  ],
};
