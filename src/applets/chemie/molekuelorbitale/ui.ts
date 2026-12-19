import { formatNumber, mountKit } from '../../../lib/kit';
import { capacity, configuration, electronCount, MOLECULES, occupy, type Molecule } from './mo';

export function mountMolecularOrbitals(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'molecule', label: 'Teilchen' },
    { id: 'electrons', label: 'Valenzelektronen' },
    { id: 'config', label: 'Konfiguration' },
    { id: 'order', label: 'Bindungsordnung' },
    { id: 'magnetism', label: 'Magnetismus' },
  ]);

  let molecule: Molecule = MOLECULES[6]!;
  let charge = 0;

  kit.controls.select({
    id: 'molecule',
    label: 'Molekül',
    options: MOLECULES.map((m) => ({ value: m.id, label: m.label })),
    value: molecule.id,
    onChange: (value) => {
      molecule = MOLECULES.find((m) => m.id === value) ?? molecule;
      clampCharge();
      draw();
    },
  });
  const chargeSlider = kit.controls.slider({
    id: 'charge',
    label: 'Ladung',
    unit: 'e',
    min: -2,
    max: 2,
    step: 1,
    value: charge,
    onChange: (value) => {
      charge = value;
      clampCharge();
      draw();
    },
  });
  kit.controls.hint(
    'Positive Ladung entfernt Elektronen (O₂⁺), negative fügt welche hinzu (O₂⁻, Peroxid O₂²⁻). Gezeigt sind nur die Valenzorbitale.',
  );

  const clampCharge = () => {
    const electrons = electronCount(molecule, charge);
    if (electrons < 0) charge = 2 * molecule.element.valence;
    if (electrons > capacity(molecule)) charge = 2 * molecule.element.valence - capacity(molecule);
    chargeSlider.set(charge);
  };

  const draw = () => {
    const palette = kit.palette();
    const { ctx, width, height } = kit.surface('diagram');
    ctx.clearRect(0, 0, width, height);
    const occupancy = occupy(molecule, charge);
    const top = 22;
    const bottom = height - 26;
    const yAt = (relative: number) => bottom - relative * (bottom - top);
    const colA = width * 0.14;
    const colB = width * 0.86;
    const center = width / 2;
    const half = Math.min(36, width * 0.07);

    ctx.font = '13px system-ui, sans-serif';
    ctx.lineWidth = 2;
    ctx.textBaseline = 'middle';

    const drawArrows = (x: number, y: number, count: number, up: boolean) => {
      ctx.strokeStyle = palette.text;
      ctx.fillStyle = palette.text;
      ctx.lineWidth = 1.8;
      const draw = (dx: number, direction: 1 | -1) => {
        ctx.beginPath();
        ctx.moveTo(x + dx, y + 9 * direction);
        ctx.lineTo(x + dx, y - 9 * direction);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + dx, y - 11 * direction);
        ctx.lineTo(x + dx - 3.5, y - 5 * direction);
        ctx.lineTo(x + dx + 3.5, y - 5 * direction);
        ctx.closePath();
        ctx.fill();
      };
      if (count === 1) draw(0, up ? 1 : -1);
      if (count === 2) {
        draw(-5, 1);
        draw(5, -1);
      }
    };

    const atomicLevels = molecule.atomic;
    const atomicAt = (column: number) =>
      atomicLevels.forEach((level) => {
        const y = yAt(level.height);
        const slotWidth = (2 * half) / Math.max(1, level.slots);
        for (let s = 0; s < level.slots; s += 1) {
          const x0 = column - half + s * slotWidth + 3;
          ctx.strokeStyle = palette.axis;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x0, y);
          ctx.lineTo(x0 + slotWidth - 6, y);
          ctx.stroke();
        }
        ctx.fillStyle = palette.muted;
        ctx.textAlign = 'center';
        ctx.fillText(level.label, column, y + 18);
      });
    atomicAt(colA);
    atomicAt(colB);

    const slotWidth = 30;
    molecule.levels.forEach((level, index) => {
      const y = yAt(level.height);
      const total = level.slots * slotWidth + (level.slots - 1) * 8;
      const color = level.kind === 'bindend' ? '#2563eb' : '#dc2626';
      ctx.strokeStyle = palette.grid;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      const connect = (column: number) => {
        const sources =
          molecule.atomic.length === 1
            ? molecule.atomic
            : molecule.atomic.filter((atomic) =>
                level.label.includes('2s') ? atomic.label === '2s' : atomic.label === '2p',
              );
        for (const source of sources) {
          ctx.beginPath();
          ctx.moveTo(column + (column < center ? half : -half), yAt(source.height));
          ctx.lineTo(center + (column < center ? -total / 2 : total / 2), y);
          ctx.stroke();
        }
      };
      connect(colA);
      connect(colB);
      ctx.setLineDash([]);
      (occupancy.filled[index] ?? []).forEach((count, slot) => {
        const x0 = center - total / 2 + slot * (slotWidth + 8);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x0 + slotWidth, y);
        ctx.stroke();
        drawArrows(x0 + slotWidth / 2, y - 12, count, true);
      });
      ctx.fillStyle = palette.muted;
      ctx.textAlign = 'left';
      ctx.fillText(level.label, center + total / 2 + 10, y);
    });

    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'center';
    ctx.fillText(`${molecule.element.symbol}`, colA, height - 8);
    ctx.fillText(`${molecule.element.symbol}`, colB, height - 8);
    ctx.fillText(
      `${molecule.label}${charge === 0 ? '' : ` (${charge > 0 ? '+' : '−'}${Math.abs(charge)})`}`,
      center,
      height - 8,
    );
    ctx.save();
    ctx.translate(14, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Energie →', 0, 0);
    ctx.restore();

    const suffix =
      charge === 0
        ? ''
        : charge > 0
          ? charge === 1
            ? '⁺'
            : `${charge}⁺`
          : charge === -1
            ? '⁻'
            : `${-charge}⁻`;
    kit.setReadout('molecule', `${molecule.label}${suffix}`);
    kit.setReadout('electrons', String(occupancy.electrons));
    kit.setReadout('config', configuration(molecule, occupancy) || 'keine Elektronen');
    kit.setReadout(
      'order',
      `${formatNumber(occupancy.bondOrder, 1)} (${occupancy.bonding} bindend, ${occupancy.antibonding} antibindend)`,
    );
    kit.setReadout(
      'magnetism',
      occupancy.paramagnetic ? `paramagnetisch, ${occupancy.unpaired} ungepaart` : 'diamagnetisch',
    );
  };

  kit.render(draw);
}
