import { createLoop, formatNumber, mountKit, prefersReducedMotion } from '../../../lib/kit';
import { Plot } from '../../../lib/plot';
import {
  DIATOMICS,
  POLYATOMICS,
  dissociationWavenumber,
  distanceAt,
  harmonicPotential,
  levelWavenumber,
  maxLevel,
  morsePotential,
  transitionWavenumber,
  type Diatomic,
  type Polyatomic,
} from './vibration';

type Choice = { kind: 'di'; molecule: Diatomic } | { kind: 'poly'; molecule: Polyatomic };

const choices: Record<string, Choice> = {};
for (const molecule of DIATOMICS) choices[molecule.id] = { kind: 'di', molecule };
for (const molecule of POLYATOMICS) choices[molecule.id] = { kind: 'poly', molecule };

export function mountVibrations(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'molecule', label: 'Molekül' },
    { id: 'quantity', label: 'Zustand' },
    { id: 'wavenumber', label: 'Wellenzahl' },
    { id: 'wavelength', label: 'Wellenlänge' },
    { id: 'ir', label: 'IR-Aktivität' },
    { id: 'extra', label: 'Weitere Angabe' },
  ]);

  let choice: Choice = choices.HCl!;
  let level = 0;
  let modeIndex = 0;
  let phase = 0;

  kit.controls.select({
    id: 'species',
    label: 'Molekül',
    options: Object.entries(choices).map(([value, c]) => ({ value, label: c.molecule.label })),
    value: 'HCl',
    onChange: (value) => {
      choice = choices[value] ?? choice;
      level = Math.min(level, choice.kind === 'di' ? maxLevel(choice.molecule) : 0);
      modeIndex = 0;
      refreshControls();
      draw();
    },
  });
  const levelSlider = kit.controls.slider({
    id: 'level',
    label: 'Schwingungsquantenzahl v',
    unit: '',
    min: 0,
    max: 10,
    step: 1,
    value: level,
    onChange: (value) => {
      level = choice.kind === 'di' ? Math.min(value, maxLevel(choice.molecule)) : 0;
      levelSlider.set(level);
      draw();
    },
  });
  const modeSelect = kit.controls.select({
    id: 'mode',
    label: 'Normalschwingung',
    options: [0, 1, 2].map((index) => ({ value: String(index), label: `Mode ${index + 1}` })),
    value: '0',
    onChange: (value) => {
      modeIndex = Number(value);
      draw();
    },
  });
  const selectField = root
    .querySelector<HTMLElement>('#select-mode')
    ?.closest<HTMLElement>('.field');
  const levelField = root.querySelector<HTMLElement>('[data-field="level"]');
  const modeElement = root.querySelector<HTMLSelectElement>('#select-mode');
  const refreshControls = () => {
    if (levelField) levelField.hidden = choice.kind !== 'di';
    if (selectField) selectField.hidden = choice.kind !== 'poly';
    if (modeElement && choice.kind === 'poly') {
      modeElement.innerHTML = '';
      choice.molecule.modes.forEach((mode, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = mode.name;
        modeElement.append(option);
      });
      modeElement.value = '0';
      modeSelect.set('0');
    }
  };
  kit.controls.hint(
    'Die Kugeln zeigen die Schwingung stark verlangsamt und, bei Normalschwingungen, stark vergrößert.',
  );

  const loop = createLoop((seconds) => {
    phase = (phase + seconds * 2 * Math.PI * 0.6) % (2 * Math.PI);
    drawMolecule();
  });

  const drawMolecule = () => {
    const palette = kit.palette();
    const { ctx, width, height } = kit.surface('molecule');
    ctx.clearRect(0, 0, width, height);
    const cx = width / 2;
    const cy = height / 2;
    const drawAtom = (x: number, y: number, mass: number, symbol: string) => {
      const radius = 9 + 4 * Math.sqrt(mass);
      ctx.fillStyle =
        symbol === 'H'
          ? palette.muted
          : symbol === 'O'
            ? '#dc2626'
            : symbol === 'C'
              ? palette.text
              : palette.a;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.surface;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(symbol, x, y);
    };
    if (choice.kind === 'di') {
      const m = choice.molecule;
      const r = distanceAt(m, level, phase);
      const scale = Math.min(width * 0.55, 420) / (m.rE * 1.6);
      const total = m.masses[0] + m.masses[1];
      const centerOfMass = cx;
      const x0 = centerOfMass - (m.masses[1] / total) * r * scale;
      const x1 = centerOfMass + (m.masses[0] / total) * r * scale;
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x0, cy);
      ctx.lineTo(x1, cy);
      ctx.stroke();
      drawAtom(x0, cy, m.masses[0], m.atoms[0]);
      drawAtom(x1, cy, m.masses[1], m.atoms[1]);
      ctx.fillStyle = palette.muted;
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Bindungslänge ${formatNumber(r, 1)} pm`, cx, height - 14);
    } else {
      const m = choice.molecule;
      const mode = m.modes[modeIndex] ?? m.modes[0]!;
      const scale = Math.min(width * 0.45, 190) / 1.4;
      const amplitude = 0.35 * Math.sin(phase);
      const positions = m.atoms.map((atom, i) => ({
        x: cx + (atom.x + amplitude * (mode.displacement[i]?.[0] ?? 0)) * scale,
        y:
          cy +
          (-atom.y - amplitude * (mode.displacement[i]?.[1] ?? 0)) * scale * 0.9 +
          (m.id === 'H2O' ? -20 : 0),
      }));
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 3;
      const center = m.atoms.findIndex((atom) =>
        atom.symbol !== 'H' && m.id === 'H2O' ? atom.symbol === 'O' : atom.symbol === 'C',
      );
      positions.forEach((position, i) => {
        if (i === center) return;
        const c = positions[center]!;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(position.x, position.y);
        ctx.stroke();
      });
      positions.forEach((position, i) =>
        drawAtom(position.x, position.y, m.atoms[i]!.mass, m.atoms[i]!.symbol),
      );
      ctx.fillStyle = palette.muted;
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(mode.name, cx, height - 14);
    }
  };

  const drawDiagram = () => {
    const palette = kit.palette();
    const surface = kit.surface('diagram');
    if (choice.kind === 'di') {
      const m = choice.molecule;
      const top = dissociationWavenumber(m) * 1.08;
      const plot = new Plot(
        surface,
        { xMin: m.rE * 0.65, xMax: m.rE * 2.6, yMin: 0, yMax: top },
        palette,
        {
          x: 'Kernabstand r in pm',
          y: 'Energie in cm⁻¹',
          formatX: (v) => formatNumber(v, 0),
          formatY: (v) => formatNumber(v, 0),
        },
      );
      plot.curve((r) => harmonicPotential(m, r), palette.b, 2, [6, 5], 300);
      plot.curve((r) => morsePotential(m, r), palette.a, 2.6, [], 400);
      for (let v = 0; v <= maxLevel(m); v += 1) {
        const energy = levelWavenumber(m, v);
        const selected = v === level;
        plot.line(
          [
            [m.rE * 0.65, energy],
            [m.rE * 2.6, energy],
          ],
          selected ? palette.c : palette.grid,
          selected ? 2.4 : 1,
        );
      }
      plot.line(
        [
          [m.rE * 0.65, dissociationWavenumber(m)],
          [m.rE * 2.6, dissociationWavenumber(m)],
        ],
        palette.muted,
        1.2,
        [3, 5],
      );
      plot.text(
        'Dissoziationsgrenze',
        m.rE * 2.58,
        dissociationWavenumber(m) * 0.96,
        palette.muted,
        'right',
      );
      plot.text('Morse', m.rE * 0.7, top * 0.9, palette.a);
      plot.text('harmonisch', m.rE * 0.7, top * 0.82, palette.b);
    } else {
      const m = choice.molecule;
      const plot = new Plot(surface, { xMin: 0, xMax: 4000, yMin: 0, yMax: 1.2 }, palette, {
        x: 'Wellenzahl in cm⁻¹',
        y: 'IR-aktiv (1) oder inaktiv (0)',
        formatX: (v) => formatNumber(v, 0),
        formatY: (v) => (v === 0 || v === 1 ? String(v) : ''),
      });
      m.modes.forEach((mode, index) => {
        plot.line(
          [
            [mode.wavenumber, 0],
            [mode.wavenumber, mode.irActive ? 1 : 0.08],
          ],
          index === modeIndex ? palette.c : mode.irActive ? palette.a : palette.muted,
          index === modeIndex ? 4 : 2.5,
        );
        plot.text(
          `ν${index + 1}`,
          mode.wavenumber,
          mode.irActive ? 1.07 : 0.2,
          palette.text,
          'center',
        );
      });
    }
  };

  const drawSpectrum = () => {
    const palette = kit.palette();
    const surface = kit.surface('spectrum');
    if (choice.kind === 'di') {
      const m = choice.molecule;
      const max = Math.min(5, maxLevel(m));
      const upper = transitionWavenumber(m, max) * 1.05;
      const plot = new Plot(
        surface,
        { xMin: 0, xMax: Math.max(upper, m.omegaE * 1.4), yMin: 0, yMax: 1.2 },
        palette,
        {
          x: 'Wellenzahl in cm⁻¹',
          y: m.irActive ? 'IR-Übergänge' : 'kein IR-Spektrum',
          formatX: (v) => formatNumber(v, 0),
          formatY: () => '',
        },
      );
      for (let n = 1; n <= max; n += 1) {
        const morse = transitionWavenumber(m, n);
        const harmonic = n * m.omegaE;
        const height = m.irActive ? 1 / n : 0.05;
        plot.line(
          [
            [harmonic, 0],
            [harmonic, height],
          ],
          palette.b,
          2,
          [5, 4],
        );
        plot.line(
          [
            [morse, 0],
            [morse, height],
          ],
          m.irActive ? palette.a : palette.muted,
          3,
        );
        plot.text(
          n === 1 ? 'Grundton' : `${n - 1}. Oberton`,
          morse,
          height + 0.09,
          palette.text,
          'center',
        );
      }
    } else {
      const m = choice.molecule;
      const plot = new Plot(surface, { xMin: 0, xMax: 4000, yMin: 0, yMax: 1.2 }, palette, {
        x: 'Wellenzahl in cm⁻¹',
        y: 'Moden',
        formatX: (v) => formatNumber(v, 0),
        formatY: () => '',
      });
      m.modes.forEach((mode, index) => {
        plot.line(
          [
            [mode.wavenumber, 0],
            [mode.wavenumber, 0.9],
          ],
          index === modeIndex ? palette.c : palette.a,
          3,
        );
        plot.text(`${mode.wavenumber}`, mode.wavenumber, 1.0, palette.text, 'center');
      });
    }
  };

  const draw = () => {
    drawMolecule();
    drawDiagram();
    drawSpectrum();
    if (choice.kind === 'di') {
      const m = choice.molecule;
      const wavenumber = level === 0 ? levelWavenumber(m, 0) : transitionWavenumber(m, level);
      kit.setReadout('molecule', m.label);
      kit.setReadout(
        'quantity',
        level === 0 ? 'v = 0 (Nullpunktsenergie)' : `Übergang 0 → ${level}`,
      );
      kit.setReadout('wavenumber', `${formatNumber(wavenumber, 1)} cm⁻¹`);
      kit.setReadout('wavelength', `${formatNumber(1e4 / wavenumber, 2)} µm`);
      kit.setReadout(
        'ir',
        m.irActive ? 'aktiv (Dipolmoment ändert sich)' : 'inaktiv (kein Dipolmoment)',
      );
      kit.setReadout(
        'extra',
        `D_e ≈ ${formatNumber(dissociationWavenumber(m) / 8065.54, 2)} eV, ${maxLevel(m) + 1} gebundene Niveaus`,
      );
    } else {
      const m = choice.molecule;
      const mode = m.modes[modeIndex] ?? m.modes[0]!;
      kit.setReadout('molecule', m.label);
      kit.setReadout('quantity', mode.name);
      kit.setReadout('wavenumber', `${formatNumber(mode.wavenumber, 0)} cm⁻¹`);
      kit.setReadout('wavelength', `${formatNumber(1e4 / mode.wavenumber, 2)} µm`);
      kit.setReadout('ir', mode.irActive ? 'aktiv' : 'inaktiv (Raman-aktiv)');
      kit.setReadout('extra', mode.note);
    }
  };

  kit.render(draw);
  refreshControls();
  if (!prefersReducedMotion()) loop.start();
}
