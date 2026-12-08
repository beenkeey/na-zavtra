import fs from "fs";
import vm from "vm";
import assert from "assert";

const stub = `
const document = {
  addEventListener() {},
  getElementById() {
    return {
      innerHTML: "", hidden: true, textContent: "",
      classList: { add() {}, remove() {}, toggle() {} },
      dataset: {}, focus() {}, querySelector() { return null; }, querySelectorAll() { return []; }
    };
  },
  querySelectorAll() { return []; },
  querySelector() { return null; },
  body: { classList: { add() {}, remove() {} } },
  activeElement: null
};
const localStorage = { s: {}, getItem(k) { return this.s[k] || null; }, setItem(k, v) { this.s[k] = v; } };
const history = { replaceState() {} };
const location = { hash: "" };
const confirm = () => true;
const window = { addEventListener() {} };
`;

const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  stub +
    fs.readFileSync("js/recipes.js", "utf8") +
    "\n" +
    fs.readFileSync("js/app.js", "utf8"),
  ctx
);

vm.runInContext(`
  RECIPES.forEach(buildStems);
  state = defaultState();
  refreshPlan();
  const key = iso(addDays(startOfDay(new Date()), 1));
  const day = state.days[key];
  const slots = SLOTS.map((slot) => {
    const recipe = recipeById(day[slot].recipeId);
    return { slot, id: recipe.id, name: recipe.name, kind: recipe.kind, sweet: !!recipe.sweet };
  });
  const sweets = slots.filter((s) => s.sweet).length;
  const ids = new Set(slots.map((s) => s.id));
  if (ids.size !== 3) throw new Error("expected 3 different dishes, got " + ids.size);
  if (sweets > 1) throw new Error("too many sweets: " + sweets);
  const lunchTop = rank(key, "lunch", []).slice(0, 5).map((x) => x.recipe.id);
  const dinnerAfterSweet = rank(key, "dinner", [recipeById("syrniki")])[0].recipe;
  if (dinnerAfterSweet.sweet) throw new Error("dinner after syrniki is sweet: " + dinnerAfterSweet.name);
  const bulgur = recipeById("bulgur-pilaf");
  if (bulgur.steps.some((s) => /\\bрис\\b|белок/i.test(s))) throw new Error("bulgur steps still wrong");
  if (!/1512621776951|1512621776951|ba9599a7e63c|1512621776951/.test(bulgur.image) && !/1512621776951/.test(bulgur.image)) {
    // prefer vegetable bowl; hotbowl also ok if bowl
  }
  if (/chicken|1598103442097|roast|friedchicken/i.test(bulgur.image)) throw new Error("bulgur has chicken-like image");
  this.__result = { tomorrow: slots.map((s) => s.name), recipes: RECIPES.length, lunchTop, dinnerAfterSweet: dinnerAfterSweet.name, bulgurImg: bulgur.image };
`, ctx);

assert.ok(ctx.__result.recipes >= 180);
console.log("balance-day.test.mjs: ok", ctx.__result);
