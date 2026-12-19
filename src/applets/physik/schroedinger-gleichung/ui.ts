import { createLoop, formatNumber, mountKit, prefersReducedMotion } from '../../../lib/kit';
import { Plot } from '../../../lib/plot';
import {
  POTENTIALS,
  averagedTransmission,
  crankNicolson,
  density,
  expectations,
  gaussianPacket,
  harmonicEnergy,
  infiniteWellEnergy,
  lowestStates,
  makeGrid,
  potential,
  probabilityRight,
  type Eigenstate,
  type Grid,
  type PotentialId,
  type Wave,
} from './schroedinger';

const DT = 0.01;
const STATES = 8;

export function mountSchroedinger(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'energy', label: 'Energie' },
    { id: 'mean', label: 'Mittlerer Ort ⟨x⟩' },
    { id: 'width', label: 'Ortsunschärfe σₓ' },
    { id: 'momentum', label: 'Mittlerer Impuls ⟨p⟩' },
    { id: 'right', label: 'Wahrscheinlichkeit rechts von x = 0' },
    { id: 'theory', label: 'Theorie für Transmission' },
  ]);

  let id: PotentialId = 'barrier';
  let mode: 'stationary' | 'packet' = 'packet';
  let depth = 3;
  let width = 1.2;
  let stateIndex = 0;
  let k0 = 2;
  let sigma = 3;
  let startX = -24;
  let speed = 1;
  let showParts = false;

  let grid: Grid = makeGrid(30, 1000);
  let v = potential(id, { depth, width });
  let states: Eigenstate[] = [];
  let wave: Wave = gaussianPacket(grid, startX, sigma, k0);
  let step = crankNicolson(grid, v, DT);
  let time = 0;
  let rightHistory: { t: number; value: number }[] = [];

  const half = () => POTENTIALS.find((p) => p.id === id)?.half ?? 10;

  const rebuild = () => {
    const spec = POTENTIALS.find((p) => p.id === id)!;
    const widthParam = id === 'infinite' ? 2 * spec.half : width;
    v = potential(id, { depth, width: widthParam });
    grid = makeGrid(
      id === 'infinite' ? spec.half : spec.half,
      id === 'infinite' ? 500 : spec.half > 20 ? 1500 : 900,
    );
    states = lowestStates(grid, v, STATES);
    stateIndex = Math.min(stateIndex, STATES - 1);
    resetPacket();
  };

  const resetPacket = () => {
    const limit = half();
    const start = Math.max(-limit * 0.8, Math.min(startX, limit * 0.8));
    wave = gaussianPacket(
      grid,
      id === 'harmonic' ? -3 : id === 'infinite' ? -limit * 0.4 : start,
      id === 'infinite' ? 0.5 : sigma,
      k0,
    );
    step = crankNicolson(grid, v, DT);
    time = 0;
    rightHistory = [{ t: 0, value: probabilityRight(grid, wave, 0) }];
    draw();
  };

  kit.controls.select({
    id: 'potential',
    label: 'Potential',
    options: POTENTIALS.map((p) => ({ value: p.id, label: p.label })),
    value: id,
    onChange: (value) => {
      id = value as PotentialId;
      if (id === 'harmonic' || id === 'double') mode = 'stationary';
      modeSelect.set(mode);
      rebuild();
    },
  });
  const modeSelect = kit.controls.select({
    id: 'mode',
    label: 'Darstellung',
    options: [
      { value: 'packet', label: 'Wellenpaket (Zeitentwicklung)' },
      { value: 'stationary', label: 'Stationäre Zustände' },
    ],
    value: mode,
    onChange: (value) => {
      mode = value as typeof mode;
      if (mode === 'packet') resetPacket();
      else draw();
    },
  });
  kit.controls.slider({
    id: 'state',
    label: 'Zustand n (0 = Grundzustand)',
    unit: '',
    min: 0,
    max: STATES - 1,
    step: 1,
    value: stateIndex,
    onChange: (value) => {
      stateIndex = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'depth',
    label: 'Höhe bzw. Tiefe V₀',
    unit: '',
    min: 0.5,
    max: 12,
    step: 0.5,
    value: depth,
    onChange: (value) => {
      depth = value;
      rebuild();
    },
  });
  kit.controls.slider({
    id: 'wellwidth',
    label: 'Breite a von Topf oder Barriere',
    unit: '',
    min: 0.5,
    max: 8,
    step: 0.1,
    value: width,
    onChange: (value) => {
      width = value;
      rebuild();
    },
  });
  kit.controls.slider({
    id: 'k0',
    label: 'Mittlere Wellenzahl k₀',
    unit: '',
    min: 0.5,
    max: 6,
    step: 0.1,
    value: k0,
    onChange: (value) => {
      k0 = value;
      resetPacket();
    },
  });
  kit.controls.slider({
    id: 'sigma',
    label: 'Breite des Pakets σ',
    unit: '',
    min: 0.8,
    max: 4,
    step: 0.1,
    value: sigma,
    onChange: (value) => {
      sigma = value;
      resetPacket();
    },
  });
  kit.controls.slider({
    id: 'speed',
    label: 'Geschwindigkeit',
    unit: '×',
    min: 0.25,
    max: 4,
    step: 0.25,
    value: speed,
    onChange: (value) => {
      speed = value;
    },
  });
  kit.controls.checkbox('Realteil und Imaginärteil zeigen', showParts, (value) => {
    showParts = value;
    draw();
  });
  kit.controls.buttons([
    { label: 'Pause', primary: true, onClick: () => (loop.running ? pause() : play()) },
    { label: 'Neu starten', onClick: resetPacket },
  ]);
  const toggle = root.querySelector<HTMLButtonElement>('[data-controls] .button-row button');
  kit.controls.hint(
    'Einheiten mit ħ = m = 1. Die Kurven sind auf der Energieachse eingezeichnet: Potential, und die Wellenfunktion auf Höhe ihrer Energie.',
  );

  const loop = createLoop((seconds) => {
    if (mode !== 'packet') return;
    const count = Math.max(1, Math.round((seconds * speed * 2.5) / DT / 10));
    for (let i = 0; i < count * 10; i += 1) {
      step(wave);
      time += DT;
      if (i % 5 === 0) rightHistory.push({ t: time, value: probabilityRight(grid, wave, 0) });
    }
    if (rightHistory.length > 4000) rightHistory.splice(0, rightHistory.length - 4000);
    draw();
  });
  const play = () => {
    loop.start();
    if (toggle) toggle.textContent = 'Pause';
  };
  const pause = () => {
    loop.stop();
    if (toggle) toggle.textContent = 'Weiter';
  };

  const draw = () => {
    const palette = kit.palette();
    const limit = grid.half;
    const xs = Array.from(grid.x);
    const vs = xs.map((x) => v(x));
    const vmin = Math.min(...vs, 0);
    const vmax = Math.max(...vs);
    const current = mode === 'stationary' ? states[stateIndex] : undefined;
    const packetEnergy = mode === 'packet' ? expectations(grid, v, wave).energy : 0;
    const top =
      id === 'infinite'
        ? current
          ? current.energy * 1.15
          : 8
        : Math.max(
            mode === 'stationary' ? (current?.energy ?? 0) + 1.5 : packetEnergy + 1.5,
            Math.min(vmax, id === 'harmonic' ? 8 : 20) * 1.05,
          );
    const bottom = Math.min(vmin - 0.4, -0.2);
    const plot = new Plot(
      kit.surface('wave'),
      { xMin: -limit, xMax: limit, yMin: id === 'infinite' ? -0.5 : bottom, yMax: top },
      palette,
      {
        x: 'Ort x',
        y: 'Energie',
        formatX: (value) => formatNumber(value, 0),
        formatY: (value) => formatNumber(value, 1),
      },
    );
    plot.line(
      xs.map((x, j) => [x, Math.min(vs[j]!, top * 2)] as const),
      palette.axis,
      2.2,
    );
    if (id === 'infinite') {
      plot.line(
        [
          [-limit, -0.5],
          [-limit, top],
        ],
        palette.text,
        3,
      );
      plot.line(
        [
          [limit, -0.5],
          [limit, top],
        ],
        palette.text,
        3,
      );
    }

    const span = (top - bottom) * 0.32;
    const drawWave = (
      rho: Float64Array,
      re: Float64Array | null,
      im: Float64Array | null,
      base: number,
    ) => {
      const maxRho = Math.max(...rho, 1e-12);
      const amp =
        span /
        (id === 'infinite' || mode === 'stationary' ? Math.sqrt(maxRho) * 1.6 : maxRho * 1.2);
      plot.clipped((ctx) => {
        ctx.fillStyle = palette.a;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.moveTo(plot.x(xs[0]!), plot.y(base));
        xs.forEach((x, j) => {
          const value =
            mode === 'stationary'
              ? Math.sqrt(rho[j]!) ** 2 * (span / (maxRho * 1.6))
              : rho[j]! * amp;
          ctx.lineTo(plot.x(x), plot.y(base + value));
        });
        ctx.lineTo(plot.x(xs.at(-1)!), plot.y(base));
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      });
      const scale =
        mode === 'stationary' ? span / (Math.sqrt(maxRho) * 1.3) : span / (Math.sqrt(maxRho) * 1.3);
      plot.line(
        xs.map(
          (x, j) =>
            [
              x,
              base +
                (mode === 'stationary'
                  ? Math.sqrt(rho[j]!) ** 2 * (span / (maxRho * 1.6))
                  : rho[j]! * amp),
            ] as const,
        ),
        palette.a,
        2.2,
      );
      if (showParts && re && im) {
        plot.line(
          xs.map((x, j) => [x, base + re[j]! * scale] as const),
          palette.c,
          1.4,
        );
        plot.line(
          xs.map((x, j) => [x, base + im[j]! * scale] as const),
          palette.d,
          1.4,
        );
      }
    };
    if (current) {
      const rho = current.psi.map((value) => value * value);
      plot.line(
        [
          [-limit, current.energy],
          [limit, current.energy],
        ],
        palette.muted,
        1.2,
        [5, 4],
      );
      drawWave(rho, current.psi, new Float64Array(grid.n), current.energy);
    } else if (mode === 'packet') {
      drawWave(density(wave), wave.re, wave.im, packetEnergy);
      plot.line(
        [
          [-limit, packetEnergy],
          [limit, packetEnergy],
        ],
        palette.muted,
        1.2,
        [5, 4],
      );
    }

    const info = kit.surface('info');
    if (mode === 'stationary') {
      const levels = states.map((s) => s.energy);
      const exact = (n: number): number | null =>
        id === 'harmonic'
          ? harmonicEnergy(n)
          : id === 'infinite'
            ? infiniteWellEnergy(n + 1, 2 * limit)
            : null;
      const maxLevel = Math.max(...levels) * 1.1;
      const levelPlot = new Plot(
        info,
        { xMin: -0.5, xMax: STATES - 0.5, yMin: Math.min(0, ...levels) - 0.2, yMax: maxLevel },
        palette,
        {
          x: 'Zustand n',
          y: 'Energie',
          formatX: (value) => (Number.isInteger(value) ? String(value) : ''),
          formatY: (value) => formatNumber(value, 1),
        },
      );
      levels.forEach((energy, n) => {
        levelPlot.line(
          [
            [n - 0.3, energy],
            [n + 0.3, energy],
          ],
          n === stateIndex ? palette.c : palette.a,
          n === stateIndex ? 4 : 2.6,
        );
        const reference = exact(n);
        if (reference !== null) levelPlot.dot(n, reference, palette.d, 3.5);
      });
      if (id === 'harmonic' || id === 'infinite')
        levelPlot.text('Punkte: exakte Werte', STATES - 1.4, maxLevel * 0.9, palette.d, 'right');
    } else {
      const tMax = Math.max(time, 10);
      const history = rightHistory;
      const timePlot = new Plot(info, { xMin: 0, xMax: tMax, yMin: 0, yMax: 1 }, palette, {
        x: 'Zeit t',
        y: 'Wahrscheinlichkeit rechts von x = 0',
        formatX: (value) => formatNumber(value, 0),
        formatY: (value) => formatNumber(value, 1),
      });
      timePlot.line(
        history.map((point) => [point.t, point.value] as const),
        palette.a,
        2.2,
      );
      if (id === 'barrier') {
        const expected = averagedTransmission(k0, sigma, depth, width);
        timePlot.line(
          [
            [0, expected],
            [tMax, expected],
          ],
          palette.c,
          1.6,
          [6, 4],
        );
        timePlot.text(
          'erwartete Transmission',
          tMax * 0.02,
          Math.min(0.95, expected + 0.06),
          palette.c,
        );
      }
    }

    const result = expectations(
      grid,
      v,
      mode === 'packet'
        ? wave
        : {
            re: Float64Array.from(current?.psi ?? new Float64Array(grid.n)),
            im: new Float64Array(grid.n),
          },
    );
    kit.setReadout(
      'energy',
      mode === 'stationary' && current
        ? `E = ${formatNumber(current.energy, 4)}`
        : `⟨E⟩ = ${formatNumber(result.energy, 4)}`,
    );
    kit.setReadout('mean', formatNumber(result.x, 3));
    kit.setReadout('width', formatNumber(result.sigmaX, 3));
    kit.setReadout('momentum', formatNumber(result.p, 3));
    kit.setReadout(
      'right',
      mode === 'packet' ? `${formatNumber(probabilityRight(grid, wave, 0) * 100, 1)} %` : '–',
    );
    kit.setReadout(
      'theory',
      id === 'barrier' && mode === 'packet'
        ? `T ≈ ${formatNumber(averagedTransmission(k0, sigma, depth, width) * 100, 1)} % (über das Paket gemittelt)`
        : '–',
    );
  };

  rebuild();
  kit.render(draw);
  if (prefersReducedMotion()) pause();
  else play();
}
