<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountVibrations } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-vibrations]');
    if (root) mountVibrations(root);
  });
</script>

<Frame
  hook="vibrations"
  canvases={[
    {
      id: 'molecule',
      title: 'Schwingung',
      label:
        'Animation der Atome bei der gewählten Schwingung. Die Zahlenwerte stehen unter den Diagrammen.',
    },
    {
      id: 'diagram',
      title: 'Potential und Niveaus',
      label:
        'Bei zweiatomigen Molekülen das Morse- und das harmonische Potential mit den Schwingungsniveaus, bei CO₂ und H₂O die Lage der Normalschwingungen.',
    },
    {
      id: 'spectrum',
      title: 'Spektrum',
      label: 'Lage der Übergänge im Infrarotspektrum, Morse-Modell gegen harmonische Näherung',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Ein Molekül schwingt, auch am absoluten Nullpunkt (Nullpunktsenergie). Bei zweiatomigen
    Molekülen kann man die Schwingung als Bewegung der beiden Kerne im Potential{' '}
    <Tex tex={t`V(r)`} /> der Bindung verstehen. Das Diagramm zeigt dieses Potential, die erlaubten Energieniveaus
    und die Näherung durch eine Parabel. Mehratomige Moleküle schwingen in Normalschwingungen, bei denen
    alle Atome mit derselben Frequenz durch ihre Ruhelage laufen.
  </p>

  <h3>Harmonischer Oszillator</h3>
  <p>
    Nahe dem Gleichgewichtsabstand <Tex tex={t`r_e`} /> ist das Potential eine Parabel,
    <Tex tex={t`V=\tfrac12k(r-r_e)^2`} />, mit der Kraftkonstante <Tex tex={t`k`} />. Die Wellenzahl
    der Schwingung ist
  </p>
  <Tex
    display
    tex={t`\tilde\nu_e=\frac{1}{2\pi c}\sqrt{\frac{k}{\mu}},\qquad \mu=\frac{m_1m_2}{m_1+m_2}.`}
  />
  <p>
    <Tex tex={t`\mu`} /> ist die reduzierte Masse. Schwere Atome und weiche Bindungen schwingen langsam,
    leichte Atome und feste Bindungen schnell: H₂ schwingt bei 4400 cm⁻¹, HCl bei 2990 cm⁻¹, CO bei 2170
    cm⁻¹. Die Niveaus liegen äquidistant bei{' '}
    <Tex tex={t`E_v=h c\,\tilde\nu_e\,(v+\tfrac12)`} /> und der Auswahlregel{' '}
    <Tex tex={t`\Delta v=\pm1`} />.
  </p>

  <h3>Morse-Potential und Anharmonizität</h3>
  <p>
    Reale Bindungen lassen sich weiter auseinanderziehen als zusammendrücken, und bei großem Abstand
    wird das Molekül getrennt. Das Morse-Potential beschreibt das mit drei Parametern:
  </p>
  <Tex display tex={t`V(r)=D_e\bigl(1-e^{-a(r-r_e)}\bigr)^2,\qquad a=\sqrt{\frac{k}{2D_e}}.`} />
  <p>
    Die Schrödinger-Gleichung dazu ist exakt lösbar. Die Niveaus rücken mit wachsendem{' '}
    <Tex tex={t`v`} /> zusammen:
  </p>
  <Tex
    display
    tex={t`\tilde E_v=\tilde\nu_e\,(v+\tfrac12)-\tilde\nu_e x_e\,(v+\tfrac12)^2,\qquad \tilde D_e=\frac{\tilde\nu_e^{2}}{4\,\tilde\nu_e x_e}.`}
  />
  <p>
    Dadurch liegt die Grundschwingung (<Tex tex={t`0\to1`} />) bei{' '}
    <Tex tex={t`\tilde\nu_e-2\tilde\nu_ex_e`} />, etwas unter dem harmonischen Wert, und die
    Obertöne (<Tex tex={t`0\to2,3,\dots`} />) liegen unter den ganzzahligen Vielfachen. Obertöne
    sind nach der strengen Auswahlregel verboten, treten durch die Anharmonizität aber schwach auf.
    Die Applet-Werte für HCl: Grundton 2885 cm⁻¹, erster Oberton 5665 cm⁻¹, beide stimmen mit dem
    gemessenen Spektrum überein.
  </p>

  <h3>Wann ist eine Schwingung im IR sichtbar?</h3>
  <p>
    Infrarotlicht wird absorbiert, wenn sich bei der Schwingung das Dipolmoment ändert. Deshalb
    haben H₂ und N₂ kein IR-Spektrum, obwohl sie schwingen (sie sind Raman-aktiv). CO₂ zeigt: Die
    symmetrische Streckschwingung ändert den Dipol nicht (inaktiv), die Knick- und die asymmetrische
    Streckschwingung schon. Die Bande bei 2349 cm⁻¹ (4,26 µm) ist der Grund, warum CO₂ als
    Treibhausgas wirkt. Wasser hat drei Normalschwingungen, alle IR-aktiv. Ein nichtlineares Molekül
    aus <Tex tex={t`N`} /> Atomen hat <Tex tex={t`3N-6`} /> Normalschwingungen, ein lineares{' '}
    <Tex tex={t`3N-5`} />.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Morse-Potential: Minimum null bei <Tex tex={t`r_e`} />, Grenzwert <Tex tex={t`D_e`} />,
      Krümmung gleich der Kraftkonstante (HCl: 516 N/m).
    </li>
    <li>
      Grundton und Oberton von HCl und CO gegen die bekannten Werte, abnehmender Niveauabstand,
      Umkehrpunkte auf dem Potential.
    </li>
    <li>
      Bei allen Normalschwingungen ruht der Schwerpunkt, die IR-Aktivität von CO₂ und H₂O stimmt.
    </li>
  </ul>

  <h3>Grenzen des Modells</h3>
  <ul>
    <li>
      Konstanten aus den Gasphasenspektren (NIST Webbook), die Morse-Tiefe <Tex tex={t`D_e`} /> aus der
      Anharmonizität ist nur eine Näherung der wahren Dissoziationsenergie.
    </li>
    <li>
      Ohne Rotation (die Banden bestehen real aus vielen Rotationslinien) und ohne Intensitäten.
    </li>
    <li>
      Die Normalschwingungen sind schematische Bewegungsmuster, die echten Moden enthalten kleine
      Zusatzanteile.
    </li>
    <li>Die Animation ist stark verlangsamt, echte Schwingungen dauern etwa 10 Femtosekunden.</li>
  </ul>
</Frame>
