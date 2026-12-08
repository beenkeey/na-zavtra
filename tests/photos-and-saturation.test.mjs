import fs from "fs";
import vm from "vm";
import assert from "assert";

const stub = `
const document={addEventListener(){},getElementById:()=>({innerHTML:"",classList:{add(){},remove(){},toggle(){}},dataset:{}})};
const localStorage={s:{},getItem(k){return this.s[k]||null},setItem(k,v){this.s[k]=v}};
const history={replaceState(){}}; const location={hash:""}; const confirm=()=>true; const window={addEventListener(){}};
`;
const ctx = {};
vm.createContext(ctx);
vm.runInContext(stub + fs.readFileSync("js/recipes.js", "utf8") + "\n" + fs.readFileSync("js/app.js", "utf8"), ctx);

vm.runInContext(`
RECIPES.forEach(buildStems);
const kefir = recipeById("kefir-smoothie-bowl");
const turkey = recipeById("turkey-soup");
const bake = recipeById("vegetable-pasta-bake");
if (!/1517673132405|oatmeal|овсян/i.test(kefir.image) && !kefir.image.includes("1517673132405")) throw new Error("kefir image still bad: " + kefir.image);
if (!kefir.image.includes("1517673132405")) throw new Error("kefir should use oatmeal photo");
if (!turkey.image.includes("1547592166")) throw new Error("turkey soup should use soup photo");
if (!bake.image.includes("1551183053")) throw new Error("pasta bake should use lasagne photo");
if (/нарежьте порционными/.test(bake.steps[0])) throw new Error("bake steps still nonsense");

state = defaultState();
const today = startOfDay(new Date());
const past = iso(addDays(today, -2));
state.days[past] = emptyDay();
state.days[past].lunch = { recipeId: "draniki", status: "cooked", pinned: true, note: "" };
const pen = recentFamilyPenalty(recipeById("podzharka"), iso(addDays(today, 1)));
if (pen > -40) throw new Error("fried potato penalty too weak: " + pen);
refreshPlan();
const key = iso(addDays(today, 1));
const ids = SLOTS.map((s) => state.days[key][s].recipeId);
const fried = ids.filter((id) => recipeFamilies(recipeById(id)).includes("fried-potato"));
if (fried.length) throw new Error("fried potato still planned after draniki: " + fried.join(","));
this.ok = { kefir: kefir.image.slice(-40), turkey: turkey.image.slice(-40), bake: bake.image.slice(-40), pen, tomorrow: ids.map((id) => recipeById(id).name) };
`, ctx);

assert.ok(ctx.ok);
console.log("photos-and-saturation.test.mjs: ok", ctx.ok);
