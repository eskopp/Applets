<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountRutherford } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-rutherford]');
    if (root) mountRutherford(root);
  });
</script>

<Frame
  hook="rutherford"
  canvases={[
    {
      id: 'paths',
      title: 'Bahnen im Coulomb-Feld',
      label:
        'Bahnen positiv geladener Teilchen, die von links an einem Atomkern im Zentrum vorbeifliegen und abgelenkt werden. Eine Bahn ist farbig markiert.',
      tall: true,
    },
    {
      id: 'hist',
      title: 'Winkelverteilung des Strahls',
      label:
        'Anzahl der gestreuten Teilchen pro Raumwinkel über dem Streuwinkel, Simulation gegen die Rutherford-Erwartung',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Ein Strahl positiv geladener Teilchen fliegt von links auf einen ruhenden Atomkern zu. Jedes
    Teilchen wird vom elektrischen Feld des Kerns abgestoßen und auf einer Hyperbel abgelenkt. Wie
    stark, hängt vom <em>Stoßparameter</em>
    <Tex tex={t`b`} /> ab, dem Abstand der ursprünglichen Flugbahn zur Achse durch den Kern. Zentrale
    Stöße (<Tex tex={t`b\to0`} />) werfen das Teilchen fast zurück, weit entfernte Bahnen werden
    kaum abgelenkt. Rutherford, Geiger und Marsden fanden 1909 bis 1911, dass manche α-Teilchen an
    dünner Goldfolie über 90° abgelenkt werden. Das ist mit einem diffus verteilten Atom (Thomson)
    nicht zu erklären und wies auf einen kleinen, schweren, positiven Kern hin.
  </p>

  <h3>Streuwinkel</h3>
  <p>
    Das Coulomb-Potential <Tex tex={t`V(r)=\dfrac{zZe^2}{4\pi\varepsilon_0\,r}`} /> ist abstoßend. Die
    Bahn ist eine Hyperbel, der Streuwinkel <Tex tex={t`\theta`} /> folgt aus Energie- und Drehimpulserhaltung:
  </p>
  <Tex display tex={t`\tan\frac\theta2=\frac{d}{2b},\qquad d=\frac{zZe^2}{4\pi\varepsilon_0E}.`} />
  <p>
    <Tex tex={t`d`} /> ist der kleinste Abstand bei einem zentralen Stoß: Dort ist die ganze kinetische
    Energie
    <Tex tex={t`E`} /> in Coulomb-Energie umgewandelt. Für α-Teilchen mit 5,5 MeV auf Gold ist{' '}
    <Tex tex={t`d\approx41\,\mathrm{fm}`} />
    (mit <Tex tex={t`e^2/(4\pi\varepsilon_0)=1{,}44\,\mathrm{MeV\,fm}`} />
    ). Der tatsächlich kleinste Abstand bei Stoßparameter
    <Tex tex={t`b`} /> ist
  </p>
  <Tex display tex={t`r_{\min}=\frac d2\Bigl(1+\sqrt{1+(2b/d)^2}\Bigr).`} />
  <p>
    Bei <Tex tex={t`b=d/2`} /> wird das Teilchen um genau 90° abgelenkt.
  </p>

  <h3>Wirkungsquerschnitt</h3>
  <p>
    Experimente zählen, wie viele Teilchen pro Raumwinkel unter dem Winkel <Tex
      tex={t`\theta`}
    />{' '}
    ankommen. Das Maß dafür ist der differentielle Wirkungsquerschnitt
  </p>
  <Tex
    display
    tex={t`\frac{\mathrm{d}\sigma}{\mathrm{d}\Omega}=\Bigl(\frac d4\Bigr)^2\frac{1}{\sin^4(\theta/2)} .`}
  />
  <p>
    Er fällt mit <Tex tex={t`1/\sin^4(\theta/2)`} /> sehr steil ab: Bei 180° ist er 4-mal kleiner als
    bei 90°, bei 10° dagegen etwa 4300-mal größer. Das Histogramm unten simuliert einen Strahl mit gleichmäßig
    verteilten Stoßparametern bis zum Strahlradius <Tex tex={t`B`} />. Die Linie zeigt die erwartete
    Zählrate, exakt über jede Winkelklasse integriert. Ein Strahl mit Radius{' '}
    <Tex tex={t`B`} /> hat unterhalb eines Mindestwinkels <Tex tex={t`2\arctan(d/2B)`} /> keine Teilchen,
    weil der Rand des Strahls dort endet.
  </p>

  <h3>Wo die Formel nicht mehr gilt</h3>
  <p>
    Die Rechnung nimmt eine Punktladung an. Berühren sich Geschoss und Kern (Radius etwa
    <Tex tex={t`1{,}2\,\mathrm{fm}\cdot A^{1/3}`} />
    ), wirkt zusätzlich die starke Kernkraft, und die Rutherford-Formel versagt. Das Applet zeigt, bis
    zu welcher Energie sie für die gewählte Kombination gilt. Für α-Teilchen auf Gold ist das bei etwa
    25 MeV der Fall. Bei leichten Kernen wie Beryllium schon bei wenigen MeV, deshalb waren dort die ersten
    Kernreaktionen zu sehen.
  </p>

  <h3>Numerik</h3>
  <p>
    Die Bahnen werden numerisch gelöst (Runge-Kutta vierter Ordnung, Schritt proportional zum
    Abstand), nicht aus der Formel gezeichnet. So sieht man, dass die analytische Lösung stimmt: Der
    Test vergleicht beide.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Der Streuwinkel der numerischen Bahn gegen <Tex tex={t`\tan(\theta/2)=d/2b`} /> bei sechs Stoßparametern
      von 0,1 d bis 5 d.
    </li>
    <li>
      Der kleinste Abstand der Bahn gegen die Formel, Erhaltung von Drehimpuls und Energie,{' '}
      <Tex tex={t`d=41{,}4\,\mathrm{fm}`} /> für 5,5 MeV auf Gold.
    </li>
    <li>
      Der Anteil der Teilchen mit Ablenkung über 90° im simulierten Strahl gegen{' '}
      <Tex tex={t`(d/2B)^2`} />.
    </li>
    <li>
      Das simulierte Winkelspektrum gegen die Erwartung bis auf die statistische Unsicherheit (fünf
      Standardabweichungen).
    </li>
  </ul>

  <h3>Grenzen</h3>
  <ul>
    <li>
      Klassische, nichtrelativistische Rechnung. Die quantenmechanische Rechnung liefert für das
      Coulomb-Potential dieselbe Formel, das ist ein Sonderfall.
    </li>
    <li>
      Ein einzelner Kern, ruhend und punktförmig, kein Rückstoß, keine Abschirmung durch die
      Elektronenhülle und keine Mehrfachstreuung in einer dicken Folie.
    </li>
    <li>
      Der Strahl ist gleichmäßig verteilt und hat einen scharfen Rand, reale Strahlen haben ein
      Profil.
    </li>
  </ul>
</Frame>
