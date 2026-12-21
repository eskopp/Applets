<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import Frame from '#lib/components/Frame.svelte';

  const t = String.raw;
  import { mountVectorSpaces } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-vspaces]');
    if (root) mountVectorSpaces(root);
  });
</script>

<Frame
  hook="vspaces"
  canvases={[
    {
      id: 'space',
      title: 'Vektoren im Raum',
      label:
        'Dreidimensionale Darstellung der eingegebenen Vektoren, ihrer linearen Hülle als Gerade oder Ebene und der Zerlegung des Zielvektors. Die Ergebnisse stehen darunter.',
      tall: true,
    },
  ]}
>
  <h3>Was zu sehen ist</h3>
  <p>
    Gib bis zu vier Vektoren <Tex tex={t`v_1,\dots,v_4\in\mathbb R^3`} /> ein. Das Applet zeigt die Pfeile,
    die von ihnen aufgespannte <em>lineare Hülle</em> (eine Gerade, eine Ebene oder den ganzen Raum)
    und prüft, ob die Vektoren linear unabhängig sind. Der Zielvektor{' '}
    <Tex tex={t`w`} /> wird, falls möglich, in die Vektoren zerlegt, die gestrichelte Treppe zeigt{' '}
    <Tex tex={t`c_1v_1`} />, dann <Tex tex={t`c_2v_2`} /> und so weiter bis zur Spitze von{' '}
    <Tex tex={t`w`} />.
  </p>

  <h3>Begriffe</h3>
  <ul>
    <li>
      <strong>Lineare Hülle</strong> (Span): alle Linearkombinationen
      <Tex tex={t`c_1v_1+\dots+c_nv_n`} />. Ein Vektor ungleich null spannt eine Gerade auf, zwei
      nicht parallele eine Ebene, drei unabhängige den ganzen <Tex tex={t`\mathbb R^3`} />.
    </li>
    <li>
      <strong>Linear unabhängig:</strong> Aus <Tex tex={t`c_1v_1+\dots+c_nv_n=0`} /> folgt{' '}
      <Tex tex={t`c_1=\dots=c_n=0`} />. Anders gesagt: Keiner der Vektoren liegt in der Hülle der
      anderen. Ist die Relation mit einem Koeffizienten ungleich null erfüllbar, sind die Vektoren
      abhängig, und das Applet nennt eine solche Relation.
    </li>
    <li>
      <strong>Basis:</strong> ein unabhängiges Erzeugendensystem. Im <Tex
        tex={t`\mathbb R^3`}
      />{' '}
      sind das genau drei unabhängige Vektoren. Jeder Vektor hat dann eindeutige Koordinaten bezüglich
      dieser Basis.
    </li>
    <li>
      <strong>Dimension:</strong> die Zahl der Vektoren in einer Basis, hier der Rang der Matrix mit den
      Vektoren als Spalten.
    </li>
  </ul>

  <h3>Wie das Applet rechnet</h3>
  <p>
    Die Vektoren werden als Spalten einer Matrix geschrieben und mit dem Gaußschen
    Eliminationsverfahren auf die Zeilenstufenform gebracht. Die Zahl der Pivotspalten ist der Rang.
    Die Vektoren sind genau dann unabhängig, wenn jede Spalte ein Pivot hat. Eine freie Spalte
    liefert die Abhängigkeitsrelation. Für die Koordinaten löst das Applet
    <Tex tex={t`c_1v_1+\dots+c_nv_n=w`} /> mit demselben Verfahren und meldet, wenn das System unlösbar
    ist (<Tex tex={t`w`} /> liegt nicht in der Hülle) oder nicht eindeutig (abhängige Vektoren). Bei drei
    Vektoren zeigt es zusätzlich die Determinante. Sie ist genau dann ungleich null, wenn die Vektoren
    eine Basis bilden.
  </p>
  <Tex display tex={t`\det(v_1,v_2,v_3)=v_1\cdot(v_2\times v_3)`} />
  <p>
    Das ist das Volumen des von den drei Vektoren aufgespannten Spats, mit Vorzeichen. Verschwindet
    es, liegen die drei Vektoren in einer Ebene.
  </p>

  <h3>Was überprüft wurde</h3>
  <ul>
    <li>
      Rang und Unabhängigkeit für die Standardbasis, abhängige Tripel, Nullvektor, vier Vektoren im{' '}
      <Tex tex={t`\mathbb R^3`} />.
    </li>
    <li>
      Der Rang stimmt mit der Determinante überein, die Abhängigkeitsrelation ergibt den Nullvektor.
    </li>
    <li>
      Koordinaten werden zurückgerechnet und ergeben <Tex tex={t`w`} />, Fälle ohne Lösung und ohne
      Eindeutigkeit werden erkannt.
    </li>
    <li>Die Eingabe akzeptiert Leerzeichen, Semikolon und Dezimalkomma und lehnt Unlesbares ab.</li>
  </ul>

  <h3>Grenzen</h3>
  <ul>
    <li>
      Nur Vektoren im <Tex tex={t`\mathbb R^3`} /> mit höchstens vier Vektoren. Abstrakte Vektorräume
      (Polynome, Funktionen) sind nicht dargestellt.
    </li>
    <li>
      Gleitkommazahlen: Der Rang wird mit der Toleranz <Tex tex={t`10^{-9}`} /> bestimmt, fast abhängige
      Vektoren können als abhängig gelten.
    </li>
    <li>
      Das Bild ist eine Projektion, Tiefe lässt sich nur durch Drehen erkennen. Die Ebene wird als
      begrenzter Ausschnitt gezeichnet.
    </li>
  </ul>
</Frame>
