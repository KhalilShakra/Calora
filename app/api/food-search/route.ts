import { cleanProductName, parseServingGrams } from "@/lib/food/serving";
import { NextResponse } from "next/server";

const OFF_HEADERS = { "User-Agent": "Calora/0.1 (calorie tracker; https://caloraapp.vercel.app)" };

interface OffProduct {
  code?: string;
  product_name?: string;
  generic_name?: string;
  brands?: string | string[];
  serving_size?: string;
  serving_quantity?: number | string;
  serving_quantity_unit?: string;
  nutriments?: Record<string, number | undefined>;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.trim() ?? "";
  const lang = params.get("lang") === "sv" ? "sv" : "en";
  if (query.length < 2) {
    return NextResponse.json({ error: "q must be at least 2 characters" }, { status: 400 });
  }

  const products = (await searchLegacy(query, lang)) ?? (await searchFallback(query, lang));
  if (!products) {
    return NextResponse.json({ error: "Food search failed" }, { status: 502 });
  }

  const results = products
    .map((product) => {
      const n = product.nutriments ?? {};
      const servingG = parseServingGrams(
        product.serving_size,
        product.serving_quantity,
        product.serving_quantity_unit,
      );
      const factor = servingG / 100;
      const per100 = (key: string) => Number(n[key] ?? 0);
      const brand = Array.isArray(product.brands) ? product.brands.join(", ") : product.brands;
      const name = cleanProductName(
        [brand, product.product_name || product.generic_name].filter(Boolean).join(" · "),
      );
      if (!name) return null;
      return {
        barcode: product.code ?? "",
        name,
        servingG,
        calories: +(per100("energy-kcal_100g") * factor).toFixed(1),
        proteinG: +(per100("proteins_100g") * factor).toFixed(1),
        carbsG: +(per100("carbohydrates_100g") * factor).toFixed(1),
        fatG: +(per100("fat_100g") * factor).toFixed(1),
      };
    })
    .filter((row): row is NonNullable<typeof row> => row != null)
    .slice(0, 8);

  return NextResponse.json({ results });
}

async function searchLegacy(query: string, lang: "en" | "sv"): Promise<OffProduct[] | null> {
  const url = new URL("https://world.openfoodfacts.org/cgi/search.pl");
  url.searchParams.set("search_terms", query);
  url.searchParams.set("search_simple", "1");
  url.searchParams.set("action", "process");
  url.searchParams.set("json", "1");
  url.searchParams.set("page_size", "8");
  if (lang === "sv") {
    url.searchParams.set("lc", "sv");
    url.searchParams.set("cc", "se");
  }
  url.searchParams.set(
    "fields",
    "code,product_name,generic_name,brands,serving_size,serving_quantity,serving_quantity_unit,nutriments",
  );
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const products = await readProducts(url, "products");
    if (products) return products;
  }
  return null;
}

async function searchFallback(query: string, lang: "en" | "sv"): Promise<OffProduct[] | null> {
  const url = new URL("https://search.openfoodfacts.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("page_size", "8");
  if (lang === "sv") {
    url.searchParams.set("langs", "sv");
    url.searchParams.set("countries_tags", "en:sweden");
  }
  return readProducts(url, "hits");
}

async function readProducts(url: URL, key: "products" | "hits"): Promise<OffProduct[] | null> {
  try {
    const res = await fetch(url, { headers: OFF_HEADERS, cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { products?: OffProduct[]; hits?: OffProduct[] };
    return json[key] ?? [];
  } catch {
    return null;
  }
}
