import assert from "node:assert/strict";
import test from "node:test";
import { parseIngredientLine } from "../recipes.ts";
import { parseServingGrams } from "./serving.ts";

test("plain gram servings stay as written", () => {
  assert.equal(parseServingGrams("45 g"), 45);
  assert.equal(parseServingGrams("100g"), 100);
});

test("count labels use the gram amount in parentheses", () => {
  assert.equal(parseServingGrams("1 bar (40 g)"), 40);
  assert.equal(parseServingGrams("1 Bar (40 g)"), 40);
  assert.equal(parseServingGrams("1 serving (45 g)"), 45);
  assert.equal(parseServingGrams("1 bar (52 g)"), 52);
});

test("quantity in grams wins over a count label", () => {
  assert.equal(parseServingGrams("1 bar (40 g)", 40, "g"), 40);
});

test("missing serving falls back to 100 g", () => {
  assert.equal(parseServingGrams(undefined), 100);
  assert.equal(parseServingGrams(""), 100);
});

test("recipe lines need the full macro pattern", () => {
  assert.equal(parseIngredientLine("chicken without macros"), null);
  assert.deepEqual(parseIngredientLine("Chicken 200g 330kcal 62P 0C 7F"), {
    name: "Chicken",
    grams: 200,
    calories: 330,
    proteinG: 62,
    carbsG: 0,
    fatG: 7,
  });
  assert.deepEqual(parseIngredientLine("Kyckling 200g 330kcal 62P 0K 7F"), {
    name: "Kyckling",
    grams: 200,
    calories: 330,
    proteinG: 62,
    carbsG: 0,
    fatG: 7,
  });
});
