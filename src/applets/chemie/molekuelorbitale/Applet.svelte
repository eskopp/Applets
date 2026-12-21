<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountMolecularOrbitals } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-mo]');
    if (root) mountMolecularOrbitals(root);
  });
</script>

<Frame
  hook="mo"
  canvases={[
    {
      id: 'diagram',
      title: 'Molekülorbitaldiagramm',
      label:
        'Energiediagramm: links und rechts die Atomorbitale der beiden Atome, in der Mitte die bindenden und antibindenden Molekülorbitale mit der Besetzung durch Elektronenpfeile. Die Zahlenwerte stehen darunter.',
      tall: true,
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Links und rechts stehen die Valenzorbitale der beiden Atome, in der Mitte die Molekülorbitale.
    Blaue Linien sind bindende, rote antibindende Orbitale. Jeder Pfeil ist ein Elektron, nach oben
    oder unten je nach Spin. Die gestrichelten Linien zeigen, aus welchen Atomorbitalen ein
    Molekülorbital entsteht. Die Höhen sind nur schematisch, nicht maßstäblich.
  </p>

  <h3>LCAO-Näherung</h3>
  <p>Molekülorbitale entstehen aus Linearkombinationen von Atomorbitalen (LCAO):</p>
  <Tex display tex={t`\psi_\pm=\frac{1}{\sqrt2}\,(\phi_A\pm\phi_B).`} />
  <p>
    Das Plus ergibt ein <em>bindendes</em> Orbital: Die Wellenfunktionen verstärken sich zwischen
    den Kernen, die Elektronendichte dort ist hoch, die Energie liegt unter der der Atomorbitale.
    Das Minus ergibt ein
    <em>antibindendes</em> Orbital (Stern) mit einer Knotenebene zwischen den Kernen, die Energie
    liegt darüber.
    <Tex tex={t`\sigma`} />
    -Orbitale sind rotationssymmetrisch zur Kernverbindungsachse, <Tex tex={t`\pi`} />
    -Orbitale haben dort eine Knotenebene und sind zweifach entartet.
  </p>

  <h3>Besetzung und Bindungsordnung</h3>
  <p>
    Die Elektronen füllen die Orbitale von unten nach oben (Aufbauprinzip). Jedes Orbital nimmt zwei
    Elektronen mit entgegengesetztem Spin auf (Pauli-Prinzip). Entartete Orbitale werden zuerst
    einfach mit parallelem Spin besetzt (Hundsche Regel). Die Bindungsordnung ist
  </p>
  <Tex display tex={t`\mathrm{BO}=\frac{n_\text{bindend}-n_\text{antibindend}}{2}.`} />
  <p>
    Sie ist 1 für eine Einfach-, 2 für eine Doppel-, 3 für eine Dreifachbindung. Bei 0 gibt es keine
    stabile Bindung (He₂, Be₂, Ne₂). Je größer die Bindungsordnung, desto kürzer und fester ist die
    Bindung: N₂ (BO 3) ist viel fester gebunden als O₂ (BO 2) oder F₂ (BO 1).
  </p>

  <h3>Magnetismus</h3>
  <p>
    Gibt es ungepaarte Elektronen, wird das Molekül in ein Magnetfeld hineingezogen
    (paramagnetisch). Sind alle Elektronen gepaart, wird es schwach abgestoßen (diamagnetisch). Das
    Lewis-Bild von O₂ mit Doppelbindung und lauter Elektronenpaaren kann den Paramagnetismus nicht
    erklären, die MO-Theorie schon: Die letzten zwei Elektronen besetzen die beiden entarteten{' '}
    <Tex tex={t`\pi^*`} />
    -Orbitale einzeln mit parallelem Spin. Auch B₂ ist paramagnetisch.
  </p>

  <h3>Die Reihenfolge von π2p und σ2p</h3>
  <p>
    Bei Li₂ bis N₂ liegen die <Tex tex={t`\pi_{2p}`} />
    -Orbitale unter <Tex tex={t`\sigma_{2p}`} />, bei O₂ bis Ne₂ darüber. Grund ist die Mischung von
    2s und 2p: Bei kleiner Kernladung liegen 2s und 2p energetisch nah beieinander, die Mischung
    hebt <Tex tex={t`\sigma_{2p}`} /> an. Ab Sauerstoff ist der Abstand zu groß. Das Applet übernimmt
    diese Reihenfolge aus der Spektroskopie und der Rechnung. Bei B₂ und C₂ (mit π-Besetzung) erklärt
    sie, dass B₂ zwei ungepaarte Elektronen hat und C₂ keines.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Bindungsordnung und Zahl ungepaarter Elektronen für H₂, He₂, Li₂, Be₂, B₂, C₂, N₂, O₂, F₂, Ne₂
      und die Ionen H₂⁺, He₂⁺, N₂⁺, O₂⁺, O₂⁻, O₂²⁻.
    </li>
    <li>
      Die Elektronenzahl bleibt bei jeder Besetzung erhalten, die Hundsche Regel gilt in O₂ (
      <Tex tex={t`\pi^*`} /> je einfach besetzt).
    </li>
    <li>Die Reihenfolge von π2p und σ2p kehrt sich zwischen N₂ und O₂ um.</li>
  </ul>

  <h3>Grenzen des Modells</h3>
  <ul>
    <li>Nur homonukleare zweiatomige Moleküle der ersten beiden Perioden, ohne Kernelektronen.</li>
    <li>
      Die Energien sind qualitativ. Bei Ionen wird das Schema des neutralen Moleküls beibehalten.
    </li>
    <li>
      Die Bindungsordnung ist eine einfache Zählung und sagt nichts über Bindungsenergie in Zahlen.
      Be₂ und Ne₂ sind in der Rechnung ungebunden, extrem schwache van-der-Waals-Bindungen kommen
      darin nicht vor.
    </li>
  </ul>
</Frame>
