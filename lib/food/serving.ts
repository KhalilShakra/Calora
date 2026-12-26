/** Parse a product serving into grams without concatenating every digit in the label. */
export function parseServingGrams(
  servingSize?: string | null,
  servingQuantity?: number | string | null,
  servingUnit?: string | null,
): number {
  const unit = String(servingUnit ?? "").trim().toLowerCase();
  const quantity = Number(servingQuantity);
  if (Number.isFinite(quantity) && quantity > 0 && (unit === "g" || unit === "gram" || unit === "grams")) {
    return roundGrams(quantity);
  }

  const text = String(servingSize ?? "").replace(/\s+/g, " ").trim();
  if (!text) return 100;

  const paren = [...text.matchAll(/\(\s*(\d+(?:[.,]\d+)?)\s*g\s*\)/gi)];
  if (paren.length > 0) return roundGrams(toNumber(paren[paren.length - 1][1]));

  const times = text.match(/(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*g\b/i);
  if (times) return roundGrams(toNumber(times[1]) * toNumber(times[2]));

  const grams = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*g\b/gi)];
  if (grams.length > 0) return roundGrams(toNumber(grams[grams.length - 1][1]));

  return 100;
}

export function cleanProductName(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function toNumber(raw: string): number {
  return Number(raw.replace(",", "."));
}

function roundGrams(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 100;
  return Math.round(value * 10) / 10;
}
