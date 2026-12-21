<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountMatrices } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-matrices]');
    if (root) mountMatrices(root);
  });
</script>

<Frame
  hook="matrices"
  canvases={[
    {
      id: 'transform',
      title: 'Die Abbildung',
      label:
        'Koordinatengitter, Einheitsquadrat und Einheitskreis vor und nach der Anwendung der gewählten Matrix, mit den Bildern der Basisvektoren.',
      tall: true,
    },
    {
      id: 'compose',
      title: 'Reihenfolge: AB gegen BA',
      label:
        'Ein F-förmiges Muster nach zwei Hintereinanderausführungen in verschiedener Reihenfolge',
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Eine 2×2-Matrix <Tex tex={t`A=\begin{pmatrix}a&b\\c&d\end{pmatrix}`} /> bildet jeden Punkt{' '}
    <Tex tex={t`\vec x`} /> der Ebene auf <Tex tex={t`A\vec x`} /> ab. Das graue Gitter ist das Original,
    die blauen und roten Linien sind seine Bilder. Weil die Abbildung linear ist, bleiben Geraden Geraden,
    der Ursprung bleibt fest, und parallele Linien bleiben parallel, nur die Abstände und Winkel ändern
    sich.
  </p>

  <h3>Die Spalten sind die Bilder der Basis</h3>
  <p>
    Mit <Tex tex={t`\vec e_1=(1,0)^\top`} /> und <Tex tex={t`\vec e_2=(0,1)^\top`} /> ist
    <Tex tex={t`A\vec e_1`} /> die erste und <Tex tex={t`A\vec e_2`} /> die zweite Spalte. Der blaue und
    der rote Pfeil zeigen sie. Damit ist die Abbildung festgelegt:{' '}
    <Tex tex={t`A\vec x=x_1\,A\vec e_1+x_2\,A\vec e_2`} />.
  </p>

  <h3>Determinante, Spur, Rang</h3>
  <ul>
    <li>
      <Tex tex={t`\det A=ad-bc`} /> ist der Flächenfaktor: Das Einheitsquadrat (grün) wird zu einem Parallelogramm
      mit Fläche <Tex tex={t`|\det A|`} />. Ein negatives Vorzeichen bedeutet, dass der Umlaufsinn
      umgekehrt wird (Spiegelung).
    </li>
    <li>
      Ist <Tex tex={t`\det A=0`} />, wird die Ebene auf eine Gerade oder einen Punkt gedrückt. Die
      Matrix hat dann Rang kleiner als 2 und ist nicht invertierbar: Es gibt keine Abbildung zurück.
    </li>
    <li>
      <Tex tex={t`A^{-1}=\dfrac{1}{ad-bc}\begin{pmatrix}d&-b\\-c&a\end{pmatrix}`} />, falls{' '}
      <Tex tex={t`\det A\neq0`} />.
    </li>
    <li>
      Die Spur <Tex tex={t`a+d`} /> ist die Summe, die Determinante das Produkt der Eigenwerte.
    </li>
  </ul>

  <h3>Eigenwerte und Eigenvektoren</h3>
  <p>
    Ein Eigenvektor <Tex tex={t`\vec v`} /> wird nur gestreckt:{' '}
    <Tex tex={t`A\vec v=\lambda\vec v`} />. Die gestrichelten Linien sind die Eigenrichtungen. Die
    Eigenwerte sind die Nullstellen von
  </p>
  <Tex display tex={t`\lambda^2-(\operatorname{tr}A)\,\lambda+\det A=0 .`} />
  <p>
    Je nach Diskriminante gibt es zwei reelle, einen doppelten oder zwei komplexe Eigenwerte. Eine
    Drehung hat keine reelle Eigenrichtung (komplexe Eigenwerte{' '}
    <Tex tex={t`\cos\varphi\pm\mathrm{i}\sin\varphi`} />
    ). Die Scherung hat den doppelten Eigenwert 1 mit nur einem Eigenvektor. Eine symmetrische Matrix
    hat stets reelle Eigenwerte und zueinander senkrechte Eigenvektoren. Das Bild des Einheitskreises
    ist dann eine Ellipse, deren Hauptachsen die Eigenrichtungen sind.
  </p>

  <h3>Hintereinanderausführung</h3>
  <p>
    Erst <Tex tex={t`B`} />, dann <Tex tex={t`A`} /> ergibt die Matrix <Tex tex={t`AB`} />.
    Matrixmultiplikation ist nicht kommutativ: Dreht man erst und schert dann, ist das Ergebnis ein
    anderes als umgekehrt. Das F-Muster macht die Reihenfolge sichtbar. Dagegen gilt{' '}
    <Tex tex={t`\det(AB)=\det A\cdot\det B`} />, die Flächenfaktoren multiplizieren sich.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Determinante, Spur, Produkt, Inverse (<Tex tex={t`AA^{-1}=E`} />
      ), Rang und Flächenfaktor über die Schnürsenkelformel.
    </li>
    <li>
      Eigenpaare erfüllen <Tex tex={t`A\vec v=\lambda\vec v`} />, orthogonale Eigenvektoren bei
      symmetrischen Matrizen, komplexe Eigenwerte der Drehung, Doppelwert der Scherung.
    </li>
    <li>
      Nichtkommutativität, <Tex tex={t`\det(AB)=\det A\det B`} />.
    </li>
  </ul>

  <h3>Grenzen</h3>
  <ul>
    <li>
      Nur 2×2-Matrizen und die Ebene. Dreidimensionale Abbildungen und Singulärwertzerlegung fehlen.
    </li>
    <li>
      Der Übergang von der Einheitsmatrix zu <Tex tex={t`A`} /> ist eine lineare Mischung der Einträge
      und kein Pfad aus Drehungen. Zwischenbilder sind darum bei Drehungen keine Drehungen.
    </li>
    <li>Gleitkommazahlen: Sehr kleine Determinanten werden als null gewertet.</li>
  </ul>
</Frame>
