<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountOrbitals } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-orbitals]');
    if (root) mountOrbitals(root);
  });
</script>

<Frame
  hook="orbitals"
  canvases={[
    {
      id: 'orbital',
      title: 'Orbital',
      label:
        'Dreidimensionale Punktwolke der Aufenthaltswahrscheinlichkeit eines Elektrons im gewählten Orbital, drehbar. Die Zahlenwerte stehen unter den Diagrammen.',
      tall: true,
    },
    {
      id: 'radial',
      title: 'Radiale Aufenthaltswahrscheinlichkeit',
      label: 'Diagramm der Wahrscheinlichkeit pro Abstand r vom Kern',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Jeder Punkt ist ein möglicher Aufenthaltsort des Elektrons. Die Punkte sind nach dem
    Betragsquadrat
    <Tex tex={t`|\psi|^2`} /> der Wellenfunktion verteilt: Wo viele Punkte liegen, ist die Aufenthaltswahrscheinlichkeit
    hoch. Ein einzelner Punkt hat keine Bedeutung, erst die Dichte der Wolke zeigt das Orbital. Blau und
    rot sind die beiden Vorzeichen von <Tex tex={t`\psi`} />. Das Vorzeichen ist nicht messbar, aber
    es entscheidet bei der Überlappung von Orbitalen, ob sich Wellen verstärken oder auslöschen
    (Bindung, Knotenflächen).
  </p>

  <h3>Die Quantenzahlen</h3>
  <ul>
    <li>
      <Tex tex={t`n=1,2,3,\dots`} /> bestimmt die Energie und die Größe. Im Wasserstoffatom gilt
      <Tex tex={t`E_n=-13{,}606\,\mathrm{eV}/n^2`} />.
    </li>
    <li>
      <Tex tex={t`l=0,\dots,n-1`} /> bestimmt die Form: <Tex tex={t`l=0`} /> ist s (Kugel), 1 ist p (Hantel),
      2 ist d, 3 ist f.
    </li>
    <li>
      <Tex tex={t`m=-l,\dots,l`} /> bestimmt die Orientierung. Das Applet zeigt die reellen Linearkombinationen
      (<Tex tex={t`p_x,p_y,p_z`} />, <Tex tex={t`d_{z^2}`} />, …), wie sie in der Chemie üblich
      sind, nicht die komplexen Eigenfunktionen von <Tex tex={t`L_z`} />.
    </li>
  </ul>

  <h3>Wellenfunktion</h3>
  <p>
    Im Wasserstoffatom (ein Elektron im Feld des Protons, Kernladung <Tex tex={t`Z=1`} />) lässt
    sich die Schrödinger-Gleichung exakt lösen. Die Lösung zerfällt in einen Radial- und einen
    Winkelteil:
  </p>
  <Tex display tex={t`\psi_{nlm}(r,\vartheta,\varphi)=R_{nl}(r)\,Y_{lm}(\vartheta,\varphi).`} />
  <p>
    Der Radialteil enthält verallgemeinerte Laguerre-Polynome, mit <Tex
      tex={t`\rho=2r/(n a_0)`}
    />{' '}
    und dem Bohrschen Radius <Tex tex={t`a_0=52{,}9\,\mathrm{pm}`} />:
  </p>
  <Tex
    display
    tex={t`R_{nl}(r)=\sqrt{\left(\tfrac{2}{n a_0}\right)^{3}\frac{(n-l-1)!}{2n\,(n+l)!}}\;e^{-\rho/2}\,\rho^{\,l}\,L_{n-l-1}^{\,2l+1}(\rho).`}
  />
  <p>
    Das Applet rechnet in atomaren Einheiten (<Tex tex={t`a_0=1`} />) und normiert so, dass das
    Integral von
    <Tex tex={t`r^2R^2`} /> über alle Abstände gleich 1 ist.
  </p>

  <h3>Radiale Verteilung und Knoten</h3>
  <p>
    Die Wahrscheinlichkeit, das Elektron in einer Kugelschale zwischen <Tex tex={t`r`} /> und{' '}
    <Tex tex={t`r+\mathrm{d}r`} />
    zu finden, ist <Tex tex={t`P(r)\,\mathrm{d}r=r^2R_{nl}^2\,\mathrm{d}r`} />. Der Faktor{' '}
    <Tex tex={t`r^2`} /> kommt vom Volumen der Schale. Deshalb liegt das Maximum der 1s-Verteilung bei
    <Tex tex={t`a_0`} />, obwohl
    <Tex tex={t`|\psi_{1s}|^2`} /> im Kern am größten ist. Ein Orbital hat insgesamt{' '}
    <Tex tex={t`n-1`} /> Knotenflächen:
    <Tex tex={t`n-l-1`} /> Kugelflächen (radiale Knoten, Nullstellen von <Tex tex={t`R`} />) und{' '}
    <Tex tex={t`l`} />
    Ebenen oder Kegel (Winkelknoten). Der mittlere Abstand ist
  </p>
  <Tex display tex={t`\langle r\rangle=\tfrac{a_0}{2}\,\bigl(3n^2-l(l+1)\bigr).`} />

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Radialteil gegen die bekannten Formeln von 1s und 2p, Normierung und mittlerer Abstand für
      alle Orbitale bis
      <Tex tex={t`n=5`} />, Zahl der radialen Knoten, Orthogonalität von 1s und 2s.
    </li>
    <li>
      Kugelflächenfunktionen bis <Tex tex={t`l=3`} />: Normierung und Orthogonalität aller Paare
      durch numerische Integration über die Kugel.
    </li>
    <li>
      Die Zufallsstichprobe liefert den richtigen mittleren Abstand und bei p-Orbitalen zwei gleich
      große Hälften mit gegensätzlichem Vorzeichen.
    </li>
  </ul>

  <h3>Grenzen des Modells</h3>
  <ul>
    <li>
      Gilt exakt nur für Ein-Elektron-Systeme (H, <Tex tex={t`\mathrm{He}^+`} />, …). In
      Mehrelektronenatomen schirmen die anderen Elektronen den Kern ab, die Orbitale sehen ähnlich
      aus, ihre Energien hängen aber auch von
      <Tex tex={t`l`} /> ab.
    </li>
    <li>Nichtrelativistisch und ohne Spin. Feinstruktur und Lamb-Verschiebung fehlen.</li>
    <li>Die Punktwolke ist eine Stichprobe, sie zeigt Wahrscheinlichkeit, keine Bahn.</li>
    <li>
      Das Bild ist auf 99 % der radialen Wahrscheinlichkeit zugeschnitten, weiter außen gibt es noch
      Ausläufer.
    </li>
  </ul>
</Frame>
