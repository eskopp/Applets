<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import './applet.css';
  import Frame from '#lib/components/Frame.svelte';
  import { SPECIES, wavelengthNm } from './spectrum';
  import { formatNumber } from '../../../lib/format';

  const t = String.raw;
  const h = SPECIES[0]!;
  const rows = [
    { name: 'Lyman', lower: 1, upper: 2 },
    { name: 'Balmer', lower: 2, upper: 3 },
    { name: 'Paschen', lower: 3, upper: 4 },
    { name: 'Brackett', lower: 4, upper: 5 },
  ].map((row) => ({ ...row, nm: wavelengthNm(h, row.lower, row.upper) }));
  import { mountSpectrum } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-spectrum]');
    if (root) mountSpectrum(root);
  });
</script>

<Frame
  hook="spectrum"
  canvases={[
    {
      id: 'levels',
      title: 'Energieniveaus',
      label:
        'Energieniveaus mit n gleich 1 bis 8 und Pfeilen für die Übergänge der gewählten Serie. Die Zahlenwerte stehen unter den Diagrammen.',
    },
    {
      id: 'strip',
      title: 'Spektrum (Wellenlänge logarithmisch)',
      label: 'Spektrallinien der gewählten Serie auf einer logarithmischen Wellenlängenachse',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Oben stehen die Energieniveaus des Atoms. Ein Elektron, das von einem höheren Niveau{' '}
    <Tex tex={t`n_2`} /> auf ein tieferes <Tex tex={t`n_1`} /> fällt, gibt die Energiedifferenz als Photon
    ab. Unten sind die entstehenden Linien auf einer logarithmischen Wellenlängenachse eingezeichnet.
    Die Linien sammeln sich zur Seriengrenze hin (gestrichelt). Das Wasserstoffspektrum ist ein reines
    Linienspektrum, weil die Niveaus gequantelt sind. Die Farben im sichtbaren Bereich sind eine Näherung
    für die Anzeige, keine Messung.
  </p>

  <h3>Rydberg-Formel</h3>
  <Tex
    display
    tex={t`\tilde\nu=\frac{1}{\lambda}=R\,Z^2\left(\frac{1}{n_1^2}-\frac{1}{n_2^2}\right),\qquad E_\gamma=h c\,\tilde\nu=E_{n_2}-E_{n_1},\qquad E_n=-\frac{h c R Z^2}{n^2}.`}
  />
  <p>
    <Tex tex={t`R`} /> ist die Rydberg-Konstante, <Tex tex={t`Z`} /> die Kernladungszahl. Für einen unendlich
    schweren Kern ist <Tex tex={t`R_\infty=1{,}0973732\cdot10^{7}\,\mathrm{m^{-1}}`} />. Weil sich
    auch der Kern bewegt, rechnet man mit der reduzierten Masse:{' '}
    <Tex tex={t`R_M=R_\infty/(1+m_e/M)`} />. Das erklärt die Isotopieverschiebung zwischen
    Wasserstoff und Deuterium: Balmer-α liegt bei Deuterium um etwa 0,18 nm tiefer. Die Wellenlängen
    gelten im Vakuum. In Luft sind sie etwas kürzer (Balmer-α in Luft: 656,28 nm).
  </p>

  <h3>Die Serien</h3>
  <p>Die Serie ist durch das untere Niveau festgelegt:</p>
  <div class="table-scroll">
    <table>
      <caption class="visually-hidden">Serien des Wasserstoffs mit der ersten Linie</caption>
      <thead>
        <tr>
          <th scope="col">Serie</th>
          <th scope="col">
            <Tex tex={t`n_1`} />
          </th>
          <th scope="col">erste Linie</th>
          <th scope="col">Bereich</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row}
          <tr>
            <td>{row.name}</td>
            <td>{row.lower}</td>
            <td>{formatNumber(row.nm, 1)} nm</td>
            <td>{row.nm < 380 ? 'Ultraviolett' : row.nm <= 780 ? 'sichtbar' : 'Infrarot'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <h3>Herkunft der Formel</h3>
  <p>
    Balmer fand 1885 eine Formel für die sichtbaren Linien, Rydberg verallgemeinerte sie. Bohr
    erklärte sie 1913 mit gequantelten Kreisbahnen, <Tex tex={t`E_n\propto-1/n^2`} />. Die
    Schrödinger-Gleichung liefert dieselben Energien (siehe die Applets zu den Orbitalen), erklärt
    zusätzlich die Form der Zustände und die Auswahlregeln.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Lyman-α bei 121,567 nm, Balmer-α bei 656,47 nm, Balmer-Grenze bei 364,7 nm, Paschen-α bei
      1875,6 nm, Ionisierungsenergie 13,598 eV.
    </li>
    <li>
      Isotopieverschiebung Wasserstoff gegen Deuterium (0,18 nm), He⁺-Linie 4 → 3 bei 468,7 nm,
      vierfache Wellenzahl bei
      <Tex tex={t`Z=2`} />.
    </li>
  </ul>

  <h3>Grenzen des Modells</h3>
  <ul>
    <li>Nur Ein-Elektron-Systeme. Atome mit mehreren Elektronen haben kompliziertere Spektren.</li>
    <li>
      Ohne Feinstruktur, Lamb-Verschiebung und Hyperfeinstruktur, die Linien sind in Wirklichkeit
      aufgespalten.
    </li>
    <li>
      Nicht jeder Übergang ist erlaubt: Die Auswahlregel <Tex tex={t`\Delta l=\pm1`} /> wirkt auf die
      Orbitale, nicht auf
      <Tex tex={t`n`} />, deshalb sind hier alle Linien der Serie aufgeführt.
    </li>
    <li>Die Intensitäten der Linien sind nicht berechnet.</li>
  </ul>
</Frame>
