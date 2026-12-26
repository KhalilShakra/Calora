import { cleanProductName, parseServingGrams } from "@/lib/food/serving";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const code = new URL(request.url).searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json({ error: "code is required" }, { status: 400 });
  }

  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`, {
    headers: { "User-Agent": "Calora/0.1 (calorie tracker; https://forgefuel-gray.vercel.app)" },
  });
  const json = (await res.json()) as {
    status?: number;
    product?: {
      product_name?: string;
      generic_name?: string;
      brands?: string;
      serving_size?: string;
      serving_quantity?: number | string;
      serving_quantity_unit?: string;
      nutriments?: Record<string, number | undefined>;
    };
  };

  if (!res.ok || json.status !== 1 || !json.product) {
    return NextResponse.json({ error: "Product not found on Open Food Facts" }, { status: 404 });
  }

  const n = json.product.nutriments ?? {};
  const servingG = parseServingGrams(
    json.product.serving_size,
    json.product.serving_quantity,
    json.product.serving_quantity_unit,
  );
  const factor = servingG / 100;
  const per100 = (key: string) => Number(n[key] ?? 0);
  const name = cleanProductName(
    [json.product.brands, json.product.product_name || json.product.generic_name]
      .filter(Boolean)
      .join(" · ") || "Unknown product",
  );

  return NextResponse.json({
    product: {
      barcode: code,
      name,
      servingG,
      calories: +(per100("energy-kcal_100g") * factor).toFixed(1),
      proteinG: +(per100("proteins_100g") * factor).toFixed(1),
      carbsG: +(per100("carbohydrates_100g") * factor).toFixed(1),
      fatG: +(per100("fat_100g") * factor).toFixed(1),
    },
  });
}
