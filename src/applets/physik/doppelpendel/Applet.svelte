<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountDoublePendulum } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-doublependulum]');
    if (root) mountDoublePendulum(root);
  });
</script>

<Frame
  hook="doublependulum"
  canvases={[
    {
      id: 'swing',
      title: 'Doppelpendel',
      label:
        'Ein Doppelpendel mit seiner Bahnspur. Eine halbtransparente zweite Kopie startet mit einem winzigen Unterschied. Die Zahlenwerte stehen unter den Diagrammen.',
      tall: true,
    },
    {
      id: 'divergence',
      title: 'Auseinanderlaufen der Kopien',
      label: 'Logarithmus des Abstands der beiden Kopien im Phasenraum über der Zeit',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Ein zweites Pendel hängt am Ende des ersten. Das System ist rein deterministisch: Die
    Anfangswerte legen die Bewegung für alle Zeiten fest. Trotzdem ist sie bei großen Auslenkungen
    nicht vorhersagbar. Das Applet lässt eine zweite, halbtransparente Kopie mit einem winzigen
    Unterschied im Anfangswinkel mitlaufen. Das untere Diagramm zeigt den Abstand der beiden im
    Phasenraum auf einer logarithmischen Achse. Bei chaotischer Bewegung steigt er zunächst
    geradlinig an, der Abstand wächst also exponentiell, bis die Kopien völlig verschiedene Bahnen
    nehmen.
  </p>

  <h3>Bewegungsgleichungen</h3>
  <p>
    Mit den Winkeln <Tex tex={t`\theta_1,\theta_2`} /> zur Senkrechten, den Massen{' '}
    <Tex tex={t`m_1,m_2`} /> und den Längen
    <Tex tex={t`l_1,l_2`} /> lautet die Lagrange-Funktion <Tex tex={t`L=T-V`} /> mit
  </p>
  <Tex
    display
    tex={t`T=\tfrac12(m_1+m_2)l_1^2\dot\theta_1^2+\tfrac12m_2l_2^2\dot\theta_2^2+m_2l_1l_2\dot\theta_1\dot\theta_2\cos(\theta_1-\theta_2),`}
  />
  <Tex display tex={t`V=-(m_1+m_2)\,g\,l_1\cos\theta_1-m_2\,g\,l_2\cos\theta_2 .`} />
  <p>
    Die Euler-Lagrange-Gleichungen sind zwei gekoppelte nichtlineare Differentialgleichungen zweiter
    Ordnung. Aufgelöst nach den Winkelbeschleunigungen ergibt sich mit{' '}
    <Tex tex={t`\Delta=\theta_1-\theta_2`} /> und
    <Tex tex={t`D=2m_1+m_2-m_2\cos2\Delta`} />:
  </p>
  <Tex
    display
    tex={t`\ddot\theta_1=\frac{-g(2m_1+m_2)\sin\theta_1-m_2g\sin(\theta_1-2\theta_2)-2\sin\Delta\,m_2\bigl(\dot\theta_2^2l_2+\dot\theta_1^2l_1\cos\Delta\bigr)}{l_1D},`}
  />
  <Tex
    display
    tex={t`\ddot\theta_2=\frac{2\sin\Delta\,\bigl(\dot\theta_1^2l_1(m_1+m_2)+g(m_1+m_2)\cos\theta_1+\dot\theta_2^2l_2m_2\cos\Delta\bigr)}{l_2D}.`}
  />

  <h3>Kleine Schwingungen: reguläre Normalmoden</h3>
  <p>
    Für kleine Winkel kann man linearisieren. Bei gleichen Massen und Längen gibt es zwei
    Normalmoden mit
  </p>
  <Tex display tex={t`\omega_\pm^{2}=\frac gl\,\bigl(2\mp\sqrt2\bigr),`} />
  <p>
    der langsamen, gleichphasigen (<Tex tex={t`\theta_2=\sqrt2\,\theta_1`} />) und der schnellen,
    gegenphasigen (<Tex tex={t`\theta_2=-\sqrt2\,\theta_1`} />
    ). Starte mit den passenden Voreinstellungen: Die Bewegung ist dann periodisch und die Kopie bleibt
    dicht dabei.
  </p>

  <h3>Chaos und Lyapunov-Exponent</h3>
  <p>
    Bei großen Energien wird die Bewegung chaotisch: Der Abstand <Tex tex={t`d(t)`} /> zweier anfangs
    benachbarter Zustände wächst wie{' '}
    <Tex tex={t`d(t)\approx d_0\,\mathrm{e}^{\lambda t}`} /> mit dem größten Lyapunov-Exponenten
    <Tex tex={t`\lambda>0`} />. Das Applet schätzt <Tex tex={t`\lambda`} /> als Steigung einer Geraden
    durch
    <Tex tex={t`\ln d(t)`} />. Die Vorhersagezeit für eine Genauigkeit <Tex tex={t`\Delta`} /> bei einem
    Anfangsfehler
    <Tex tex={t`d_0`} /> ist etwa <Tex tex={t`\tfrac1\lambda\ln(\Delta/d_0)`} />: Ein zehntausendmal
    genauerer Anfangswert verlängert die Vorhersage nur um <Tex tex={t`\ln(10^4)/\lambda`} />. Das
    ist der Schmetterlingseffekt.
  </p>
  <p>
    Der Abstand wird im Phasenraum der vier Größen{' '}
    <Tex tex={t`(\theta_1,\dot\theta_1,\theta_2,\dot\theta_2)`} /> gemessen, die Winkel modulo{' '}
    <Tex tex={t`2\pi`} />. Er sättigt, sobald die Kopien weit auseinander sind, die Steigung gilt
    nur im linearen Anfangsbereich.
  </p>

  <h3>Numerik</h3>
  <p>
    Klassisches Runge-Kutta-Verfahren vierter Ordnung mit festem Schritt von 2 ms. Die Energie ist
    erhalten, das Diagramm der Energieabweichung bleibt auch bei chaotischer Bewegung unter{' '}
    <Tex tex={t`10^{-6}`} />. Die Bahn selbst ist über lange Zeit trotzdem nur so genau wie die
    Anfangswerte, denn auch Rundungsfehler werden verstärkt.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Gleichgewicht, Grenzfall <Tex tex={t`m_2\to0`} /> (einfaches Pendel), Positionen verträglich mit
      den Stangenlängen.
    </li>
    <li>Die Frequenzen beider Normalmoden bei kleinen Winkeln auf zwei Stellen genau.</li>
    <li>
      Energieabweichung unter <Tex tex={t`10^{-6}`} /> über 20 s bei chaotischer Bewegung, Zeitumkehr
      kehrt zum Start zurück.
    </li>
    <li>
      Bei großer Auslenkung wächst ein Unterschied von <Tex tex={t`10^{-8}`} /> um mehrere Größenordnungen
      (<Tex tex={t`\lambda>0{,}3`} />
      ), bei kleiner bleibt er klein.
    </li>
  </ul>

  <h3>Grenzen</h3>
  <ul>
    <li>
      Idealisiert: starre, masselose Stangen, Punktmassen, keine Reibung. Echte Doppelpendel
      verlieren Energie und werden irgendwann regulär.
    </li>
    <li>
      Der Lyapunov-Wert ist eine Schätzung aus nur einem Paar von Bahnen und hängt vom Startpunkt
      ab. Er schwankt zwischen verschiedenen Anfangsbedingungen deutlich.
    </li>
    <li>
      Die Winkel werden nicht auf <Tex tex={t`\pm180^\circ`} /> zurückgesetzt, ein Überschlag erscheint
      als wachsender Winkel.
    </li>
  </ul>
</Frame>
