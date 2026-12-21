<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountNBody } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-nbody]');
    if (root) mountNBody(root);
  });
</script>

<Frame
  hook="nbody"
  canvases={[
    {
      id: 'sky',
      title: 'Bahnen',
      label:
        'Draufsicht auf die Körper und ihre Spuren in der Bahnebene. Die Zahlenwerte stehen unter den Diagrammen.',
      tall: true,
    },
    {
      id: 'drift',
      title: 'Erhaltung der Energie',
      label: 'Relative Abweichung der Gesamtenergie vom Startwert über der Zeit',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Mehrere Körper ziehen sich gegenseitig nach dem Newtonschen Gravitationsgesetz an und bewegen
    sich in einer Ebene. Die Spuren zeigen die letzten Bahnstücke. Alle Größen sind dimensionslos,
    die Gravitationskonstante ist
    <Tex tex={t`G=1`} />. Das untere Diagramm zeigt, wie gut die Energie erhalten bleibt, ein
    direktes Maß für die Güte der numerischen Lösung.
  </p>

  <h3>Bewegungsgleichungen</h3>
  <p>
    Auf Körper <Tex tex={t`i`} /> wirkt die Summe der Anziehungen aller anderen:
  </p>
  <Tex
    display
    tex={t`\ddot{\vec r}_i=\sum_{j\neq i}G\,m_j\,\frac{\vec r_j-\vec r_i}{\bigl(|\vec r_j-\vec r_i|^2+\varepsilon^2\bigr)^{3/2}} .`}
  />
  <p>
    Der kleine Glättungsparameter <Tex tex={t`\varepsilon`} /> (Softening) verhindert bei fast zusammenfallenden
    Körpern unendliche Kräfte. Er ist bei den meisten Beispielen null. Zwei Körper lassen sich exakt lösen
    (Kegelschnitte, die Keplerschen Gesetze). Ab drei Körpern gibt es keine allgemeine geschlossene Lösung,
    die Bahnen sind im Allgemeinen chaotisch. Nur Sonderfälle sind bekannt, zum Beispiel das Lagrange-Dreieck
    und die Acht.
  </p>

  <h3>Erhaltungsgrößen</h3>
  <ul>
    <li>
      Gesamtenergie <Tex tex={t`E=\sum\tfrac12 m_iv_i^2-\sum_{i<j}\dfrac{G m_im_j}{r_{ij}}`} />,
    </li>
    <li>
      Gesamtimpuls <Tex tex={t`\vec P=\sum m_i\vec v_i`} /> (der Schwerpunkt bewegt sich geradlinig, hier
      ruht er),
    </li>
    <li>
      Gesamtdrehimpuls <Tex tex={t`L=\sum m_i(x_iv_{y,i}-y_iv_{x,i})`} />.
    </li>
  </ul>
  <p>
    Das ist aus den Symmetrien des Problems abgeleitet (Noether-Theorem): Zeitverschiebung,
    Verschiebung und Drehung. Beim Zweikörperproblem ist der Flächensatz (zweites Keplersches
    Gesetz) gleichbedeutend mit der Drehimpulserhaltung.
  </p>

  <h3>Integrationsverfahren</h3>
  <ul>
    <li>
      <strong>Explizites Euler-Verfahren:</strong>{' '}
      <Tex tex={t`\vec r\leftarrow\vec r+\vec v\,\Delta t`} />,
      <Tex tex={t`\vec v\leftarrow\vec v+\vec a\,\Delta t`} />. Einfach, aber nur von erster
      Ordnung. Es pumpt Energie in das System, Bahnen spiralen nach außen. Zum Vergleich gedacht.
    </li>
    <li>
      <strong>Leapfrog (Geschwindigkeits-Verlet):</strong> halber Geschwindigkeitsschritt, voller
      Ortsschritt, halber Geschwindigkeitsschritt. Zweite Ordnung, <em>symplektisch</em>: Die
      Energie schwankt, driftet aber nicht, auch über sehr viele Umläufe. Deshalb ist es in der
      Himmelsmechanik beliebt.
    </li>
    <li>
      <strong>Runge-Kutta vierter Ordnung:</strong> sehr genau bei kleinem Schritt, aber nicht symplektisch:
      Die Energie driftet langsam, bei sehr langen Läufen.
    </li>
  </ul>
  <p>
    Der Zeitschritt ist fest und unabhängig von der Bildrate. Bei engen Begegnungen genügt ein
    fester Schritt nicht, dort wächst der Fehler. Das ist beim Pythagoräischen Problem sichtbar: Es
    zeigt, wie empfindlich Dreikörperbahnen sind.
  </p>

  <h3>Die Beispiele</h3>
  <ul>
    <li>
      <strong>Kreisbahn und Ellipse:</strong> Umlaufdauer <Tex tex={t`T=2\pi\sqrt{a^3/(G(M+m))}`} />
      , bei Radius 1 und Gesamtmasse 1001 also <Tex tex={t`T=0{,}1986`} />. Die Ellipse hat die
      Exzentrizität 0,5.
    </li>
    <li>
      <strong>Figur-Acht:</strong> Anfangsbedingungen nach Chenciner und Montgomery (2000), Periode
      <Tex tex={t`T\approx6{,}3259`} />. Die Bahn ist nur schwach stabil, Störungen wachsen langsam
      an.
    </li>
    <li>
      <strong>Lagrange-Dreieck:</strong> Drei gleiche Massen am gleichseitigen Dreieck rotieren starr.
      Das ist bei gleichen Massen instabil.
    </li>
    <li>
      <strong>Pythagoräisches Problem:</strong> Massen 3, 4, 5 in Ruhe an den Ecken eines 3-4-5-Dreiecks
      (Burrau 1913), das Standardbeispiel für Chaos im Dreikörperproblem.
    </li>
    <li>
      <strong>Stern mit Planeten und Sternhaufen:</strong> Viele Körper, bei denen die Bahnen sich gegenseitig
      stören.
    </li>
  </ul>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Kepler: Umlaufdauer, Bahnschluss nach einer Periode, Energie über 10 Umläufe mit Leapfrog
      besser als mit Euler, Flächensatz.
    </li>
    <li>
      Impuls-, Schwerpunkt- und Drehimpulserhaltung, Energie der Acht (relative Abweichung unter{' '}
      <Tex tex={t`10^{-8}`} /> bei RK4).
    </li>
    <li>
      Die Acht kehrt nach einer Periode zum Start zurück, das Lagrange-Dreieck bleibt zunächst
      gleichseitig.
    </li>
    <li>Die Glättung liefert endliche Beschleunigungen bei fast zusammenfallenden Körpern.</li>
  </ul>

  <h3>Grenzen</h3>
  <ul>
    <li>
      Newtonsche Punktmassen in der Ebene. Keine Relativitätstheorie (Periheldrehung), keine
      Ausdehnung der Körper, keine Stöße.
    </li>
    <li>
      Fester Zeitschritt: Nahe Begegnungen werden schlecht aufgelöst. Ein adaptives Verfahren wäre
      genauer, aber nicht symplektisch.
    </li>
    <li>
      Chaotische Bahnen sind nach einiger Zeit nicht mehr vorhersagbar, kleine Änderungen von
      Schritt oder Verfahren führen zu anderen Verläufen. Das ist Eigenschaft des Problems, nicht
      nur der Numerik.
    </li>
    <li>
      Die Zeiteinheit ist frei gewählt. Für die Sonne-Erde-Bahn mit <Tex tex={t`G=4\pi^2`} /> in Astronomischen
      Einheiten und Jahren würde man umskalieren.
    </li>
  </ul>
</Frame>
