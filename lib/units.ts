export function cmToFtIn(cm: number): { ft: number; inch: number } {
  const total = Math.max(0, cm) / 2.54;
  const ft = Math.floor(total / 12);
  const inch = Math.round(total - ft * 12);
  if (inch === 12) return { ft: ft + 1, inch: 0 };
  return { ft, inch };
}

export function ftInToCm(ft: number, inch: number): number {
  return Math.round((ft * 12 + inch) * 2.54);
}

export function kgToLb(kg: number): number {
  return Math.round(kg * 2.20462 * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round((lb / 2.20462) * 10) / 10;
}

export function formatWeight(kg: number, units: "metric" | "imperial"): string {
  if (!Number.isFinite(kg) || kg <= 0) return "—";
  if (units === "imperial") return `${kgToLb(kg)} lb`;
  const rounded = Math.round(kg * 10) / 10;
  return `${Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)} kg`;
}

export function formatHeight(cm: number, units: "metric" | "imperial"): string {
  if (!Number.isFinite(cm) || cm <= 0) return "—";
  if (units === "imperial") {
    const { ft, inch } = cmToFtIn(cm);
    return `${ft} ft ${inch} in`;
  }
  return `${Math.round(cm)} cm`;
}

export function weightInputValue(kg: number, units: "metric" | "imperial"): number {
  return units === "imperial" ? kgToLb(kg) : kg;
}

export function weightInputToKg(value: number, units: "metric" | "imperial"): number {
  return units === "imperial" ? lbToKg(value) : value;
}
