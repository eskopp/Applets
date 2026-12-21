<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountOscillations } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-oscillations]');
    if (root) mountOscillations(root);
  });
</script>

<Frame
  hook="oscillations"
  canvases={[
    {
      id: 'phase',
      title: 'Phasenraum',
      label: 'Bahn der Konzentrationen x und y im Phasenraum mit dem stationären Punkt',
    },
    {
      id: 'series',
      title: 'Zeitverlauf',
      label: 'Konzentrationen x und y über der Zeit',
    },
    {
      id: 'bifurcation',
      title: 'Bifurkationsdiagramm',
      label:
        'Größter und kleinster Wert von x nach dem Einschwingen in Abhängigkeit von B. Die Verzweigung bei B gleich 1 plus A Quadrat markiert den Beginn der Oszillationen.',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Zwei Zwischenprodukte <Tex tex={t`X`} /> und <Tex tex={t`Y`} /> reagieren, während die Ausgangsstoffe
    <Tex tex={t`A`} />
    und <Tex tex={t`B`} /> von außen nachgeliefert werden. Der Phasenraum zeigt die Bahn von{' '}
    <Tex tex={t`(x,y)`} />, der Zeitverlauf beide Konzentrationen. Oberhalb einer Schwelle dreht
    sich die Bahn immer weiter auf demselben Kreis, dem
    <em>Grenzzyklus</em>: Die Konzentrationen schwingen, ohne dass das System ins Gleichgewicht
    kommt. Das Diagramm unten zeigt, bei welchem <Tex tex={t`B`} /> das beginnt.
  </p>

  <h3>Das Modell</h3>
  <p>
    Der Brusselator wurde 1968 von Prigogine und Lefever in Brüssel als einfachstes Modell für
    selbstorganisierte chemische Oszillationen vorgeschlagen. Er ist kein Modell einer bestimmten
    realen Reaktion, sondern ein theoretisches Beispiel. Das Schema mit konstant gehaltenen{' '}
    <Tex tex={t`A`} /> und <Tex tex={t`B`} />:
  </p>
  <Tex display tex={t`A\to X,\qquad B+X\to Y+D,\qquad 2X+Y\to 3X,\qquad X\to E .`} />
  <p>
    Der dritte Schritt ist autokatalytisch: <Tex tex={t`X`} /> beschleunigt seine eigene Bildung. Mit
    dimensionslosen Konzentrationen und Zeiten lauten die Geschwindigkeitsgleichungen
  </p>
  <Tex
    display
    tex={t`\frac{\mathrm{d}x}{\mathrm{d}t}=A+x^{2}y-(B+1)\,x,\qquad \frac{\mathrm{d}y}{\mathrm{d}t}=B\,x-x^{2}y .`}
  />

  <h3>Stationärer Zustand und Stabilität</h3>
  <p>
    Der einzige stationäre Zustand ist <Tex tex={t`(x^*,y^*)=(A,\,B/A)`} />. Die Jacobi-Matrix dort
    ist
  </p>
  <Tex
    display
    tex={t`J=\begin{pmatrix}B-1 & A^{2}\\ -B & -A^{2}\end{pmatrix},\qquad \operatorname{tr}J=B-1-A^{2},\quad \det J=A^{2}.`}
  />
  <p>
    Solange die Spur negativ ist, ist der Zustand stabil (alle Störungen klingen ab). Bei
    <Tex tex={t`B_c=1+A^{2}`} /> wird die Spur null, die Eigenwerte sind rein imaginär
    <Tex tex={t`\pm iA`} />: Hier liegt eine <em>Hopf-Bifurkation</em>. Darüber ist der Zustand
    instabil, die Lösung wächst auf einen Grenzzyklus. Direkt hinter der Schwelle ist die Periode
    etwa <Tex tex={t`2\pi/A`} />, weiter oben wird sie länger, und die Schwingung wird kantig
    (Relaxationsschwingung).
  </p>

  <h3>Bezug zu realen Reaktionen</h3>
  <p>
    Reale oszillierende Reaktionen wie die Belousov-Zhabotinsky- oder die Briggs-Rauscher-Reaktion
    haben viele Zwischenprodukte. Ihre Modelle (zum Beispiel der Oregonator) zeigen dasselbe
    Prinzip: Autokatalyse plus Rückkopplung bei einem Fluss weit weg vom Gleichgewicht. Die zweite
    Hauptsatz-Bedingung ist dabei nicht verletzt, denn das
    <em>Gesamtsystem</em> ist offen und gibt Entropie ab, nur die Zwischenprodukte schwingen.
  </p>

  <h3>Numerik</h3>
  <p>
    Die Gleichungen werden mit dem Runge-Kutta-Verfahren vierter Ordnung bei einem Schritt von 0,01
    gelöst. Das Bifurkationsdiagramm startet für jedes <Tex tex={t`B`} /> nahe am stationären Punkt, integriert
    160 Zeiteinheiten zum Einschwingen und liest dann 60 Einheiten lang den kleinsten und größten Wert
    von <Tex tex={t`x`} /> ab.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Der stationäre Punkt ist ein Fixpunkt, Spur und Determinante stimmen mit der numerischen
      Jacobi-Matrix überein.
    </li>
    <li>
      Unterhalb der Schwelle klingt die Lösung ab, oberhalb schwingt sie dauerhaft mit einer Periode
      nahe <Tex tex={t`2\pi/A`} />.
    </li>
    <li>
      Der Grenzzyklus ist unabhängig vom Startpunkt, das Verfahren konvergiert bei halbem Schritt.
    </li>
    <li>
      Das Bifurkationsdiagramm zeigt Amplitude null unter und deutlich größer als null über der
      Schwelle.
    </li>
  </ul>

  <h3>Grenzen des Modells</h3>
  <ul>
    <li>
      Theoretisches Modell, nicht an eine reale Reaktion angepasst. Die Einheiten sind
      dimensionslos.
    </li>
    <li>
      Die Konzentrationen von A und B werden konstant gehalten (offenes System), im Becherglas ohne
      Zufuhr klingen echte Oszillationen ab.
    </li>
    <li>
      Räumlich homogen, also ohne die Wellen und Spiralen, die man in einer Petrischale beobachtet.
    </li>
    <li>Die Zeitskala hat keine feste Bedeutung in Sekunden.</li>
  </ul>
</Frame>
