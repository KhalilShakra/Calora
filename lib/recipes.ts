export interface ParsedIngredient {
  name: string;
  grams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export function parseIngredientLine(line: string): ParsedIngredient | null {
  const match = line.match(
    /(.+?)\s+(\d+(?:\.\d+)?)g\s+(\d+(?:\.\d+)?)kcal\s+(\d+(?:\.\d+)?)P\s+(\d+(?:\.\d+)?)[CK]\s+(\d+(?:\.\d+)?)F/i,
  );
  if (!match) return null;
  return {
    name: match[1].trim(),
    grams: Number(match[2]),
    calories: Number(match[3]),
    proteinG: Number(match[4]),
    carbsG: Number(match[5]),
    fatG: Number(match[6]),
  };
}
