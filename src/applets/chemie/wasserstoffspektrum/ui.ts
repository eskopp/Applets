import { formatNumber, mountKit } from '../../../lib/kit';
import {
  levelEnergyEv,
  lineName,
  photonEnergyEv,
  region,
  seriesLimitNm,
  SPECIES,
  wavelengthNm,
  wavelengthToRgb,
  wavenumber,
  type Species,
} from './spectrum';

const MAX_LEVEL = 8;
const LOG_MIN = Math.log10(50);
const LOG_MAX = Math.log10(8000);

export function mountSpectrum(root: HTMLElement): void {
  const kit = mountKit(root, [
    { id: 'line', label: 'Gewählter Übergang' },
    { id: 'wavelength', label: 'Wellenlänge (Vakuum)' },
    { id: 'energy', label: 'Photonenenergie' },
    { id: 'wavenumber', label: 'Wellenzahl' },
    { id: 'region', label: 'Spektralbereich' },
    { id: 'limit', label: 'Seriengrenze' },
  ]);

  let species: Species = SPECIES[0]!;
  let lower = 2;
  let upper = 3;

  kit.controls.select({
    id: 'species',
    label: 'Teilchen',
    options: SPECIES.map((s) => ({ value: s.id, label: s.label })),
    value: species.id,
    onChange: (value) => {
      species = SPECIES.find((s) => s.id === value) ?? species;
      draw();
    },
  });
  kit.controls.slider({
    id: 'lower',
    label: 'Zielniveau n₁ (Serie)',
    unit: '',
    min: 1,
    max: 6,
    step: 1,
    value: lower,
    onChange: (value) => {
      lower = value;
      upper = Math.max(upper, lower + 1);
      upperSlider.set(upper);
      draw();
    },
  });
  const upperSlider = kit.controls.slider({
    id: 'upper',
    label: 'Startniveau n₂',
    unit: '',
    min: 2,
    max: MAX_LEVEL,
    step: 1,
    value: upper,
    onChange: (value) => {
      upper = Math.max(value, lower + 1);
      upperSlider.set(upper);
      draw();
    },
  });
  kit.controls.hint(
    'Ein Elektron fällt von n₂ auf n₁ und strahlt ein Photon mit der Energiedifferenz ab. Die Serie sind alle Übergänge auf dasselbe n₁.',
  );

  const drawLevels = () => {
    const palette = kit.palette();
    const { ctx, width, height } = kit.surface('levels');
    ctx.clearRect(0, 0, width, height);
    const left = 70;
    const right = width - 20;
    const top = 16;
    const bottom = height - 28;
    const energyMin = levelEnergyEv(species, 1) * 1.04;
    const y = (energy: number) =>
      bottom - ((energy - energyMin) / (0 - energyMin)) * (bottom - top);

    ctx.font = '12px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 1.5;
    for (let n = 1; n <= MAX_LEVEL; n += 1) {
      const energy = levelEnergyEv(species, n);
      ctx.strokeStyle = n === lower || n === upper ? palette.text : palette.axis;
      ctx.beginPath();
      ctx.moveTo(left, y(energy));
      ctx.lineTo(right, y(energy));
      ctx.stroke();
      ctx.fillStyle = palette.muted;
      ctx.textAlign = 'right';
      if (n <= 4 || n === lower || n === upper) ctx.fillText(`n = ${n}`, left - 8, y(energy));
    }
    ctx.strokeStyle = palette.grid;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(left, y(0));
    ctx.lineTo(right, y(0));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = palette.muted;
    ctx.fillText('n = ∞', left - 8, y(0));

    const span = right - left;
    const upperLevels = [];
    for (let n = lower + 1; n <= MAX_LEVEL; n += 1) upperLevels.push(n);
    upperLevels.forEach((n, index) => {
      const nm = wavelengthNm(species, lower, n);
      const rgb = wavelengthToRgb(nm);
      const color = rgb ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})` : palette.muted;
      const x = left + span * (0.08 + (0.84 * (index + 0.5)) / upperLevels.length);
      const selected = n === upper;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = selected ? 3.5 : 1.6;
      ctx.globalAlpha = selected ? 1 : 0.7;
      const y0 = y(levelEnergyEv(species, n));
      const y1 = y(levelEnergyEv(species, lower));
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y1 - 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x - 5, y1 - 10);
      ctx.lineTo(x + 5, y1 - 10);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  };

  const drawStrip = () => {
    const palette = kit.palette();
    const { ctx, width, height } = kit.surface('strip');
    ctx.clearRect(0, 0, width, height);
    const left = 18;
    const right = width - 18;
    const bandTop = 28;
    const bandBottom = height - 46;
    const x = (nm: number) =>
      left + ((Math.log10(nm) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (right - left);

    const gradient = ctx.createLinearGradient(x(380), 0, x(780), 0);
    for (let nm = 380; nm <= 780; nm += 20) {
      const rgb = wavelengthToRgb(nm);
      if (rgb) gradient.addColorStop((nm - 380) / 400, `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`);
    }
    ctx.fillStyle = palette.surface;
    ctx.fillRect(left, bandTop, right - left, bandBottom - bandTop);
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = gradient;
    ctx.fillRect(x(380), bandTop, x(780) - x(380), bandBottom - bandTop);
    ctx.globalAlpha = 1;

    ctx.fillStyle = palette.muted;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const nm of [100, 200, 400, 700, 1000, 2000, 5000]) {
      const position = x(nm);
      ctx.strokeStyle = palette.grid;
      ctx.beginPath();
      ctx.moveTo(position, bandTop);
      ctx.lineTo(position, bandBottom + 5);
      ctx.stroke();
      ctx.fillText(`${nm} nm`, position, bandBottom + 8);
    }
    ctx.textBaseline = 'bottom';
    ctx.fillText('UV', (left + x(380)) / 2, bandTop - 6);
    ctx.fillText('sichtbar', (x(380) + x(780)) / 2, bandTop - 6);
    ctx.fillText('Infrarot', (x(780) + right) / 2, bandTop - 6);

    const drawLine = (nm: number, color: string, lineWidth: number, label?: string) => {
      if (nm < 10 ** LOG_MIN || nm > 10 ** LOG_MAX) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(x(nm), bandTop);
      ctx.lineTo(x(nm), bandBottom);
      ctx.stroke();
      if (label) {
        ctx.fillStyle = palette.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(label, x(nm), bandBottom + 24);
      }
    };

    const limit = seriesLimitNm(species, lower);
    ctx.setLineDash([4, 4]);
    drawLine(limit, palette.muted, 1.5);
    ctx.setLineDash([]);
    for (let n = lower + 1; n <= 40; n += 1) {
      const nm = wavelengthNm(species, lower, n);
      const rgb = wavelengthToRgb(nm);
      const color = rgb ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})` : palette.text;
      drawLine(nm, color, n === upper ? 3.5 : 1.8, n === upper ? lineName(lower, n) : undefined);
    }
  };

  const draw = () => {
    drawLevels();
    drawStrip();
    const nm = wavelengthNm(species, lower, upper);
    kit.setReadout('line', `${lineName(lower, upper)} (n = ${upper} → ${lower})`);
    kit.setReadout('wavelength', `${formatNumber(nm, nm < 1000 ? 2 : 1)} nm`);
    kit.setReadout('energy', `${formatNumber(photonEnergyEv(species, lower, upper), 3)} eV`);
    kit.setReadout(
      'wavenumber',
      `${formatNumber(wavenumber(species, lower, upper) / 100, 0)} cm⁻¹`,
    );
    kit.setReadout('region', region(nm));
    kit.setReadout('limit', `${formatNumber(seriesLimitNm(species, lower), 1)} nm`);
  };

  kit.render(draw);
}
