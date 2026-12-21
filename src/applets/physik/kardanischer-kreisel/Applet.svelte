<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountGimbal } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-gimbal]');
    if (root) mountGimbal(root);
  });
</script>

<Frame
  hook="gimbal"
  canvases={[
    {
      id: 'rig',
      title: 'Der Kreisel in seinen Kardanrahmen',
      label:
        'Dreidimensionale Darstellung eines Rotors in zwei Kardanrahmen auf einem Ständer, mit Pfeilen für den Drehimpuls, die Schwerkraft und die Lagerkräfte. Die Zahlenwerte stehen unter den Diagrammen.',
      tall: true,
    },
    {
      id: 'sweep',
      title: 'Kardanwinkel beim Kippen des Ständers',
      label:
        'Die beiden Kardanwinkel in Abhängigkeit von der Neigung des Ständers, mit dem Bereich nahe dem Gimbal Lock hervorgehoben',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Der Rotor (blau) sitzt auf seiner Achse in einem inneren Rahmen. Der innere Rahmen hängt in
    einem äußeren Rahmen, und der äußere Rahmen ist am Ständer gelagert. Die drei Achsen,
    Rotorachse, innere und äußere Rahmenachse, stehen aufeinander senkrecht (bei der Grundstellung)
    und <em>schneiden sich im Massenmittelpunkt</em>. Das ist der Kreisel, den der Dozent in der
    Vorlesung vom 15.12.2026 vorführte. Du kannst den Ständer kippen, drehen und rollen. Im idealen
    Versuch folgen die Rahmen, und die Drehimpulsachse (Pfeil <Tex tex={t`L`} />) bleibt im Raum
    unverändert, egal wie du den Ständer hältst.
  </p>

  <h3>Warum der ideale Kreisel drehmomentfrei ist</h3>
  <p>
    Die Gewichtskraft greift im Massenmittelpunkt an, die Lagerkräfte tragen den Rotor an den beiden
    Achsenenden. Die Kräfte
    <em>wirken</em> also, aber:
  </p>
  <ul>
    <li>
      Die <strong>resultierende Kraft</strong> ist null: Die Lager tragen genau das Gewicht, der
      Massenmittelpunkt ruht (<Tex tex={t`\vec F=m\vec a=0`} />
      ). In diesem Sinn ist der Kreisel kräftefrei, obwohl einzelne Kräfte da sind.
    </li>
    <li>
      Das <strong>Drehmoment um den Massenmittelpunkt</strong> ist null: Die Gewichtskraft hat dort
      keinen Hebelarm, und die beiden gleich großen Lagerkräfte liegen auf entgegengesetzten Seiten
      des Massenmittelpunkts auf der Achse, ihre Drehmomente
      <Tex tex={t`\vec r_A\times\vec F_A+\vec r_B\times\vec F_B`} /> heben sich auf, weil{' '}
      <Tex tex={t`\vec r_B=-\vec r_A`} /> und
      <Tex tex={t`\vec F_A=\vec F_B`} /> gilt.
    </li>
  </ul>
  <p>
    Aus <Tex tex={t`\mathrm d\vec L/\mathrm dt=\vec M=0`} /> folgt, dass der Drehimpuls im Inertialsystem
    konstant ist. Bei schnellem Rotor zeigt <Tex tex={t`\vec L`} /> praktisch in Richtung der Figurenachse.
    Die Achse ändert sich nicht, wenn der Ständer sich bewegt, weil die reibungsfreien Lager kein Drehmoment
    übertragen. Die Rahmen sind im Modell masselos, ihre Trägheit würde bei echtem Kippen kleine Störungen
    erzeugen.
  </p>

  <h3>Raumsystem und Körpersystem</h3>
  <p>
    Das <em>Raumsystem</em> (Inertialsystem, Schwerkraft nach unten) ist das, in dem{' '}
    <Tex tex={t`\vec L`} /> konstant ist. Das
    <em>Ständersystem</em> ist am Ständer befestigt und dreht sich mit ihm, in ihm wandert die
    Rotorachse. Das
    <em>Körpersystem</em> des Rotors dreht sich mit dem Rotor. Das untere Diagramm zeigt, welche Kardanwinkel
    nötig sind, damit die Rotorachse im Raum fest bleibt, während der Ständer um die waagerechte Achse
    kippt.
  </p>

  <h3>Kardanwinkel und Gimbal Lock</h3>
  <p>
    Der äußere Rahmen dreht um die Ständerachse (Winkel <Tex tex={t`\alpha`} />
    ), der innere um die dazu senkrechte Achse
    <Tex tex={t`\vec x_i`} /> (Winkel <Tex tex={t`\beta`} />
    ). Die Rotorachse im Ständersystem ist
  </p>
  <Tex
    display
    tex={t`\vec s_\text{Ständer}=\begin{pmatrix}-\sin\alpha\cos\beta\\\cos\alpha\cos\beta\\\sin\beta\end{pmatrix},\qquad \beta=\arcsin s_z,\quad \alpha=\operatorname{atan2}(-s_x,\,s_y).`}
  />
  <p>
    Wird <Tex tex={t`\beta=\pm90^\circ`} />, liegt die Rotorachse auf der äußeren Rahmenachse, und{' '}
    <Tex tex={t`\alpha`} /> ist nicht mehr bestimmt: <strong>Gimbal Lock</strong>. Zwei
    Unterscheidungen sind wichtig:
  </p>
  <ul>
    <li>
      <strong>Mathematisch</strong> (Eulerwinkel-Singularität) ist es ein Problem der Beschreibung:
      Mit zwei Winkeln lässt sich die Richtung der Achse an den Polen nicht eindeutig angeben. Das
      Diagramm zeigt es als Sprung von <Tex tex={t`\alpha`} /> um 180°.
    </li>
    <li>
      <strong>Mechanisch</strong> ist es eine Einschränkung des Aufbaus: Liegt die Rotorachse auf der
      äußeren Rahmenachse, kann der Ständer um eine dritte Achse gekippt werden, ohne dass die Rahmen
      folgen können. Verlangt man das trotzdem, müsste der äußere Rahmen beliebig schnell drehen. Das
      Applet zeigt die nötige Drehrate des äußeren Rahmens (sie geht gegen unendlich). Ein echter Kreisel,
      dessen Rahmen Trägheit haben, kann das nicht. Dann übt der Rahmen ein Drehmoment auf den Rotor aus,
      und die Achse wird mitgenommen (Kreisel unter Zwang).
    </li>
  </ul>
  <p>
    Ein Kreisel mit drei Rahmen (vier Achsen) vermeidet den Lock mechanisch, die Mathematik bleibt
    dabei für zwei Winkel pro Richtung gleich. Quaternionen, wie sie im Applet zum freien Kreisel
    vorkommen, haben die Singularität nicht.
  </p>

  <h3>Mit äußerem Drehmoment</h3>
  <p>
    Zieht man mit einer Kraft am Rahmen, entsteht ein Drehmoment <Tex tex={t`\vec M`} /> um den Massenmittelpunkt,
    und
    <Tex tex={t`\mathrm d\vec L/\mathrm dt=\vec M`} /> gilt. Für ein konstantes{' '}
    <Tex tex={t`\vec M`} /> ist das
    <Tex tex={t`\vec L(t)=\vec L_0+\vec M\,t`} />: Der Drehimpuls ändert sich in{' '}
    <em>Richtung des Drehmoments</em>, und weil der Rotor schnell dreht (große <Tex tex={t`L`} />
    ), ändert sich die Richtung langsam, mit der Rate <Tex tex={t`|M|/L`} />. Die Achse weicht dem
    Drehmoment also nicht aus, sondern <Tex tex={t`\vec L`} /> wandert zu <Tex
      tex={t`\vec M`}
    />{' '}
    hin. Gezeichnet ist das als Zeitraffer. Das ist die Näherung schneller Drehung: Die Nutation (kleines
    Nicken) ist weggelassen.
  </p>

  <h3>Mit Zusatzgewicht: der Kreisel wird schwer</h3>
  <p>
    In der Vorlesung wurde ein Zusatzgewicht an die Achse geschraubt, sodass der Massenmittelpunkt
    aus dem Schnittpunkt der Achsen wanderte. Jetzt greift die Gewichtskraft im Abstand{' '}
    <Tex tex={t`d`} /> an, und es gibt das Drehmoment
    <Tex tex={t`\vec M=d\,\vec s\times(-m g\,\hat e_z)`} />, das senkrecht auf der Achse steht. Der
    Kreisel präzediert mit
  </p>
  <Tex display tex={t`\Omega_P=\frac{m\,g\,d}{I_3\,\omega_3}`} />
  <p>
    um die Senkrechte, unabhängig von der Neigung, in der Näherung schneller Drehung. Das ist der{' '}
    <em>schwere</em> Kreisel, den das Applet „Schwerer Kreisel“ ausführlich zeigt. Hier ist es nur
    der Zusatzversuch, <em>getrennt</em> vom idealen Fall: Im idealen Fall gibt es weder Präzession noch
    Drehmoment. Je schneller der Rotor, desto langsamer präzediert er. Wie in der Vorlesung bemerkt wurde,
    ändert sich zu Beginn kaum etwas, bis das Gewicht weit genug außen sitzt (bei kleinem Moment reicht
    schon die Reibung, um die Präzession zu verdecken).
  </p>

  <h3>Siehe auch</h3>
  <p>
    Der <a href="/physik/kreisel/">schwere Kreisel</a> behandelt Präzession und Nutation mit den
    Lagrange-Gleichungen. Der
    <a href="/physik/freier-kreisel/">freie Kreisel</a> zeigt die Eulerschen Gleichungen für drei verschiedene
    Trägheitsmomente und die labile mittlere Achse. Der kardanische Kreisel ist der Aufbau, an dem man
    den drehmomentfreien Fall im Labor verwirklicht.
  </p>

  <h3>Numerik</h3>
  <p>
    Der Drehimpuls wird mit dem klassischen Runge-Kutta-Verfahren vierter Ordnung nach{' '}
    <Tex tex={t`\mathrm d\vec L/\mathrm dt=\vec M(\vec L)`} />
    integriert. Die Kardanwinkel folgen geometrisch aus der Achsenrichtung im Ständersystem. Die Rotordrehung
    ist in der Darstellung stark verlangsamt, der Zeitraffer beschleunigt die langsame Bewegung der Achse.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Drehmatrizen sind orthogonal. Die Kardanwinkel reproduzieren die Achse (Hin- und
      Rückrechnung), die Rotorachse steht senkrecht auf der inneren Rahmenachse.
    </li>
    <li>
      Ohne Drehmoment bleibt <Tex tex={t`\vec L`} /> über 20 000 Schritte auf zwölf Stellen konstant.
      Bei konstantem Drehmoment gilt <Tex tex={t`\vec L(t)=\vec L_0+\vec M t`} />.
    </li>
    <li>
      Zusatzgewicht: <Tex tex={t`|\vec L|`} /> und Neigung bleiben konstant, der Azimut läuft mit{' '}
      <Tex tex={t`\Omega_P=mgd/(I_3\omega_3)`} /> auf 0,1 % genau.
    </li>
    <li>
      Gleichmäßig getragenes Gewicht: resultierende Kraft null und Drehmoment um den
      Massenmittelpunkt null für jede Achsenrichtung. Ungleiche Lagerlast erzeugt ein Drehmoment.
    </li>
    <li>
      Gimbal Lock: <Tex tex={t`\alpha`} /> springt beim Durchgang um 180°, die nötige Drehrate des äußeren
      Rahmens wächst nahe dem Lock um mehr als das Zwanzigfache.
    </li>
  </ul>

  <h3>Grenzen</h3>
  <ul>
    <li>
      Reibungsfreie Lager, masselose Rahmen und Starrkörper-Rotor. Echte Rahmen haben Trägheit und
      Reibung, deshalb driftet ein echter Kreisel langsam.
    </li>
    <li>
      Die Achse wird bei schnellem Rotor mit der Richtung von <Tex tex={t`\vec L`} /> gleichgesetzt, ohne
      Nutation. Bei langsamem Rotor oder starkem Drehmoment stimmt das nicht mehr.
    </li>
    <li>
      Im Zusatzgewicht-Versuch wird nur das Drehmoment des Gewichts berücksichtigt, nicht das
      veränderte Trägheitsmoment. Das ist eine Näherung für kleine Zusatzmassen.
    </li>
    <li>
      Der Ständer wird von Hand vorgegeben (kinematisch). Die Kräfte, die dabei auf die Rahmen
      wirken, werden nicht berechnet.
    </li>
  </ul>
</Frame>
