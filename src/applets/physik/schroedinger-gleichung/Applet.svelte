<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountSchroedinger } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-schroedinger]');
    if (root) mountSchroedinger(root);
  });
</script>

<Frame
  hook="schroedinger"
  canvases={[
    {
      id: 'wave',
      title: 'Wellenfunktion im Potential',
      label:
        'Das Potential und die Aufenthaltswahrscheinlichkeit des Teilchens, eingezeichnet auf der Energieachse. Die Zahlenwerte stehen unter den Diagrammen.',
      tall: true,
    },
    {
      id: 'info',
      title: 'Energieniveaus oder Transmission',
      label:
        'Bei stationären Zuständen die Energieniveaus, beim Wellenpaket die Wahrscheinlichkeit rechts von x gleich null über der Zeit',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Die Schrödinger-Gleichung bestimmt, wie sich die Wellenfunktion <Tex tex={t`\psi(x,t)`} /> eines Teilchens
    entwickelt. Das Quadrat <Tex tex={t`|\psi|^2`} /> ist die Wahrscheinlichkeitsdichte, es im Intervall
    <Tex tex={t`[x,x+\mathrm{d}x]`} /> zu finden. Das Applet zeigt zwei Dinge:
  </p>
  <ul>
    <li>
      <strong>Stationäre Zustände:</strong> Lösungen mit fester Energie, deren Dichte sich nicht ändert.
      Sie sind auf der Höhe ihrer Energie über dem Potential eingezeichnet.
    </li>
    <li>
      <strong>Wellenpakete:</strong> ein Teilchen mit ungefähr bekanntem Ort und Impuls, das sich im Potential
      bewegt, an einer Barriere teilweise reflektiert wird und teilweise hindurchläuft (Tunneleffekt).
    </li>
  </ul>

  <h3>Die Gleichung</h3>
  <p>
    Mit <Tex tex={t`\hbar=m=1`} /> lautet die zeitabhängige Schrödinger-Gleichung in einer Dimension
  </p>
  <Tex
    display
    tex={t`\mathrm{i}\,\frac{\partial\psi}{\partial t}=\hat H\psi=-\frac12\frac{\partial^2\psi}{\partial x^2}+V(x)\,\psi .`}
  />
  <p>
    Für Zustände fester Energie, <Tex tex={t`\psi(x,t)=\phi(x)\,\mathrm{e}^{-\mathrm{i}Et}`} />,
    folgt die zeitunabhängige Gleichung
    <Tex tex={t`\hat H\phi=E\phi`} />. Sie hat nur für bestimmte Energien normierbare Lösungen: Die
    Energie ist
    <em>gequantelt</em>. Weil die Lösung im Unendlichen verschwinden muss, bildet sich wie bei einer
    eingespannten Saite eine stehende Welle. Der <Tex tex={t`n`} />
    -te Zustand (<Tex tex={t`n=0,1,2,\dots`} />) hat <Tex tex={t`n`} /> Knoten.
  </p>

  <h3>Bekannte Lösungen</h3>
  <ul>
    <li>
      <strong>Harmonischer Oszillator</strong>
      <Tex tex={t`V=\tfrac12x^2`} />:{' '}
      <Tex tex={t`E_n=n+\tfrac12`} />. Äquidistante Niveaus, die Nullpunktsenergie{' '}
      <Tex tex={t`E_0=\tfrac12`} /> ist ein Quanteneffekt.
    </li>
    <li>
      <strong>Unendlich hoher Topf</strong> der Breite <Tex tex={t`w`} />:{' '}
      <Tex tex={t`E_n=\dfrac{(n+1)^2\pi^2}{2w^2}`} />. Die Niveaus wachsen quadratisch.
    </li>
    <li>
      <strong>Endlich tiefer Topf:</strong> endlich viele gebundene Zustände. Die Wellenfunktion dringt
      in den klassisch verbotenen Bereich ein und fällt dort exponentiell ab.
    </li>
    <li>
      <strong>Doppelmulde:</strong> Zwei Mulden, die durch eine Barriere getrennt sind. Die beiden tiefsten
      Niveaus liegen dicht beieinander (gerade und ungerade Kombination, Tunnelaufspaltung), das Teilchen
      „tunnelt“ zwischen den Mulden.
    </li>
  </ul>

  <h3>Tunneleffekt</h3>
  <p>
    Trifft ein Teilchen der Energie <Tex tex={t`E<V_0`} /> auf eine Rechteckbarriere der Breite{' '}
    <Tex tex={t`a`} />, klassisch kommt es nie hindurch. Quantenmechanisch ist die Transmission
  </p>
  <Tex
    display
    tex={t`T=\Bigl[1+\frac{V_0^2\sinh^2(\kappa a)}{4E(V_0-E)}\Bigr]^{-1},\qquad \kappa=\sqrt{2(V_0-E)} .`}
  />
  <p>
    Sie fällt für dicke Barrieren wie <Tex tex={t`\mathrm{e}^{-2\kappa a}`} />. Ein Wellenpaket hat
    keine scharfe Energie, deshalb mittelt das Applet <Tex tex={t`T`} /> über die Impulsverteilung des
    Pakets (gestrichelte Linie im unteren Bild). Für <Tex tex={t`E>V_0`} />
    gibt es Resonanzen (<Tex tex={t`T=1`} />) und teilweise Reflexion, die klassisch nicht auftritt.
  </p>

  <h3>Das Wellenpaket</h3>
  <p>
    Ein Gauß-Paket{' '}
    <Tex tex={t`\psi_0\propto\mathrm{e}^{-(x-x_0)^2/4\sigma^2}\,\mathrm{e}^{\mathrm{i}k_0x}`} /> hat die
    Orts- und Impulsunschärfe
    <Tex tex={t`\sigma_x=\sigma`} /> und <Tex tex={t`\sigma_k=1/(2\sigma)`} /> (minimales Produkt,{' '}
    <Tex tex={t`\sigma_x\sigma_p=\hbar/2`} />
    ). Ein freies Paket bewegt sich mit der Gruppengeschwindigkeit <Tex tex={t`v=k_0`} /> und zerfließt:
  </p>
  <Tex display tex={t`\sigma(t)=\sigma_0\sqrt{1+\Bigl(\frac{t}{2\sigma_0^2}\Bigr)^2}\;.`} />
  <p>
    Nach der Barriere sind Reflexions- und Transmissionsanteil zwei getrennte Pakete, ihre Gewichte
    sind die Wahrscheinlichkeiten.
  </p>

  <h3>Numerik</h3>
  <ul>
    <li>
      <strong>Raumgitter:</strong>
      <Tex tex={t`\psi`} /> auf Gitterpunkten, zweite Ableitung als zentrale Differenz. Der Hamilton-Operator
      wird zu einer symmetrischen Tridiagonalmatrix. An den Rändern des Gebiets ist <Tex
        tex={t`\psi=0`}
      />.
    </li>
    <li>
      <strong>Eigenzustände:</strong> Die Eigenwerte stammen aus einer Bisektion mit dem Sturmschen Abzählverfahren,
      die Eigenvektoren aus inverser Iteration mit Orthogonalisierung.
    </li>
    <li>
      <strong>Zeitentwicklung:</strong> Crank-Nicolson-Verfahren{' '}
      <Tex
        tex={t`\bigl(1+\tfrac{\mathrm{i}\Delta t}{2}\hat H\bigr)\psi^{n+1}=\bigl(1-\tfrac{\mathrm{i}\Delta t}{2}\hat H\bigr)\psi^n`}
      />
      . Es ist unitär: Die Norm bleibt exakt erhalten, und es ist unbedingt stabil. Der Zeitschritt ist
      0,01.
    </li>
  </ul>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Harmonischer Oszillator: <Tex tex={t`E_n=n+\tfrac12`} /> für <Tex tex={t`n=0,\dots,5`} /> auf 0,002.
      Unendlicher Topf: <Tex tex={t`E_n`} /> auf 0,02 %.
    </li>
    <li>
      Normierung, Orthogonalität, Parität und Knotenzahl der Zustände. Die Doppelmulde hat dicht
      beieinander liegende tiefste Niveaus.
    </li>
    <li>
      Die Norm bleibt über 2000 Zeitschritte auf zehn Stellen erhalten. Die Energie bleibt erhalten,
      ein stationärer Zustand ändert seine Dichte nicht.
    </li>
    <li>
      Freies Paket: Ort und Impuls laufen mit <Tex tex={t`v=k_0`} /> (Gitterdispersion etwa 0,4 %), die
      Breite wächst nach der Formel auf 1 % genau.
    </li>
    <li>
      Transmission des Wellenpakets an der Barriere stimmt auf 3 % mit der über das Paket
      gemittelten analytischen Formel überein.
    </li>
  </ul>

  <h3>Grenzen</h3>
  <ul>
    <li>
      Ein Teilchen in einer Dimension, ohne Spin und ohne Wechselwirkungen. Das Wasserstoffatom ist
      dreidimensional (siehe Applet zu den Orbitalen).
    </li>
    <li>
      Das Rechengebiet ist begrenzt, an seinen Rändern wird das Paket wie an einer Wand reflektiert.
      Zu lange Läufe zeigen also Echos der Wände.
    </li>
    <li>
      Das Gitter hat numerische Dispersion: Sehr kurze Wellenlängen (große <Tex tex={t`k`} />)
      laufen etwas zu langsam. Die Eigenenergien haben Fehler der Ordnung <Tex tex={t`h^2`} />.
    </li>
    <li>
      Die Einheiten sind frei (<Tex tex={t`\hbar=m=1`} />
      ). Für ein Elektron wäre die Längeneinheit der Bohr-Radius und die Energieeinheit das Hartree, wenn
      man den Potentialen eine atomare Größe gibt.
    </li>
  </ul>
</Frame>
