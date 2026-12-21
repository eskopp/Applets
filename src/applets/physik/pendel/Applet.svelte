<script lang="ts">
  import Tex from '#lib/components/Tex.svelte';
  import { onMount } from 'svelte';
  import './applet.css';
  import { formatNumber } from '../../../lib/format';
  import { periodDeviationPercent, periodRatio, sineErrorPercent, toRadians } from './physics';

  const t = String.raw;
  const amplitudes = [5, 10, 30, 60, 90, 120, 150, 170];
  const rows = amplitudes.map((degrees) => {
    const theta = toRadians(degrees);
    return {
      degrees,
      ratio: periodRatio(theta),
      deviation: periodDeviationPercent(theta),
      sineError: sineErrorPercent(theta),
    };
  });
  import { mountPendulum } from './ui';

  onMount(() => {
    const root = document.querySelector<HTMLElement>('[data-pendulum]');
    if (root) mountPendulum(root);
  });
</script>

<div class="pendulum-app" data-pendulum>
  <div class="applet-shell">
    <div class="stage">
      <section class="panel" data-slot="pendulum" aria-labelledby="pendel-titel">
        <h2 id="pendel-titel">Pendel</h2>
        <canvas
          class="stage-canvas"
          data-canvas="pendulum"
          role="img"
          aria-label="Animation eines Pendels. Die Zahlenwerte stehen unter den Diagrammen."
        ></canvas>
        <ul class="legend" aria-label="Legende">
          <li>
            <i style="background: var(--plot-a)"></i>nichtlineares Pendel
          </li>
          <li>
            <i style="background: var(--plot-b)"></i>Kleinwinkelnäherung (gestrichelt)
          </li>
        </ul>
      </section>

      <section class="panel" data-slot="angle" aria-labelledby="winkel-titel">
        <h2 id="winkel-titel">Winkel über der Zeit</h2>
        <canvas
          class="chart-canvas"
          data-canvas="angle"
          role="img"
          aria-label="Diagramm des Winkels über der Zeit für das nichtlineare Pendel und die Kleinwinkelnäherung"
        ></canvas>
      </section>

      <section class="panel" data-slot="energy" aria-labelledby="energie-titel">
        <h2 id="energie-titel">Energie</h2>
        <div class="energy-bar" aria-hidden="true">
          <span data-bar="kinetic"></span>
          <span data-bar="potential"></span>
        </div>
        <ul class="legend" aria-label="Legende der Energien">
          <li>
            <i style="background: var(--plot-d)"></i>kinetische Energie
          </li>
          <li>
            <i style="background: var(--plot-c)"></i>potenzielle Energie
          </li>
          <li>
            <i
              style="background: repeating-linear-gradient(90deg, var(--text) 0 3px, transparent 3px 7px)"
            ></i>
            Gesamtenergie
          </li>
        </ul>
        <canvas
          class="chart-canvas"
          data-canvas="energy"
          role="img"
          aria-label="Diagramm der kinetischen, potenziellen und gesamten Energie über der Zeit"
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
            <dt>Winkel θ</dt>
            <dd data-readout="theta">–</dd>
          </div>
          <div class="readout">
            <dt>Winkelgeschwindigkeit ω</dt>
            <dd data-readout="omega">–</dd>
          </div>
          <div class="readout">
            <dt>Kinetische Energie</dt>
            <dd data-readout="kinetic">–</dd>
          </div>
          <div class="readout">
            <dt>Potenzielle Energie</dt>
            <dd data-readout="potential">–</dd>
          </div>
          <div class="readout">
            <dt>Gesamtenergie</dt>
            <dd data-readout="total">–</dd>
          </div>
          <div class="readout">
            <dt>Energie seit Start</dt>
            <dd data-readout="drift">–</dd>
          </div>
          <div class="readout">
            <dt>Eigenfrequenz ω₀</dt>
            <dd data-readout="omega0">–</dd>
          </div>
          <div class="readout">
            <dt>Periode T₀ (Kleinwinkel)</dt>
            <dd data-readout="t0">–</dd>
          </div>
          <div class="readout">
            <dt>Periode T (exakt, ungedämpft)</dt>
            <dd data-readout="texact">–</dd>
          </div>
          <div class="readout">
            <dt>Abweichung T gegen T₀</dt>
            <dd data-readout="deviation">–</dd>
          </div>
          <div class="readout">
            <dt>Gemessene Periode</dt>
            <dd data-readout="measured">–</dd>
          </div>
        </dl>
        <p class="hint">
          Dämpfung: <span data-readout="regime">–</span>. Die Dämpfung wird aperiodisch ab γ =
          <span data-critical>–</span> bei den aktuellen Werten.
        </p>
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
      Eine Punktmasse hängt an einer masselosen, starren Stange und schwingt in einer Ebene. Das
      blaue Pendel folgt der vollständigen, nichtlinearen Bewegungsgleichung. Das orangefarbene,
      gestrichelte Pendel folgt der Kleinwinkelnäherung. Beide starten mit demselben Winkel in Ruhe.
      Bei kleinen Winkeln liegen die Kurven übereinander, bei großen läuft die Näherung dem echten
      Pendel davon.
    </p>

    <h3>Die Bewegungsgleichung</h3>
    <p>
      Das Drehmoment der Gewichtskraft um den Aufhängepunkt ist <Tex tex={t`-mgL\sin\theta`} />, das
      Trägheitsmoment der Punktmasse ist <Tex tex={t`mL^2`} />. Mit einem Dämpfungsmoment
      proportional zur Winkelgeschwindigkeit gilt
    </p>
    <Tex display tex={t`mL^{2}\,\ddot\theta = -mgL\sin\theta - \gamma\, mL^{2}\,\dot\theta`} />
    <p>
      und nach Kürzen von <Tex tex={t`mL^2`} />
    </p>
    <Tex display tex={t`\ddot\theta + \gamma\,\dot\theta + \frac{g}{L}\sin\theta = 0 .`} />
    <p>
      Die Masse fällt heraus: Die Bewegung hängt nur von <Tex tex={t`L`} />, <Tex tex={t`g`} />,
      <Tex tex={t`\gamma`} /> und dem Anfangswinkel ab. Die Masse beeinflusst im Applet nur die Größe
      der Energien.
    </p>

    <h3>Kleinwinkelnäherung</h3>
    <p>
      Für kleine Winkel ist <Tex tex={t`\sin\theta\approx\theta`} />, genauer
      <Tex tex={t`\sin\theta = \theta - \theta^3/6 + \dots`} />. Dann wird die Gleichung linear:
    </p>
    <Tex
      display
      tex={t`\ddot\theta + \gamma\,\dot\theta + \omega_0^{2}\,\theta = 0,\qquad \omega_0=\sqrt{g/L} .`}
    />
    <p>Ohne Dämpfung schwingt das Pendel harmonisch mit</p>
    <Tex display tex={t`\theta(t)=\theta_0\cos(\omega_0 t),\qquad T_0=2\pi\sqrt{L/g} .`} />
    <p>
      Mit Dämpfung hängt die Lösung vom Vergleich von <Tex tex={t`\gamma`} /> mit
      <Tex tex={t`2\omega_0`} /> ab, wenn das Pendel bei <Tex tex={t`\theta_0`} /> in Ruhe startet:
    </p>
    <ul>
      <li>
        <Tex tex={t`\gamma<2\omega_0`} />: gedämpfte Schwingung
        <Tex
          display
          tex={t`\theta(t)=\theta_0\,e^{-\gamma t/2}\Bigl(\cos\omega_d t+\frac{\gamma}{2\omega_d}\sin\omega_d t\Bigr),\quad \omega_d=\sqrt{\omega_0^{2}-\gamma^{2}/4}.`}
        />
        Die Amplitude fällt wie <Tex tex={t`e^{-\gamma t/2}`} />.
      </li>
      <li>
        <Tex tex={t`\gamma=2\omega_0`} />: aperiodischer Grenzfall,{' '}
        <Tex tex={t`\theta(t)=\theta_0\,e^{-\gamma t/2}(1+\gamma t/2)`} />.
      </li>
      <li>
        <Tex tex={t`\gamma>2\omega_0`} />: Kriechfall, das Pendel kehrt ohne Überschwingen in die
        Ruhelage zurück.
      </li>
    </ul>
    <div class="note">
      <p class="note-title">Gültigkeit der Näherung</p>
      <p>
        Die Näherung ist brauchbar, solange <Tex tex={t`\theta`} /> klein gegen 1 bleibt. Der Fehler von
        <Tex tex={t`\sin\theta\approx\theta`} /> beträgt bei 10° etwa 0,5 %, bei 30° etwa 4,7 %. Die Periodendauer
        weicht dort noch weniger ab, wie die Tabelle unten zeigt. Über viele Perioden summiert sich auch
        ein kleiner Unterschied der Frequenz zu einem großen Phasenfehler.
      </p>
    </div>

    <h3>Exakte Periodendauer</h3>
    <p>
      Ohne Dämpfung lässt sich die Periodendauer des nichtlinearen Pendels exakt mit dem
      vollständigen elliptischen Integral erster Art <Tex tex={t`K`} /> angeben:
    </p>
    <Tex
      display
      tex={t`T = 4\sqrt{\frac{L}{g}}\;K\!\left(\sin\frac{\theta_0}{2}\right)\approx T_0\Bigl(1+\frac{\theta_0^{2}}{16}+\frac{11\,\theta_0^{4}}{3072}+\dots\Bigr).`}
    />
    <p>
      Die Periode wächst mit der Amplitude (das Pendel ist nicht isochron) und geht für
      <Tex tex={t`\theta_0\to180^\circ`} /> gegen unendlich, weil das Pendel dann immer länger an der
      labilen oberen Lage verweilt. Das Applet berechnet <Tex tex={t`K`} /> mit dem arithmetisch-geometrischen
      Mittel und misst zusätzlich die Periode in der Simulation als Zeit zwischen zwei Nulldurchgängen
      mit wachsendem Winkel.
    </p>
    <div class="table-scroll">
      <table>
        <caption class="visually-hidden">Periodendauer in Abhängigkeit vom Anfangswinkel</caption>
        <thead>
          <tr>
            <th scope="col">
              Anfangswinkel <Tex tex={t`\theta_0`} />
            </th>
            <th scope="col">
              <Tex tex={t`T/T_0`} />
            </th>
            <th scope="col">Abweichung der Periode</th>
            <th scope="col">
              Fehler von <Tex tex={t`\sin\theta\approx\theta`} />
            </th>
          </tr>
        </thead>
        <tbody>
          {#each rows as row}
            <tr>
              <td>{row.degrees}°</td>
              <td>{formatNumber(row.ratio, 4)}</td>
              <td>{formatNumber(row.deviation, 2)} %</td>
              <td>{formatNumber(row.sineError, 2)} %</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <h3>Energie</h3>
    <p>
      Die potenzielle Energie ist am tiefsten Punkt null gesetzt. Mit der Geschwindigkeit
      <Tex tex={t`v=L\dot\theta`} /> gilt
    </p>
    <Tex
      display
      tex={t`E_\mathrm{kin}=\tfrac12\,mL^{2}\dot\theta^{2},\qquad E_\mathrm{pot}=mgL\,(1-\cos\theta),\qquad E=E_\mathrm{kin}+E_\mathrm{pot}.`}
    />
    <p>
      Ohne Dämpfung ist <Tex tex={t`E`} /> konstant, kinetische und potenzielle Energie wandeln sich ineinander
      um. Mit Dämpfung folgt aus der Bewegungsgleichung
    </p>
    <Tex display tex={t`\frac{\mathrm{d}E}{\mathrm{d}t}=-\gamma\,mL^{2}\dot\theta^{2}\le 0 .`} />
    <p>
      Die Anzeige „Energie seit Start“ ist die relative Abweichung der Gesamtenergie vom Startwert.
      Ohne Dämpfung bleibt sie auf der angezeigten Genauigkeit bei null. Ändert man Länge,
      Erdbeschleunigung oder Masse während der Bewegung, ist das Arbeit von außen, und der Startwert
      für die Anzeige wird neu gesetzt.
    </p>

    <h3>Numerik</h3>
    <p>
      Die Gleichung zweiter Ordnung wird als System erster Ordnung für <Tex tex={t`\theta`} /> und
      <Tex tex={t`\omega=\dot\theta`} /> mit dem klassischen Runge-Kutta-Verfahren vierter Ordnung gelöst,
      mit einem festen Schritt von 1 ms. Die Schrittweite hängt nicht von der Bildrate ab. Dieselbe Methode
      integriert die linearisierte Gleichung für die Kleinwinkelkurve. Das Verfahren ist nicht symplektisch,
      die Energie driftet in sehr langen Läufen minimal. Die Tests zeigen eine relative Abweichung unter
      10⁻⁹ nach 600 s bei 150° Anfangswinkel.
    </p>

    <h3>Was überprüft wurde</h3>
    <ul>
      <li>
        Das elliptische Integral gegen Tabellenwerte, die Periode gegen den bekannten Wert
        <Tex tex={t`T/T_0=1{,}1803`} /> bei 90° und gegen die Reihenentwicklung für kleine Winkel.
      </li>
      <li>
        Die Simulation gegen die analytische Lösung der linearen Gleichung bei schwacher, kritischer
        und starker Dämpfung.
      </li>
      <li>
        Energieerhaltung ohne Dämpfung, monotone Abnahme mit Dämpfung, Zeitumkehr, Unabhängigkeit
        von der Masse und von der Bildrate.
      </li>
    </ul>

    <h3>Grenzen des Modells</h3>
    <ul>
      <li>
        Es gilt für eine Punktmasse an einer masselosen, starren Stange. Ein ausgedehnter Körper
        braucht sein Trägheitsmoment statt <Tex tex={t`mL^2`} />.
      </li>
      <li>
        Die Erdbeschleunigung ist konstant, die Bewegung bleibt in einer Ebene, die Drehung der Erde
        (Foucault) und der Luftauftrieb bleiben außer Acht.
      </li>
      <li>
        Die Dämpfung ist viskos, also proportional zur Winkelgeschwindigkeit. Echte Luftreibung
        wächst bei schnellen Bewegungen eher quadratisch, Lagerreibung ist fast konstant.
      </li>
      <li>Bei 180° wäre die Ruhelage labil. Der Regler endet deshalb bei 175°.</li>
    </ul>
  </article>
</div>
