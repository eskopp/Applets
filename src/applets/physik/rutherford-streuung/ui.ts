import { formatNumber, mountKit } from '../../../lib/kit';
import { Plot } from '../../../lib/plot';
import {
  TARGETS,
  closestApproach,
  closestApproachHeadOn,
  histogram,
  nuclearRadius,
  rutherfordLimitEnergy,
  sampleAngles,
  scatteringAngle,
  trajectory,
  type Target,
} from './rutherford';

const PROJECTILES = [
  { id: 'alpha', label: 'α-Teilchen (He-4)', z: 2, a: 4 },
  { id: 'proton', label: 'Proton', z: 1, a: 1 },
];

function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export function mountRutherford(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'd', label: 'Kleinster Abstand bei zentralem Stoß d' },
    { id: 'contact', label: 'Summe der Kernradien' },
    { id: 'validity', label: 'Gültigkeit der Formel' },
    { id: 'probe', label: 'Streuwinkel der markierten Bahn' },
    { id: 'rmin', label: 'Kleinster Abstand der markierten Bahn' },
    { id: 'back', label: 'Anteil über 90° im Strahl' },
  ]);

  let target: Target = TARGETS[0]!;
  let projectile = PROJECTILES[0]!;
  let energy = 5.5;
  let lines = 11;
  let beamRadius = 4;
  let probe = 1.2;
  let count = 50000;
  let angles: number[] = [];

  const unitD = () => closestApproachHeadOn(projectile.z, target.z, energy);

  kit.controls.select({
    id: 'target',
    label: 'Folie (Kern)',
    options: TARGETS.map((t) => ({ value: t.id, label: t.label })),
    value: target.id,
    onChange: (value) => {
      target = TARGETS.find((t) => t.id === value) ?? target;
      draw();
    },
  });
  kit.controls.select({
    id: 'projectile',
    label: 'Geschossteilchen',
    options: PROJECTILES.map((p) => ({ value: p.id, label: p.label })),
    value: projectile.id,
    onChange: (value) => {
      projectile = PROJECTILES.find((p) => p.id === value) ?? projectile;
      draw();
    },
  });
  kit.controls.slider({
    id: 'energy',
    label: 'Kinetische Energie',
    unit: 'MeV',
    min: 1,
    max: 30,
    step: 0.5,
    value: energy,
    onChange: (value) => {
      energy = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'probe',
    label: 'Stoßparameter der markierten Bahn b/d',
    unit: '',
    min: 0.1,
    max: 6,
    step: 0.05,
    value: probe,
    onChange: (value) => {
      probe = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'lines',
    label: 'Zahl der gezeichneten Bahnen',
    unit: '',
    min: 3,
    max: 25,
    step: 2,
    value: lines,
    onChange: (value) => {
      lines = value;
      draw();
    },
  });
  kit.controls.slider({
    id: 'beam',
    label: 'Strahlradius B/d',
    unit: '',
    min: 1,
    max: 8,
    step: 0.5,
    value: beamRadius,
    onChange: (value) => {
      beamRadius = value;
      resample();
      draw();
    },
  });
  kit.controls.select({
    id: 'count',
    label: 'Zahl der Teilchen im Strahl',
    options: [
      { value: '2000', label: '2 000' },
      { value: '50000', label: '50 000' },
      { value: '500000', label: '500 000' },
    ],
    value: String(count),
    onChange: (value) => {
      count = Number(value);
      resample();
      draw();
    },
  });
  kit.controls.hint(
    'Alle Längen im Bild sind in Einheiten von d angegeben, dem kleinsten Abstand bei zentralem Stoß. Dadurch sieht das Bahnbild für jede Energie und jeden Kern gleich aus, nur die Zahlen unten ändern sich.',
  );

  const resample = () => {
    angles = sampleAngles(1, beamRadius, count, seeded(2026));
  };

  const draw = () => {
    const palette = kit.palette();
    const d = unitD();
    const { ctx, width, height } = kit.surface('paths');
    ctx.clearRect(0, 0, width, height);
    const extentX = 8;
    const scale = width / (2 * extentX);
    const X = (x: number) => width / 2 + x * scale;
    const Y = (y: number) => height / 2 - y * scale;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, Y(0));
    ctx.lineTo(width, Y(0));
    ctx.stroke();

    const drawPath = (b: number, color: string, widthPx: number, mirror: boolean) => {
      const { points } = trajectory(b, 20);
      ctx.strokeStyle = color;
      ctx.lineWidth = widthPx;
      ctx.beginPath();
      points.forEach((p, i) => {
        const y = mirror ? -p.y : p.y;
        if (i === 0) ctx.moveTo(X(p.x), Y(y));
        else ctx.lineTo(X(p.x), Y(y));
      });
      ctx.stroke();
    };
    ctx.globalAlpha = 0.55;
    const half = (lines - 1) / 2;
    for (let k = 0; k < lines; k += 1) {
      const offset = (k - half) / Math.max(half, 1);
      const b = Math.max(0.05, Math.abs(offset) * beamRadius);
      drawPath(b, palette.a, 1.4, offset < 0);
    }
    ctx.globalAlpha = 1;
    drawPath(probe, palette.c, 3.2, false);

    ctx.fillStyle = palette.text;
    ctx.beginPath();
    ctx.arc(X(0), Y(0), 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.muted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Kern', X(0) + 9, Y(0) + 4);
    ctx.fillText('1 d', X(1) - 8, Y(0) + 16);
    ctx.strokeStyle = palette.muted;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(0) + 22);
    ctx.lineTo(X(1), Y(0) + 22);
    ctx.stroke();

    const bins = histogram(angles, 1, beamRadius, 18);
    const shown = bins.filter((bin) => bin.count > 0);
    const logs = shown.map((bin) => Math.log10(bin.perSolidAngle));
    const expectedLogs = bins
      .filter((bin) => bin.expected > 0)
      .map((bin) => Math.log10(bin.expected));
    const top = Math.ceil(Math.max(...logs, ...expectedLogs, 0) + 0.2);
    const bottom = Math.floor(Math.min(...logs, ...expectedLogs, top - 1) - 0.2);
    const plot = new Plot(
      kit.surface('hist'),
      { xMin: 0, xMax: 180, yMin: bottom, yMax: top },
      palette,
      {
        x: 'Streuwinkel θ in Grad',
        y: 'log₁₀ (Teilchen pro Raumwinkel)',
        formatX: (v) => formatNumber(v, 0),
        formatY: (v) => formatNumber(v, 0),
      },
    );
    plot.line(
      bins
        .filter((bin) => bin.expected > 0)
        .map(
          (bin) =>
            [((bin.lower + bin.upper) / 2) * (180 / Math.PI), Math.log10(bin.expected)] as const,
        ),
      palette.c,
      2.2,
    );
    for (const bin of shown)
      plot.dot(
        ((bin.lower + bin.upper) / 2) * (180 / Math.PI),
        Math.log10(bin.perSolidAngle),
        palette.a,
        4,
      );
    plot.text('Linie: Rutherford-Erwartung', 70, top - 0.2, palette.c);
    plot.text('Punkte: simulierter Strahl', 70, top - 0.55, palette.a);

    const projectileRadius = nuclearRadius(projectile.a);
    const targetRadius = nuclearRadius(target.massNumber);
    const contact = projectileRadius + targetRadius;
    const limit = rutherfordLimitEnergy(projectile.z, target.z, contact);
    const probeAngle = scatteringAngle(1, probe);
    const backFraction = Math.min(1, 0.25 / beamRadius ** 2);
    kit.setReadout('d', `${formatNumber(d, 1)} fm`);
    kit.setReadout('contact', `${formatNumber(contact, 1)} fm`);
    kit.setReadout(
      'validity',
      energy <= limit
        ? `gilt (bis etwa ${formatNumber(limit, 1)} MeV)`
        : `verletzt: ab ${formatNumber(limit, 1)} MeV berühren sich die Kerne`,
    );
    kit.setReadout('probe', `${formatNumber((probeAngle * 180) / Math.PI, 1)}°`);
    kit.setReadout('rmin', `${formatNumber(closestApproach(d, probe * d), 1)} fm`);
    kit.setReadout('back', `${formatNumber(backFraction * 100, 2)} %`);
  };

  resample();
  kit.render(draw);
}
