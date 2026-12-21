<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountComplexFunctions } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-cfunctions]');
    if (root) mountComplexFunctions(root);
  });
</script>

<Frame
  hook="cfunctions"
  canvases={[
    {
      id: 'domain',
      title: 'Gebietsfärbung von f(z)',
      label:
        'Farbige Darstellung der komplexen Funktion über der komplexen Ebene: der Farbton zeigt das Argument, die Helligkeitsstufen den Betrag.',
      tall: true,
    },
    {
      id: 'mapping',
      title: 'Abbildung des Gitters',
      label:
        'Links die z-Ebene mit Gitter und Einheitskreis, rechts deren Bild unter der Funktion in der w-Ebene',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Eine komplexe Funktion <Tex tex={t`f`} /> ordnet jedem Punkt <Tex
      tex={t`z=x+\mathrm{i}y`}
    />{' '}
    der Ebene einen Punkt
    <Tex tex={t`w=f(z)`} /> zu. Ihr Graph hätte vier reelle Dimensionen, man kann ihn nicht zeichnen.
    Das Applet zeigt zwei Ersatzbilder:
  </p>
  <ul>
    <li>
      <strong>Gebietsfärbung</strong> (oben): Jeder Punkt der <Tex tex={t`z`} />
      -Ebene wird so gefärbt, wie sein Bild
      <Tex tex={t`w`} /> in Farbton und Helligkeit codiert ist. Der Farbton gibt das Argument von{' '}
      <Tex tex={t`w`} />
      an (rot bei positiv reellen <Tex tex={t`w`} />, cyan bei negativ reellen), die Helligkeit
      steigt in Stufen mit dem Betrag. Nullstellen erkennt man daran, dass sich alle Farben um den
      Punkt herum einmal drehen und die Helligkeit dort gegen null geht, Polstellen an derselben
      Drehung in umgekehrter Richtung mit wachsender Helligkeit.
    </li>
    <li>
      <strong>Abbildung des Gitters</strong> (unten): Links die Gitterlinien{' '}
      <Tex tex={t`x=\text{const}`} /> (blau) und
      <Tex tex={t`y=\text{const}`} /> (rot) sowie der Einheitskreis (grün), rechts ihre Bilder.
    </li>
  </ul>

  <h3>Winkeltreue und Holomorphie</h3>
  <p>
    Bei <Tex tex={t`z^2`} />, <Tex tex={t`\mathrm{e}^z`} /> oder <Tex tex={t`\sin z`} /> schneiden sich
    die Bildkurven weiterhin im rechten Winkel, wo es die Urbilder taten. Das ist kein Zufall: Komplex
    differenzierbare (holomorphe) Funktionen sind <em>winkeltreu</em>, solange{' '}
    <Tex tex={t`f'(z)\neq0`} /> gilt. Lokal wirkt <Tex tex={t`f`} /> wie eine Drehstreckung um{' '}
    <Tex tex={t`\arg f'(z)`} /> mit dem Faktor <Tex tex={t`|f'(z)|`} />. Bei <Tex
      tex={t`z^2`}
    />{' '}
    sieht man die Ausnahme bei <Tex tex={t`z=0`} /> (dort ist <Tex tex={t`f'=0`} />
    ): Der Winkel wird verdoppelt. Wähle zum Vergleich
    <Tex tex={t`\bar z`} />: Die Abbildung ist eine Spiegelung, sie dreht den Umlaufsinn um und ist
    nicht holomorph. Die Bedingung für Holomorphie sind die Cauchy-Riemann-Gleichungen für{' '}
    <Tex tex={t`f=u+\mathrm{i}v`} />:
  </p>
  <Tex
    display
    tex={t`\frac{\partial u}{\partial x}=\frac{\partial v}{\partial y},\qquad \frac{\partial u}{\partial y}=-\frac{\partial v}{\partial x}.`}
  />

  <h3>Die Beispielfunktionen</h3>
  <ul>
    <li>
      <Tex tex={t`z^2`} /> und <Tex tex={t`z^3`} />: Winkel verdoppeln bzw. verdreifachen, Beträge
      quadrieren bzw. kubieren. Die Gebietsfärbung durchläuft das Farbspektrum zweimal bzw. dreimal.
    </li>
    <li>
      <Tex tex={t`1/z`} />: Inversion am Einheitskreis mit anschließender Spiegelung an der reellen
      Achse. Der Einheitskreis geht in sich selbst über, Geraden durch den Ursprung ebenfalls (mit
      umgekehrtem Winkel), Geraden außerhalb des Ursprungs werden zu Kreisen durch den Ursprung. Der
      Ursprung ist eine Polstelle.
    </li>
    <li>
      <Tex tex={t`\mathrm{e}^z=\mathrm{e}^x(\cos y+\mathrm{i}\sin y)`} />: senkrechte Linien werden
      zu Kreisen, waagerechte zu Strahlen, und die Funktion ist <Tex tex={t`2\pi\mathrm{i}`} />
      -periodisch.
    </li>
    <li>
      <Tex tex={t`z+1/z`} /> (Joukowski): Der Einheitskreis wird auf die Strecke{' '}
      <Tex tex={t`[-2,2]`} /> der reellen Achse gepresst. Kreise um den Ursprung mit anderem Radius werden
      zu Ellipsen, durch Verschieben der Kreise erhält man die Profilformen der Tragflügeltheorie.
    </li>
    <li>
      <Tex tex={t`\sqrt z`} /> und <Tex tex={t`\ln z`} /> sind nur auf der entlang der negativen reellen
      Achse aufgeschnittenen Ebene stetig (Hauptzweig). Man erkennt den Sprung als Farbkante auf der negativen
      reellen Achse.
    </li>
  </ul>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Rechenregeln: <Tex tex={t`\mathrm{i}^2=-1`} />, <Tex tex={t`\mathrm{e}^{\mathrm{i}\pi}=-1`} />
      , Hauptwerte von Wurzel und Logarithmus, <Tex tex={t`\sin\mathrm{i}=\mathrm{i}\sinh1`} />,
      ganzzahlige und gebrochene Potenzen.
    </li>
    <li>
      Der Joukowski-Kreis geht auf die reelle Achse über (<Tex tex={t`w=2\cos\varphi`} />
      ), <Tex tex={t`z^3`} /> verdreifacht den Winkel.
    </li>
    <li>
      Die Cauchy-Riemann-Gleichungen gelten numerisch für <Tex tex={t`z^2`} />,{' '}
      <Tex tex={t`\mathrm{e}^z`} />, <Tex tex={t`\sin z`} /> und eine gebrochen-rationale Funktion, nicht
      für <Tex tex={t`\bar z`} />.
    </li>
    <li>Der Parser lehnt unbekannte Namen und Funktionen ab, es wird kein Code ausgeführt.</li>
  </ul>

  <h3>Grenzen</h3>
  <ul>
    <li>
      Die Gebietsfärbung ist ein Bild mit begrenzter Auflösung. Sehr feine Strukturen, etwa bei{' '}
      <Tex tex={t`\mathrm{e}^{1/z}`} /> nahe 0, werden nicht aufgelöst.
    </li>
    <li>
      Mehrdeutige Funktionen (Wurzel, Logarithmus, gebrochene Potenzen) werden im Hauptzweig
      gezeichnet.
    </li>
    <li>
      Das Bild des Gitters ist in Polnähe abgeschnitten, sehr große Werte werden nicht dargestellt.
    </li>
  </ul>
</Frame>
