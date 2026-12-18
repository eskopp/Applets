const formatters = new Map<string, Intl.NumberFormat>();

function formatter(digits: number): Intl.NumberFormat {
  let existing = formatters.get(String(digits));
  if (!existing) {
    existing = new Intl.NumberFormat('de-DE', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
    formatters.set(String(digits), existing);
  }
  return existing;
}

/** German number format with a fixed number of decimals, e.g. `9,81`. */
export function formatNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '–';
  const rounded = Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value;
  return formatter(digits).format(rounded);
}
