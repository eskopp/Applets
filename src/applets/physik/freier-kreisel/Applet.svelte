<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountFreeTop } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-freetop]');
    if (root) mountFreeTop(root);
  });
</script>

<Frame
  hook="freetop"
  canvases={[
    {
      id: 'body',
      title: 'Der Körper im Raum',
      label:
        'Ein frei rotierender Quader mit den Pfeilen für den Drehimpuls L und die Winkelgeschwindigkeit ω. Die Zahlenwerte stehen unter den Diagrammen.',
      tall: true,
    },
    {
      id: 'omega',
      title: 'Winkelgeschwindigkeit im Körpersystem',
      label: 'Die drei Komponenten der Winkelgeschwindigkeit im körperfesten System über der Zeit',
    },
    {
      id: 'sphere',
      title: 'Polhodien auf der Drehimpulskugel',
      label:
        'Die Bahnen des Drehimpulsvektors im Körpersystem auf der Einheitskugel, mit der aktuellen Bahn hervorgehoben',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Ein starrer Körper, auf den kein Drehmoment wirkt (er schwebt im All oder wird in die Luft
    geworfen), dreht sich nicht einfach um eine feste Achse. Der Quader oben ist so ein Körper. Der
    Pfeil mit der Beschriftung <Tex tex={t`L`} /> ist der Drehimpuls, er bleibt im Raum konstant. Der
    Pfeil
    <Tex tex={t`\omega`} /> ist die Winkelgeschwindigkeit. Sie zeigt im Allgemeinen nicht in dieselbe
    Richtung wie
    <Tex tex={t`\vec L`} /> und wandert im Körper. Das zweite Bild zeigt die Komponenten von{' '}
    <Tex tex={t`\vec\omega`} /> im Körpersystem. Das dritte zeigt den Drehimpulsvektor im Körpersystem
    auf einer Kugel.
  </p>

  <h3>Die Eulerschen Gleichungen</h3>
  <p>
    Im körperfesten System der drei Hauptträgheitsachsen mit den Hauptträgheitsmomenten{' '}
    <Tex tex={t`I_1,I_2,I_3`} /> lauten die Bewegungsgleichungen ohne Drehmoment:
  </p>
  <Tex
    display
    tex={t`I_1\dot\omega_1=(I_2-I_3)\,\omega_2\omega_3,\qquad I_2\dot\omega_2=(I_3-I_1)\,\omega_3\omega_1,\qquad I_3\dot\omega_3=(I_1-I_2)\,\omega_1\omega_2 .`}
  />
  <p>
    Zwei Größen bleiben erhalten: die Rotationsenergie <Tex
      tex={t`E=\tfrac12\sum I_k\omega_k^2`}
    />{' '}
    und der Betrag des Drehimpulses <Tex tex={t`|\vec L|^2=\sum I_k^2\omega_k^2`} />. Die Bahn von{' '}
    <Tex tex={t`\vec\omega`} /> verläuft also auf dem Schnitt von Energie-Ellipsoid und Drehimpulskugel.
    Diese Kurven heißen <em>Polhodien</em>. Sie sind unten für viele Anfangswerte dünn gezeichnet,
    die aktuelle Bahn ist die kräftige Linie.
  </p>

  <h3>Stabilität der drei Hauptachsen</h3>
  <p>
    Mit <Tex tex={t`I_1<I_2<I_3`} /> gibt es drei stationäre Drehungen um je eine Hauptachse:
  </p>
  <ul>
    <li>
      <strong>Um die Achse mit dem kleinsten oder größten Trägheitsmoment</strong> ist die Drehung
      stabil. Eine kleine Störung schwingt nur um die Achse herum, auf der Kugel sind das kleine
      geschlossene Kurven um den Pol. Die Frequenz ist{' '}
      <Tex tex={t`\Omega=\omega\sqrt{(I_a-I_b)(I_a-I_c)/(I_bI_c)}`} />.
    </li>
    <li>
      <strong>Um die mittlere Achse</strong> ist sie <em>labil</em>. Die Störung wächst anfangs
      exponentiell mit
      <Tex tex={t`\lambda=\omega\sqrt{\dfrac{(I_2-I_1)(I_3-I_2)}{I_1I_3}}`} />. Der Körper kippt um,
      danach läuft er auf demselben Kurvenzug zurück und kippt wieder (Dschanibekow-Effekt,
      Tennisschläger-Effekt). Auf der Kugel liegt die mittlere Achse im Kreuzungspunkt der
      Separatrizen.
    </li>
  </ul>
  <p>
    Das lässt sich selbst ausprobieren: Wirf ein Buch mit einem Gummiband hoch, einmal um jede der
    drei Achsen. Es taumelt nur bei der mittleren Achse. Der Körper ist im Applet ein Quader, dessen
    Kantenlängen die Trägheitsmomente bestimmen:
    <Tex tex={t`I_1=\tfrac{m}{12}(b^2+c^2)`} />, entsprechend für die anderen beiden.
  </p>

  <h3>Symmetrischer Kreisel</h3>
  <p>
    Sind zwei Trägheitsmomente gleich (<Tex tex={t`I_1=I_2`} />
    ), bleibt <Tex tex={t`\omega_3`} /> konstant, und
    <Tex tex={t`\omega_1,\omega_2`} /> kreisen mit der Frequenz{' '}
    <Tex tex={t`\Omega=(I_3-I_1)\,\omega_3/I_1`} /> im Körpersystem. Das ist die Präzession des freien
    symmetrischen Kreisels (Nutation). Der Stab (3 : 0,6 : 0,6) ist so ein Fall.
  </p>

  <h3>Siehe auch</h3>
  <p>
    Den Aufbau, in dem ein Rotor so gelagert ist, dass sein Massenmittelpunkt ruht und kein
    Drehmoment wirkt, zeigt der
    <a href="/physik/kardanischer-kreisel/">kardanisch aufgehängte Kreisel</a>, mit Kardanwinkeln
    und Gimbal Lock.
  </p>

  <h3>Numerik</h3>
  <p>
    Die Eulerschen Gleichungen und die Quaternion-Gleichung{' '}
    <Tex tex={t`\dot q=\tfrac12\,q\otimes(0,\vec\omega)`} /> für die Orientierung werden gemeinsam mit
    dem Runge-Kutta-Verfahren vierter Ordnung bei festem Schritt von 2 ms gelöst. Das Quaternion wird
    nach jedem Schritt normiert. Mit Quaternionen gibt es keine Singularität wie bei den Eulerwinkeln.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Energie, Betrag des Drehimpulses und Norm des Quaternions bleiben erhalten (Abweichung unter{' '}
      <Tex tex={t`10^{-9}`} />
      ). Der Drehimpuls im Raumsystem ist konstant.
    </li>
    <li>
      Kleinste und größte Achse: Eine Störung von 0,1 % bleibt unter 5 % der Drehung. Mittlere
      Achse: Die Störung wächst auf die Größe der Drehung.
    </li>
    <li>
      Die gemessene Wachstumsrate der Störung stimmt mit <Tex tex={t`\lambda`} /> überein, die Schwingungsfrequenz
      um die stabile Achse mit <Tex tex={t`\Omega`} />.
    </li>
    <li>
      Symmetrischer Kreisel: <Tex tex={t`\omega_1,\omega_2`} /> drehen sich mit{' '}
      <Tex tex={t`\Omega`} />, <Tex tex={t`\omega_3`} /> ist konstant. Die Trägheitsmomente des Quaders.
    </li>
  </ul>

  <h3>Grenzen</h3>
  <ul>
    <li>
      Ideal starrer Körper ohne Drehmoment. Reale Körper verformen sich und verlieren
      Rotationsenergie, dadurch dreht sich langfristig alles um die Achse mit größter Trägheit (so
      wurde 1958 der Satellit Explorer 1 instabil).
    </li>
    <li>
      Der Quader ist homogen, andere Formen haben andere Trägheitsmomente. Die Bilder zeigen nur die
      Orientierung, nicht den Schwerpunkt.
    </li>
    <li>
      Die exponentielle Verstärkung machte Rundungsfehler sichtbar: Bei Störung 10⁻⁶ ist der
      Zeitpunkt des ersten Umkippens empfindlich gegenüber Rundung.
    </li>
  </ul>
</Frame>
