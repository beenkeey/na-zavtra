/**
 * Lightweight checks for v2 day/slot helpers (logic mirrored from js/app.js).
 * Run: node tests/multi-meal.test.mjs
 * Syntax: node --check js/app.js
 */
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const SLOTS = ["breakfast", "lunch", "dinner"];

function isLegacyDay(day) {
  return Boolean(day && typeof day === "object" && "recipeId" in day && !SLOTS.some((slot) => day[slot]));
}

function normalizeDay(day) {
  const empty = () => Object.fromEntries(SLOTS.map((slot) => [slot, null]));
  if (!day || typeof day !== "object") return empty();
  if (isLegacyDay(day)) {
    const next = empty();
    next.lunch = { recipeId: day.recipeId, status: day.status || "planned", pinned: Boolean(day.pinned), note: day.note || "" };
    return next;
  }
  return day;
}

assert.equal(isLegacyDay({ recipeId: "borscht", status: "planned" }), true);
const migrated = normalizeDay({ recipeId: "borscht", status: "cooked", pinned: true });
assert.equal(migrated.lunch.recipeId, "borscht");
assert.equal(migrated.lunch.status, "cooked");
assert.equal(migrated.breakfast, null);

const recipesPath = path.join(root, "js", "recipes.js");
const recipesCode = fs.readFileSync(recipesPath, "utf8");
const sandbox = { RECIPES: undefined };
vm.createContext(sandbox);
vm.runInContext(`${recipesCode}\nthis.RECIPES = RECIPES;`, sandbox);
assert.ok(Array.isArray(sandbox.RECIPES) && sandbox.RECIPES.length > 0, "RECIPES loads");

const syrniki = sandbox.RECIPES.find((r) => /сырник/i.test(r.name));
assert.ok(syrniki, "syrniki fixture exists");
assert.ok(syrniki.meals.every((m) => m === "завтрак"), "syrniki is breakfast-only");

function isBreakfastOnly(recipe) {
  const meals = recipe.meals || [];
  return meals.length > 0 && meals.every((meal) => meal === "завтрак");
}

function breakfastOnlyLunchPenalty(recipe, slot) {
  if (slot === "breakfast") return 0;
  if (isBreakfastOnly(recipe) && (recipe.sweet || recipe.kind === "завтрак")) return -78;
  return 0;
}

assert.ok(breakfastOnlyLunchPenalty(syrniki, "lunch") < -50);
assert.equal(breakfastOnlyLunchPenalty(syrniki, "breakfast"), 0);

console.log("multi-meal.test.mjs: ok");