<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountPlotter } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-plotter]');
    if (root) mountPlotter(root);
  });
</script>

<Frame
  hook="plotter"
  canvases={[
    {
      id: 'plot',
      title: 'Funktionsgraphen',
      label:
        'Graphen der eingegebenen Funktionen mit Tangente, Nullstellen und Extrema, verschiebbar und zoombar. Die Zahlenwerte stehen unter dem Diagramm.',
      tall: true,
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Gib bis zu drei Funktionen <Tex tex={t`f(x),\,g(x),\,h(x)`} /> ein. Parameter{' '}
    <Tex tex={t`a,b,c`} /> lassen sich mit Schiebereglern ändern, zum Beispiel{' '}
    <Tex tex={t`a x^2+b`} />, und so sieht man, wie ein Parameter den Graphen verschiebt, streckt
    oder spiegelt. Auf dem Graphen von <Tex tex={t`f`} /> erscheinen die Tangente an der gewählten Stelle,
    die Nullstellen (schwarze Punkte) und die lokalen Extrema (grüne Punkte). Optional wird die Fläche
    unter
    <Tex tex={t`f`} /> zwischen zwei Grenzen eingefärbt.
  </p>

  <h3>Schreibweise</h3>
  <ul>
    <li>
      Rechenzeichen <code>+ - * / ^</code>, Klammern, auch implizite Multiplikation: <code>2x</code>
      , <code>3(x+1)</code>.
    </li>
    <li>
      Potenzen binden stärker als das Vorzeichen, <code>-x^2</code> bedeutet <Tex tex={t`-(x^2)`} />
      . <code>2^3^2</code> ist <Tex tex={t`2^{(3^2)}`} />.
    </li>
    <li>
      Funktionen:{' '}
      <code>sin cos tan asin acos atan sinh cosh tanh exp ln log sqrt abs floor ceil sign</code>,
      dabei ist <code>ln</code> der natürliche und <code>log</code> der Zehnerlogarithmus.
    </li>
    <li>
      Winkel im Bogenmaß. <code>pi</code> und <code>e</code> sind Konstanten.
    </li>
  </ul>

  <h3>Wie die Werte berechnet werden</h3>
  <ul>
    <li>
      <strong>Ableitung:</strong> zentraler Differenzenquotient
      <Tex tex={t`f'(x)\approx\dfrac{f(x+h)-f(x-h)}{2h}`} /> mit sehr kleinem <Tex tex={t`h`} />,
      Fehler von der Ordnung
      <Tex tex={t`h^2`} />.
    </li>
    <li>
      <strong>Nullstellen:</strong> Vorzeichenwechsel auf einem feinen Gitter über dem sichtbaren
      Bereich, danach Bisektion. Polstellen wie bei <Tex tex={t`1/x`} /> werden ausgeschlossen, indem
      man prüft, ob der Funktionswert dort wirklich klein ist. Eine Nullstelle <em>ohne</em>{' '}
      Vorzeichenwechsel (wie bei <Tex tex={t`x^2`} />) findet das Verfahren nicht.
    </li>
    <li>
      <strong>Extrema:</strong> Vorzeichenwechsel der numerischen Ableitung. Plus nach Minus ist ein Maximum,
      Minus nach Plus ein Minimum.
    </li>
    <li>
      <strong>Integral:</strong> Simpson-Regel mit 2000 Teilintervallen,
      <Tex tex={t`\int_a^b f\,\mathrm{d}x\approx\tfrac h3\bigl(f_0+4f_1+2f_2+\dots+f_n\bigr)`} />.
    </li>
  </ul>

  <h3>Der Parser</h3>
  <p>
    Der Eingabetext wird nicht mit <code>eval</code> ausgeführt. Ein eigener Parser zerlegt ihn in Zahlen,
    Namen und Operatoren, baut einen Syntaxbaum und wertet diesen aus. Unbekannte Namen oder Klammerfehler
    werden mit einer Meldung abgelehnt. So lässt sich weder Code einschleusen noch etwas beschädigen.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Parser: Punkt vor Strich, Rechtsassoziativität der Potenz, Vorrang von Potenz vor Minus,
      implizite Multiplikation, Konstanten, Fehlermeldungen, kein Zugriff auf Objekteigenschaften.
    </li>
    <li>
      Ableitung gegen exakte Werte, Nullstellen von <Tex tex={t`x^3-x`} /> und{' '}
      <Tex tex={t`\sin x`} />, keine Scheinnullstellen bei <Tex tex={t`1/x`} /> und{' '}
      <Tex tex={t`\tan x`} />, Extrema, Integrale mit bekannten Ergebnissen.
    </li>
  </ul>

  <h3>Grenzen</h3>
  <ul>
    <li>
      Nur Funktionen einer Variablen, explizit in der Form <Tex tex={t`y=f(x)`} />.
    </li>
    <li>
      Numerische Verfahren: Sehr enge Doppelnullstellen, Extrema in Sprüngen oder sehr schnelle
      Schwingungen können übersehen werden.
    </li>
    <li>
      Sprungstellen werden nicht verbunden, Polstellen unterbrechen die Kurve. Das Integral über
      eine Polstelle ist nicht aussagekräftig.
    </li>
    <li>Gleitkommazahlen rechnen mit rund 15 Stellen, sehr große Werte verlieren Genauigkeit.</li>
  </ul>
</Frame>
