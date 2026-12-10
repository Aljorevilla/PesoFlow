/**
 * Monetary utilities using integer minor units (centavos: 1 PHP = 100 centavos)
 * to avoid floating-point precision drift in salary and cashflow math.
 */

const PHP_FORMATTER = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPhp(centavos: number): string {
  return PHP_FORMATTER.format(centavos / 100);
}

export function toCentavos(pesoAmount: number): number {
  if (!Number.isFinite(pesoAmount)) return 0;
  return Math.round(pesoAmount * 100);
}

export function parsePesoInput(raw: string): number {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? toCentavos(parsed) : 0;
}

export function computeUtilizationPercent(spentCentavos: number, limitCentavos: number): number {
  if (limitCentavos <= 0) return 0;
  return Math.min(100, Math.round((spentCentavos / limitCentavos) * 100));
}
