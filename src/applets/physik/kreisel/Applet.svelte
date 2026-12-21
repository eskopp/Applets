<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import './applet.css';
  import { mountTop } from './ui';

  const t = String.raw;

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-top]');
    if (root) mountTop(root);
  });
</script>

<div class="top-app" data-top>
  <div class="applet-shell">
    <div class="stage">
      <section class="panel" data-slot="top" aria-labelledby="kreisel-titel">
        <h2 id="kreisel-titel">Kreisel</h2>
        <canvas
          class="stage-canvas"
          data-canvas="top"
          role="img"
          aria-label="Räumliche Darstellung eines schweren Kreisels mit Figurenachse, Scheibe und der Spur der Achsenspitze. Die Zahlenwerte stehen unter den Diagrammen."
        ></canvas>
        <ul class="legend" aria-label="Legende">
          <li>
            <i style="background: var(--text)"></i>Figurenachse
          </li>
          <li>
            <i style="background: var(--plot-a)"></i>Scheibe
          </li>
          <li>
            <i style="background: var(--plot-c)"></i>Spur der Achsenspitze
          </li>
        </ul>
      </section>

      <section class="panel" data-slot="angle" aria-labelledby="neigung-titel">
        <h2 id="neigung-titel">Neigung über der Zeit</h2>
        <canvas
          class="chart-canvas"
          data-canvas="angle"
          role="img"
          aria-label="Diagramm der Neigung der Figurenachse zur Senkrechten über der Zeit"
        ></canvas>
      </section>

      <section class="panel" data-slot="values" aria-labelledby="werte-titel">
        <h2 id="werte-titel">Messwerte</h2>
        <dl class="readouts">
          <div class="readout">
            <dt>Zeit t</dt>
            <dd data-readout="time">0,00 s</dd>
          </div>
          <div class="readout">
            <dt>Neigung θ</dt>
            <dd data-readout="theta">–</dd>
          </div>
          <div class="readout">
            <dt>Bereich von θ seit Start</dt>
            <dd data-readout="range">–</dd>
          </div>
          <div class="readout">
            <dt>Präzession φ̇ jetzt</dt>
            <dd data-readout="phidot">–</dd>
          </div>
          <div class="readout">
            <dt>Mittlere Präzession</dt>
            <dd data-readout="mean">–</dd>
          </div>
          <div class="readout">
            <dt>Einfache Näherung</dt>
            <dd data-readout="simple">–</dd>
          </div>
          <div class="readout">
            <dt>Gleichmäßige Präzession (exakt)</dt>
            <dd data-readout="exact">–</dd>
          </div>
          <div class="readout">
            <dt>Trägheitsmoment I₁</dt>
            <dd data-readout="i1">–</dd>
          </div>
          <div class="readout">
            <dt>Trägheitsmoment I₃</dt>
            <dd data-readout="i3">–</dd>
          </div>
          <div class="readout">
            <dt>Energie</dt>
            <dd data-readout="energy">–</dd>
          </div>
          <div class="readout">
            <dt>Energie seit Start</dt>
            <dd data-readout="drift">–</dd>
          </div>
        </dl>
      </section>
    </div>

    <aside class="panel controls" data-slot="controls" aria-labelledby="regler-titel">
      <h2 id="regler-titel">Einstellungen</h2>
      <div data-controls></div>
    </aside>
  </div>

  <article class="prose" aria-labelledby="erklaerung">
    <h2 id="erklaerung">Erklärung</h2>

    <h3>Was zu sehen ist</h3>
    <p>
      Eine homogene Scheibe sitzt im Abstand <Tex tex={t`l`} /> vom Unterstützungspunkt auf einer Achse.
      Der Punkt ist reibungsfrei gelagert, die Achse darf sich in alle Richtungen neigen. Die Schwerkraft
      will die Achse nach unten kippen. Ein drehender Kreisel weicht stattdessen zur Seite aus, er präzediert.
      Die Spur der Achsenspitze zeigt diese Bewegung, die Speichen zeigen die Eigendrehung.
    </p>

    <h3>Die Winkel</h3>
    <p>
      <Tex tex={t`\theta`} /> ist der Winkel der Figurenachse zur nach oben zeigenden Senkrechten,
      <Tex tex={t`\varphi`} /> der Winkel der Präzession um die Senkrechte und <Tex tex={t`\psi`} />
      die Drehung um die Figurenachse (Euler-Winkel).
    </p>

    <h3>Trägheitsmomente</h3>
    <p>
      Für die dünne Scheibe vom Radius <Tex tex={t`R`} /> gilt um die Figurenachse
      <Tex tex={t`I_3=\tfrac12 mR^2`} />. Um eine Querachse durch den Unterstützungspunkt gilt nach
      dem Satz von Steiner <Tex tex={t`I_1=\tfrac14 mR^2+ml^2`} />.
    </p>

    <h3>Lagrange-Funktion und Erhaltungsgrößen</h3>
    <Tex
      display
      tex={t`L=\tfrac12 I_1(\dot\theta^2+\dot\varphi^2\sin^2\theta)+\tfrac12 I_3(\dot\psi+\dot\varphi\cos\theta)^2-mgl\cos\theta`}
    />
    <p>
      <Tex tex={t`\varphi`} /> und <Tex tex={t`\psi`} /> kommen in <Tex tex={t`L`} /> nicht vor, daher
      sind ihre Impulse erhalten:
    </p>
    <Tex
      display
      tex={t`p_\psi=I_3\,\omega_3,\qquad p_\varphi=I_1\dot\varphi\sin^2\theta+p_\psi\cos\theta,\qquad \omega_3=\dot\psi+\dot\varphi\cos\theta .`}
    />
    <p>Daraus folgen die Präzession und die Bewegungsgleichung für die Neigung:</p>
    <Tex
      display
      tex={t`\dot\varphi=\frac{p_\varphi-p_\psi\cos\theta}{I_1\sin^2\theta},\qquad I_1\ddot\theta=I_1\dot\varphi^2\sin\theta\cos\theta-p_\psi\dot\varphi\sin\theta+mgl\sin\theta .`}
    />
    <p>
      Die Energie{' '}
      <Tex
        tex={t`E=\tfrac12 I_1(\dot\theta^2+\dot\varphi^2\sin^2\theta)+\tfrac12 I_3\omega_3^2+mgl\cos\theta`}
      />
      ist ebenfalls erhalten.
    </p>

    <h3>Einfache Näherung</h3>
    <p>
      Bei schneller Eigendrehung ist der Drehimpuls fast ganz Eigendrehimpuls{' '}
      <Tex tex={t`L=I_3\omega_3`} />. Das Drehmoment <Tex tex={t`mgl\sin\theta`} /> dreht ihn nur seitlich,
      und mit
      <Tex tex={t`\dot L_\perp=L\,\omega_P\sin\theta`} /> folgt
    </p>
    <Tex display tex={t`\omega_P=\frac{mgl}{I_3\,\omega_3}.`} />
    <p>
      Die Präzession ist unabhängig von der Neigung und halbiert sich bei doppelter Eigendrehung.
    </p>

    <h3>Gleichmäßige Präzession exakt</h3>
    <p>
      Soll <Tex tex={t`\theta`} /> konstant bleiben, muss <Tex tex={t`\ddot\theta=0`} /> gelten:
    </p>
    <Tex display tex={t`I_1\cos\theta\;\dot\varphi^{2}-I_3\omega_3\,\dot\varphi+mgl=0 .`} />
    <p>
      Das hat zwei Lösungen, eine langsame und eine schnelle. Die langsame stimmt für großes
      <Tex tex={t`\omega_3`} /> mit der Näherung überein. Reicht die Eigendrehung nicht, ist die Diskriminante
      negativ, und es gibt keine gleichmäßige Präzession: Der Kreisel fällt.
    </p>

    <h3>Nutation</h3>
    <p>
      Startet man mit einer anderen Präzession als der gleichmäßigen, etwa aus der Ruhe mit
      <Tex tex={t`\dot\varphi_0=0`} />, nickt die Achse zwischen zwei Grenzwinkeln auf und ab. Die
      Spur bildet dann Schleifen oder Zacken. Beim Start aus der Ruhe fällt der Kreisel zuerst ein
      Stück, weil sich der Eigendrehimpuls erst aufbauen muss, und wird dann seitlich mitgenommen.
    </p>

    <h3>Numerik</h3>
    <p>
      Die Gleichung für <Tex tex={t`\theta`} /> wird mit dem klassischen Runge-Kutta-Verfahren vierter
      Ordnung und einem festen Schritt von 1 ms gelöst. <Tex tex={t`\varphi`} /> und
      <Tex tex={t`\psi`} /> folgen aus den erhaltenen Impulsen. Nahe der Senkrechten wird
      <Tex tex={t`\sin\theta`} /> nach unten begrenzt, um die Division zu schützen.
    </p>

    <h3>Was überprüft wurde</h3>
    <ul>
      <li>
        Das Beispielrad: <Tex tex={t`mgl=5{,}886\,\mathrm{J}`} />,{' '}
        <Tex tex={t`\omega_P\approx1{,}56\,\mathrm{rad/s}`} /> bei 5 Umdrehungen pro Sekunde.
      </li>
      <li>Halbierung der Präzession bei doppelter Eigendrehung, exakte gegen einfache Rate.</li>
      <li>
        Gleichmäßige Präzession hält <Tex tex={t`\theta`} /> konstant und läuft mit der berechneten Rate.
      </li>
      <li>
        Energieerhaltung bei Nutation, Unabhängigkeit von der Bildrate, Fall ohne Eigendrehung.
      </li>
      <li>Die Euler-Matrix ist orthogonal, ihre dritte Spalte ist die Figurenachse.</li>
    </ul>

    <h3>Siehe auch</h3>
    <p>
      Den Aufbau, in dem ein Rotor so gelagert ist, dass sein Massenmittelpunkt ruht und kein
      Drehmoment wirkt, zeigt der
      <a href="/physik/kardanischer-kreisel/">kardanisch aufgehängte Kreisel</a>, mit Kardanwinkeln
      und Gimbal Lock.
    </p>

    <h3>Grenzen des Modells</h3>
    <ul>
      <li>
        Keine Reibung und kein Luftwiderstand, der echte Kreisel richtet sich durch Reibung auf.
      </li>
      <li>Starre Scheibe, ohne Masse der Achse, Unterstützungspunkt ohne Spiel.</li>
      <li>Die Nähe der Senkrechten ist numerisch begrenzt (θ ab etwa 5°).</li>
    </ul>
  </article>
</div>
