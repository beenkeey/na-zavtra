const KEY = "na-zavtra-v2";
const KEY_V1 = "na-zavtra-v1";
const SLOTS = ["breakfast", "lunch", "dinner"];
const SLOT_LABEL = { breakfast: "Завтрак", lunch: "Обед", dinner: "Ужин" };
const SLOT_SHORT = { breakfast: "завтр.", lunch: "обед", dinner: "ужин" };
const SLOT_MEAL = { breakfast: "завтрак", lunch: "обед", dinner: "ужин" };
const PROTEIN_TAGS = ["курица", "говядина", "свинина", "фарш", "индейка", "рыба"];
const VIEWS = ["tomorrow", "pantry", "wishes", "month", "history"];
const MONTHS_GEN = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const MONTHS_NOM = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const WEEK_FULL = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
const WEEK_SHORT = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];
const CHIPS = [
  { id: "быстрое", label: "Быстрое" },
  { id: "лёгкое", label: "Лёгкое" },
  { id: "сытное", label: "Сытное" },
  { id: "суп", label: "Суп" },
  { id: "салат", label: "Салат" },
  { id: "сладкое", label: "Сладкое" },
  { id: "без мяса", label: "Без мяса" },
  { id: "без рыбы", label: "Без рыбы" },
  { id: "завтрак", label: "Завтрак" },
  { id: "обед", label: "Обед" },
  { id: "ужин", label: "Ужин" }
];
const PRESET_GROUPS = [
  { title: "Мясо и рыба", items: ["курица", "индейка", "говядина", "свинина", "фарш", "рыба", "бекон", "колбаса"] },
  { title: "Молочное и яйца", items: ["яйца", "молоко", "кефир", "сметана", "творог", "сыр", "масло сливочное"] },
  { title: "Крупы и мучное", items: ["гречка", "рис", "макароны", "овсянка", "перловка", "пшено", "булгур", "чечевица", "нут", "фасоль", "мука", "хлеб", "лаваш"] },
  { title: "Овощи", items: ["картофель", "лук", "морковь", "свекла", "капуста", "помидоры", "огурцы", "перец", "кабачок", "баклажан", "тыква", "чеснок", "грибы", "кукуруза", "шпинат", "салат", "зелень", "имбирь"] },
  { title: "Соусы и база", items: ["растительное масло", "томатная паста", "соевый соус", "майонез"] },
  { title: "Ещё", items: ["лимон", "ягоды", "горошек", "мёд", "орехи"] }
];
const PRESET_SET = new Set(PRESET_GROUPS.flatMap((group) => group.items));
const STOP = new Set(["хочу", "что", "нибудь", "чтонибудь", "можно", "чтобы", "было", "завтра", "поесть", "еда", "блюдо", "чего", "просто", "очень", "какое", "какая", "какой", "мне", "ещё", "еще", "надо", "нужно", "давай", "пожалуйста", "именно", "только", "или", "при", "для", "это", "этот", "эта", "эти", "вот", "как", "так", "уже", "буду", "будет", "хочется", "хотел", "хотела", "тоже", "меня", "себя", "сегодня", "дома", "есть", "нет", "из", "над", "под", "про", "все", "всё", "мой", "моя", "мое", "моё", "чтоб", "либо", "нормальное", "вкусное", "вкусный", "вкусная"]);

let state;
let openDate = null;
let sheetSlot = "lunch";
let replanTimer = 0;

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function norm(value) {
  return String(value ?? "").toLowerCase().replace(/ё/g, "е").trim();
}

function stem(word) {
  let w = norm(word).replace(/ь/g, "");
  for (let i = 0; i < 2; i += 1) {
    const next = w.replace(/(иями|ами|ями|ого|ому|ыми|ими|ая|яя|ое|ее|ые|ие|ую|юю|ый|ий|ой|ых|их|ах|ях|ам|ям|ом|ем|у|ю|а|я|ы|и|е|о)$/u, "");
    if (next.length < 3 || next === w) break;
    w = next;
  }
  return w;
}

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function cap(value) {
  const text = String(value || "");
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

function plural(n, one, few, many) {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
  return many;
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, count) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + count);
  return next;
}

function iso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseISO(value) {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatLong(date) {
  return `${date.getDate()} ${MONTHS_GEN[date.getMonth()]}, ${WEEK_FULL[date.getDay()]}`;
}

function formatShort(date) {
  return `${date.getDate()} ${MONTHS_GEN[date.getMonth()]}`;
}

function formatMinutes(minutes) {
  if (minutes >= 120) return "до 2 часов";
  if (minutes === 60) return "до часа";
  return `до ${minutes} мин`;
}

function weekdayMon(date) {
  return WEEK_SHORT[(date.getDay() + 6) % 7];
}

function kindClass(kind) {
  return { суп: "soup", горячее: "hot", салат: "salad", завтрак: "breakfast" }[kind] || "hot";
}

function recipeById(id) {
  return RECIPES.find((recipe) => recipe.id === id) || null;
}

function defaultSlotEntry() {
  return { recipeId: null, status: "planned", pinned: false, note: "" };
}

function emptyDay() {
  return Object.fromEntries(SLOTS.map((slot) => [slot, defaultSlotEntry()]));
}

function isLegacyDay(day) {
  return Boolean(day && typeof day === "object" && "recipeId" in day && !SLOTS.some((slot) => day[slot]));
}

function normalizeSlotEntry(raw) {
  const base = defaultSlotEntry();
  if (!raw || typeof raw !== "object") return base;
  base.recipeId = typeof raw.recipeId === "string" && recipeById(raw.recipeId) ? raw.recipeId : null;
  base.status = raw.status === "cooked" || raw.status === "skipped" ? raw.status : "planned";
  base.pinned = Boolean(raw.pinned);
  base.note = typeof raw.note === "string" ? raw.note.slice(0, 80) : "";
  return base;
}

function normalizeDay(day) {
  if (!day || typeof day !== "object") return emptyDay();
  if (isLegacyDay(day)) {
    const next = emptyDay();
    next.lunch = normalizeSlotEntry(day);
    return next;
  }
  const next = emptyDay();
  SLOTS.forEach((slot) => {
    next[slot] = normalizeSlotEntry(day[slot]);
  });
  return next;
}

function defaultState() {
  const now = new Date();
  return {
    pantry: [],
    wishText: "",
    chips: [],
    maxMinutes: 120,
    days: {},
    dayRoll: {},
    avoid: [],
    view: "tomorrow",
    year: now.getFullYear(),
    month: now.getMonth(),
    shuffle: 0,
    focusSlot: "lunch"
  };
}

function clampMinutes(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 120;
  return Math.min(120, Math.max(15, Math.round(n / 5) * 5));
}

function rollToken(dateKey, slot) {
  return `${dateKey}:${slot}`;
}

function mergeRawV1(base, v1) {
  if (!v1 || typeof v1 !== "object") return base;
  if (!Object.keys(base.days || {}).length && v1.days && typeof v1.days === "object") {
    base.days = v1.days;
  }
  if (!base.pantry.length && Array.isArray(v1.pantry)) base.pantry = v1.pantry;
  if (!base.wishText && typeof v1.wishText === "string") base.wishText = v1.wishText;
  if (!base.chips.length && Array.isArray(v1.chips)) base.chips = v1.chips;
  if (!base.avoid.length && Array.isArray(v1.avoid)) base.avoid = v1.avoid;
  if (base.shuffle === 0 && Number.isInteger(v1.shuffle)) base.shuffle = v1.shuffle;
  if (base.maxMinutes === 120 && v1.maxMinutes != null) base.maxMinutes = clampMinutes(v1.maxMinutes);
  return base;
}

function load() {
  const base = defaultState();
  try {
    let raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!raw || typeof raw !== "object") raw = {};
    const v1 = JSON.parse(localStorage.getItem(KEY_V1) || "null");
    raw = mergeRawV1({ ...raw }, v1);
    base.pantry = Array.isArray(raw.pantry) ? raw.pantry.filter((item) => typeof item === "string").slice(0, 80) : [];
    base.wishText = typeof raw.wishText === "string" ? raw.wishText.slice(0, 500) : "";
    base.chips = Array.isArray(raw.chips) ? raw.chips.filter((item) => CHIPS.some((chip) => chip.id === item)) : [];
    base.maxMinutes = clampMinutes(raw.maxMinutes);
    const days = raw.days && typeof raw.days === "object" ? raw.days : {};
    base.days = Object.fromEntries(Object.entries(days).map(([key, day]) => [key, normalizeDay(day)]));
    base.dayRoll = raw.dayRoll && typeof raw.dayRoll === "object" ? raw.dayRoll : {};
    base.avoid = Array.isArray(raw.avoid) ? raw.avoid.filter((item) => typeof item === "string") : [];
    base.view = raw.view === "chart" ? "history" : (VIEWS.includes(raw.view) ? raw.view : "tomorrow");
    base.year = Number.isInteger(raw.year) ? raw.year : base.year;
    base.month = Number.isInteger(raw.month) && raw.month >= 0 && raw.month <= 11 ? raw.month : base.month;
    base.shuffle = Number.isInteger(raw.shuffle) ? raw.shuffle : 0;
    base.focusSlot = SLOTS.includes(raw.focusSlot) ? raw.focusSlot : "lunch";
    return base;
  } catch (error) {
    return defaultState();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (error) {
    /* меню останется до обновления страницы */
  }
}

function dayEntry(dateKey, slot) {
  const day = state.days[dateKey];
  if (!day) return null;
  return day[slot] || null;
}

function slotRecipe(dateKey, slot) {
  const entry = dayEntry(dateKey, slot);
  return entry && recipeById(entry.recipeId);
}

function ensureDay(dateKey) {
  if (!state.days[dateKey]) state.days[dateKey] = emptyDay();
  return state.days[dateKey];
}

function buildStems(recipe) {
  const extra = [];
  if (recipe.meat) extra.push("мясо мясное");
  if (recipe.fish) extra.push("рыба рыбное");
  if (recipe.sweet) extra.push("сладкое десерт");
  if (!recipe.meat && !recipe.fish) extra.push("вегетарианское овощное");
  const raw = [
    recipe.name,
    recipe.kind,
    recipe.words || "",
    ...(recipe.meals || []),
    ...recipe.ingredients.map((item) => item.name),
    ...extra
  ].join(" ");
  const stems = new Set();
  norm(raw).split(/[^a-zа-яё0-9]+/i).forEach((token) => {
    if (token.length < 3 || STOP.has(token)) return;
    const next = stem(token);
    if (next.length >= 3) stems.add(next);
  });
  recipe.stems = stems;
}

function sameFood(a, b) {
  const left = norm(a);
  const right = norm(b);
  if (!left || !right) return false;
  if (left === right) return true;
  const [shorter, longer] = left.length < right.length ? [left, right] : [right, left];
  return shorter.length >= 3 && longer.includes(shorter);
}

function pantryHas(name) {
  return state.pantry.some((item) => sameFood(item, name));
}

function parseWish(text) {
  const include = [];
  const exclude = [];
  String(text || "").split(/[,.;\n]+/).forEach((part) => {
    const clean = norm(part);
    if (!clean) return;
    const match = clean.match(/^(не хочу|не надо|не будет|кроме|без|не)\s+(.+)$/);
    const bucket = match ? exclude : include;
    const raw = match ? match[2] : clean.replace(/^(хочу|можно|давай|пусть будет)\s+/, "");
    raw.split(/[^a-zа-яё0-9]+/i).forEach((token) => {
      const word = norm(token);
      if (word.length < 3 || STOP.has(word)) return;
      bucket.push(word);
    });
  });
  return { include, exclude };
}

function matchesToken(recipe, token) {
  const needle = stem(token);
  if (needle.length < 3) return false;
  for (const word of recipe.stems) {
    if (word === needle) return true;
    if (needle.length >= 4 && (word.startsWith(needle) || needle.startsWith(word))) return true;
  }
  return false;
}

function isBreakfastOnly(recipe) {
  const meals = recipe.meals || [];
  return meals.length > 0 && meals.every((meal) => meal === "завтрак");
}

function recipeProtein(recipe) {
  if (!recipe) return null;
  const hay = norm(`${recipe.words || ""} ${recipe.name} ${recipe.ingredients.map((item) => item.name).join(" ")}`);
  for (const tag of PROTEIN_TAGS) {
    if (hay.includes(tag)) return tag;
  }
  if (recipe.fish) return "рыба";
  return null;
}

function recipeHay(recipe) {
  return norm(`${recipe.id} ${recipe.name} ${recipe.words || ""} ${recipe.kind} ${recipe.ingredients.map((item) => item.name).join(" ")}`);
}

function recipeFamilies(recipe) {
  if (!recipe) return [];
  const hay = recipeHay(recipe);
  const families = new Set();
  if (recipe.kind === "суп" || /борщ|щи|уха|солян|харчо|рассольник|окрош|суп|бульон|похлеб/.test(hay)) families.add("soup");
  if (recipe.kind === "салат" || /салат|винегрет|капрез|шуб|мимоз|оливье/.test(hay)) families.add("salad");
  if (/паста|макар|спагет|лапш|карбонар|болоньез|песто|лазань/.test(hay)) families.add("pasta");
  if (/картоф|драник|пюре/.test(hay)) families.add("potato");
  if ((/жарен|поджар|драник|фри|румян/.test(hay) && /картоф/.test(hay)) || /драник|поджарк/.test(hay)) families.add("fried-potato");
  if (/рис|плов|булгур|гречк|перлов|пшен|каша/.test(hay)) families.add("grain");
  if (/пельмен|вареник|dumpling/.test(hay)) families.add("dumplings");
  if (/блины|блинчик|сырник|оладь/.test(hay)) families.add("pancakes");
  if (recipe.sweet || /сладк|мёд|ягод.*каш|творожн.*запекан/.test(hay)) families.add("sweet");
  if (/куриц|индейк/.test(hay)) families.add("poultry");
  if (/говяд|свин|фарш|бекон|колбас/.test(hay)) families.add("red-meat");
  if (/рыб|лосос|селед|тунец/.test(hay) || recipe.fish) families.add("fish");
  if (/яиц|омлет|яичниц|шакшук/.test(hay)) families.add("eggs");
  if (/пицц|бургер|шаурм|хот-дог/.test(hay)) families.add("fast-comfort");
  return [...families];
}

const FAMILY_PENALTY = {
  "fried-potato": 95,
  potato: 55,
  pasta: 45,
  soup: 40,
  sweet: 50,
  pancakes: 55,
  dumplings: 50,
  poultry: 35,
  "red-meat": 35,
  fish: 35,
  grain: 28,
  salad: 25,
  eggs: 30,
  "fast-comfort": 45
};

function recipesAroundDate(dateKey, daysBack = 5, daysForward = 1) {
  const date = parseISO(dateKey);
  const list = [];
  for (let i = -daysBack; i <= daysForward; i += 1) {
    if (!i) continue;
    const day = state.days[iso(addDays(date, i))];
    if (!day) continue;
    SLOTS.forEach((slot) => {
      const recipe = recipeById(day[slot]?.recipeId);
      if (recipe) list.push({ recipe, daysAway: Math.abs(i), status: day[slot]?.status || "planned" });
    });
  }
  return list;
}

function recentFamilyPenalty(recipe, dateKey) {
  const recent = recipesAroundDate(dateKey, 5, 1);
  if (!recent.length) return 0;
  const families = recipeFamilies(recipe);
  if (!families.length) return 0;
  let penalty = 0;
  recent.forEach(({ recipe: other, daysAway, status }) => {
    const shared = recipeFamilies(other).filter((family) => families.includes(family));
    shared.forEach((family) => {
      const base = FAMILY_PENALTY[family] || 20;
      const closeness = daysAway <= 2 ? 1 : daysAway <= 3 ? 0.75 : 0.5;
      const cookedBoost = status === "cooked" ? 1.25 : 1;
      penalty -= base * closeness * cookedBoost;
    });
  });
  return penalty;
}

function balanceAdjust(recipe, slot, otherRecipes) {
  let adj = 0;
  const others = (otherRecipes || []).filter(Boolean);
  const mealTag = SLOT_MEAL[slot];

  if (others.some((item) => item.id === recipe.id)) adj -= 200;
  if (others.some((item) => item.sweet) && recipe.sweet) adj -= 85;

  if (others.some((item) => item.kind === recipe.kind)) adj -= 36;

  const protein = recipeProtein(recipe);
  if (protein && others.some((item) => recipeProtein(item) === protein)) adj -= 48;

  const myFamilies = recipeFamilies(recipe);
  others.forEach((item) => {
    recipeFamilies(item).forEach((family) => {
      if (!myFamilies.includes(family)) return;
      adj -= (FAMILY_PENALTY[family] || 20) * 0.85;
    });
  });

  if (slot === "breakfast") {
    if (recipe.meals.includes("завтрак") || recipe.kind === "завтрак") adj += 22;
    else adj -= 14;
  } else if (isBreakfastOnly(recipe) && (recipe.sweet || recipe.kind === "завтрак")) {
    adj -= 78;
  } else {
    if (recipe.meals.includes(mealTag)) adj += 14;
    else if (recipe.meals.length && !recipe.meals.includes(mealTag)) adj -= 8;
  }

  const heavySibling = others.some((item) => item.calories >= 550);
  if (heavySibling) {
    if (recipe.calories >= 550) adj -= 28;
    if (recipe.calories <= 420) adj += 16;
  }
  return adj;
}

function scoreRecipe(recipe) {
  let score = 10;
  const chips = new Set(state.chips);
  const { include, exclude } = parseWish(state.wishText);
  exclude.forEach((token) => {
    if (matchesToken(recipe, token)) score -= 100;
  });
  let hits = 0;
  include.forEach((token) => {
    if (matchesToken(recipe, token)) {
      score += 16;
      hits += 1;
    }
  });
  if (include.length && hits === 0) score -= 12;

  if (state.pantry.length) {
    const matched = recipe.ingredients.filter((item) => pantryHas(item.name));
    score += (matched.length / recipe.ingredients.length) * 55;
    score += matched.length * 4;
    if (!matched.length) score -= 18;
    if (pantryHas(recipe.ingredients[0].name)) score += 10;
  }

  if (chips.has("быстрое")) score += recipe.minutes <= 30 ? 22 : recipe.minutes <= 45 ? 6 : -14;
  if (chips.has("лёгкое")) score += recipe.calories <= 420 ? 16 : -8;
  if (chips.has("сытное")) score += recipe.calories >= 520 ? 16 : -4;
  if (chips.has("без мяса")) score += recipe.meat ? -70 : 8;
  if (chips.has("без рыбы") && recipe.fish) score -= 70;
  if (chips.has("суп")) score += recipe.kind === "суп" ? 26 : -8;
  if (chips.has("салат")) score += recipe.kind === "салат" ? 26 : -8;
  if (chips.has("сладкое")) score += recipe.sweet ? 26 : -8;
  if (chips.has("завтрак")) score += recipe.meals.includes("завтрак") ? 22 : -8;
  if (chips.has("обед")) score += recipe.meals.includes("обед") ? 18 : -5;
  if (chips.has("ужин")) score += recipe.meals.includes("ужин") ? 18 : -5;
  if (recipe.minutes > state.maxMinutes) score -= 25 + (recipe.minutes - state.maxMinutes) / 2;
  return score;
}

function rank(dateKey, slot, sameDayOthers) {
  const others = sameDayOthers || [];
  return RECIPES.map((recipe) => {
    const jitter = (hash(`${dateKey}:${slot}:${recipe.id}:${state.shuffle || 0}`) % 100) / 100 * 8;
    const score = scoreRecipe(recipe) + balanceAdjust(recipe, slot, others) + recentFamilyPenalty(recipe, dateKey) + jitter;
    return { recipe, score };
  }).sort((a, b) => b.score - a.score);
}

function choose(dateKey, slot, recentIds, sameDayIds) {
  const recent = new Set((recentIds || []).filter(Boolean));
  const avoid = new Set(state.avoid);
  const sameDayRecipes = (sameDayIds || []).map((id) => recipeById(id)).filter(Boolean);
  const ranked = rank(dateKey, slot, sameDayRecipes);
  const notAvoid = ranked.filter((item) => !avoid.has(item.recipe.id));
  const base = notAvoid.length ? notAvoid : ranked;
  const fresh = base.filter((item) => !recent.has(item.recipe.id));
  let source = fresh.length ? fresh : base;

  // жёстче убираем то же семейство на ближайшие дни (жареная картошка и т.п.)
  const saturated = source.filter((item) => recentFamilyPenalty(item.recipe, dateKey) > -55);
  if (saturated.length) source = saturated;

  const best = source[0] ? source[0].score : 0;
  let pool = source.filter((item) => best - item.score <= 5);
  if (!pool.length) pool = source.slice(0, 1);
  pool = pool.slice(0, 4);
  if (!pool.length) return RECIPES[0];
  const index = hash(`${dateKey}|${slot}|${state.dayRoll[rollToken(dateKey, slot)] || 0}`) % pool.length;
  return pool[index].recipe;
}

function collectDayIds(day) {
  if (!day) return [];
  return SLOTS.map((slot) => day[slot]?.recipeId).filter(Boolean);
}

function idsAround(dateValue, back) {
  const ids = [];
  const date = typeof dateValue === "string" ? parseISO(dateValue) : dateValue;
  for (let i = back; i >= 1; i -= 1) {
    ids.push(...collectDayIds(state.days[iso(addDays(date, -i))]));
  }
  return ids;
}

function forwardIds(dateValue, count) {
  const ids = [];
  const date = typeof dateValue === "string" ? parseISO(dateValue) : dateValue;
  for (let i = 1; i <= count; i += 1) {
    ids.push(...collectDayIds(state.days[iso(addDays(date, i))]));
  }
  return ids;
}

function nearbyIds(key, slot, assigned) {
  const ids = [];
  const date = parseISO(key);
  SLOTS.forEach((s) => {
    if (s === slot) return;
    const id = assigned[key]?.[s];
    if (id) ids.push(id);
  });
  for (let i = -8; i <= 8; i += 1) {
    if (!i) continue;
    const dayKey = iso(addDays(date, i));
    SLOTS.forEach((s) => {
      const id = assigned[dayKey]?.[s];
      if (id) ids.push(id);
    });
  }
  return ids;
}

function slotLocked(entry) {
  return Boolean(entry && entry.recipeId && recipeById(entry.recipeId) && (entry.pinned || entry.status === "cooked" || entry.status === "skipped"));
}

function planEnd() {
  const today = startOfDay(new Date());
  const nextEnd = new Date(today.getFullYear(), today.getMonth() + 2, 0);
  const viewedEnd = new Date(state.year, state.month + 1, 0);
  return viewedEnd > nextEnd ? viewedEnd : nextEnd;
}

function replan(fromDate, toDate) {
  const start = startOfDay(fromDate || new Date());
  const end = startOfDay(toDate || planEnd());
  if (end < start) {
    save();
    return;
  }
  const tomorrow = iso(addDays(startOfDay(new Date()), 1));
  const keys = [];
  for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) keys.push(iso(date));
  keys.sort((a, b) => {
    if (a === tomorrow) return -1;
    if (b === tomorrow) return 1;
    return a < b ? -1 : 1;
  });
  const assigned = {};
  keys.forEach((key) => {
    const day = normalizeDay(state.days[key]);
    state.days[key] = day;
    assigned[key] = {};
    SLOTS.forEach((slot) => {
      if (slotLocked(day[slot])) assigned[key][slot] = day[slot].recipeId;
    });
  });
  for (let i = 1; i <= 8; i += 1) {
    const pastKey = iso(addDays(start, -i));
    const pastDay = state.days[pastKey];
    if (!pastDay) continue;
    assigned[pastKey] = assigned[pastKey] || {};
    SLOTS.forEach((slot) => {
      const id = pastDay[slot]?.recipeId;
      if (id && recipeById(id)) assigned[pastKey][slot] = id;
    });
  }
  keys.forEach((key) => {
    const day = ensureDay(key);
    SLOTS.forEach((slot) => {
      const prev = day[slot];
      if (slotLocked(prev)) {
        assigned[key][slot] = prev.recipeId;
        return;
      }
      const sameDayIds = SLOTS.filter((s) => s !== slot).map((s) => assigned[key][s]).filter(Boolean);
      const recipe = choose(key, slot, nearbyIds(key, slot, assigned), sameDayIds);
      day[slot] = {
        recipeId: recipe.id,
        status: "planned",
        pinned: false,
        note: prev?.note || ""
      };
      assigned[key][slot] = recipe.id;
    });
  });
  save();
}

function refreshPlan() {
  replan(startOfDay(new Date()), planEnd());
}

function explain(recipe, slot) {
  const reasons = [];
  const { include } = parseWish(state.wishText);
  const got = recipe.ingredients.filter((item) => pantryHas(item.name));
  if (state.pantry.length && got.length) {
    const names = got.slice(0, 3).map((item) => item.name).join(", ");
    const extra = got.length > 3 ? ` и ещё ${got.length - 3}` : "";
    reasons.push(`дома есть ${names}${extra}`);
  } else if (!state.pantry.length) {
    reasons.push("кладовая пока пустая, это спокойный вариант на день");
  }
  const hits = include.filter((token) => matchesToken(recipe, token));
  if (hits.length) reasons.push(`к запросу «${hits.slice(0, 2).join(", ")}»`);
  if (slot === "breakfast" && (recipe.meals.includes("завтрак") || recipe.kind === "завтрак")) reasons.push("подходит на завтрак");
  if (slot && slot !== "breakfast" && recipe.meals.includes(SLOT_MEAL[slot])) reasons.push(`обычно едят на ${SLOT_MEAL[slot]}`);
  if (state.chips.includes("быстрое") && recipe.minutes <= 30) reasons.push("успеете быстро");
  if (state.chips.includes("лёгкое") && recipe.calories <= 420) reasons.push("лёгкая порция");
  if (state.chips.includes("сытное") && recipe.calories >= 520) reasons.push("сытно");
  if (state.chips.includes("без мяса") && !recipe.meat) reasons.push("без мяса");
  if (state.chips.includes("суп") && recipe.kind === "суп") reasons.push("это суп");
  if (recipe.minutes > state.maxMinutes) reasons.push(`дольше лимита: ${recipe.minutes} мин`);
  if (!reasons.length) reasons.push("чтобы ближайшие дни не повторялись");
  return reasons.slice(0, 3).join(" · ");
}

function wishPreview() {
  const { include, exclude } = parseWish(state.wishText);
  if (!include.length && !exclude.length) return "Напишите свободно — можно через запятую.";
  const bits = [];
  if (include.length) bits.push(`искать: ${include.join(", ")}`);
  if (exclude.length) bits.push(`убрать: ${exclude.join(", ")}`);
  return bits.join(" · ");
}

function badges(recipe) {
  const list = [...recipe.meals];
  if (recipe.minutes <= 30) list.push("быстрое");
  if (recipe.sweet) list.push("сладкое");
  if (!recipe.meat && !recipe.fish) list.push("без мяса");
  if (recipe.fish) list.push("рыба");
  return [...new Set(list)].slice(0, 4);
}

function photoHTML(recipe, className) {
  const eager = className && className.includes("hero");
  return `<div class="photo ${className || ""}" data-fallback="${esc(recipe.name)}"><img src="${recipe.image}" alt="${esc(recipe.name)}" decoding="async" loading="${eager ? "eager" : "lazy"}" referrerpolicy="no-referrer"></div>`;
}

function ingredientList(recipe) {
  return `<ul class="ings">${recipe.ingredients.map((item) => {
    const ok = pantryHas(item.name);
    return `<li class="${ok ? "ok" : "miss"}"><span>${esc(cap(item.name))}</span><em>${esc(item.amount)}</em></li>`;
  }).join("")}</ul>`;
}

function stepsBlock(recipe, open = false) {
  const tip = recipe.tips ? `<p class="cook-tip"><strong>Совет.</strong> ${esc(recipe.tips)}</p>` : "";
  return `<details class="steps"${open ? " open" : ""}><summary>Как готовить · ${recipe.steps.length} ${plural(recipe.steps.length, "шаг", "шага", "шагов")}</summary><ol>${recipe.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>${tip}</details>`;
}

function dayCalories(dateKey) {
  return SLOTS.reduce((sum, slot) => {
    const entry = dayEntry(dateKey, slot);
    if (!entry || entry.status === "skipped") return sum;
    const recipe = recipeById(entry.recipeId);
    return sum + (recipe?.calories || 0);
  }, 0);
}

function daySummaryNames(dateKey) {
  return SLOTS.map((slot) => {
    const recipe = slotRecipe(dateKey, slot);
    return recipe ? `${SLOT_SHORT[slot]} ${recipe.name}` : null;
  }).filter(Boolean);
}

function todayBand() {
  const today = startOfDay(new Date());
  const key = iso(today);
  const parts = SLOTS.map((slot) => {
    const entry = dayEntry(key, slot);
    const recipe = entry && recipeById(entry.recipeId);
    if (!recipe) return "";
    const label = SLOT_SHORT[slot];
    if (entry.status === "skipped") return `<span>${label}: без готовки</span>`;
    return `<span>${label}: ${esc(recipe.name)}</span>`;
  }).filter(Boolean).join("");
  if (!parts) return "";
  const allCooked = SLOTS.every((slot) => {
    const entry = dayEntry(key, slot);
    return !entry?.recipeId || entry.status === "cooked" || entry.status === "skipped";
  });
  return `<section class="today ${allCooked ? "cooked" : ""}"><div><span>Сегодня</span><div class="today-meals">${parts}</div></div><button type="button" data-action="open-day" data-date="${key}">Открыть</button></section>`;
}

function weekStrip() {
  const today = startOfDay(new Date());
  const cells = [];
  for (let i = 0; i < 7; i += 1) {
    const date = addDays(today, i);
    const key = iso(date);
    const names = daySummaryNames(key);
    const label = i === 0 ? "сегодня" : i === 1 ? "завтра" : weekdayMon(date);
    cells.push(`<button type="button" class="week-day ${i === 1 ? "is-tomorrow" : ""}" data-action="open-day" data-date="${key}"><span class="wd">${label}</span><span class="wn">${date.getDate()}</span><span class="wr">${names.length ? esc(names.join(" · ")) : "—"}</span></button>`);
  }
  return `<div class="week">${cells.join("")}</div>`;
}

function mealCard(dateKey, slot) {
  const entry = dayEntry(dateKey, slot);
  const recipe = entry && recipeById(entry.recipeId);
  const active = slot === state.focusSlot ? "is-focus" : "";
  const pinned = entry?.pinned ? "is-pinned" : "";
  const title = recipe ? esc(recipe.name) : "—";
  const meta = recipe ? `${recipe.calories} ккал` : "";
  return `<button type="button" class="meal-card ${active} ${pinned}" data-action="focus-slot" data-slot="${slot}"><span class="meal-slot">${esc(SLOT_LABEL[slot])}</span><strong>${title}</strong><span class="meal-meta">${meta}</span></button>`;
}

function tomorrowShopping(recipes) {
  const union = [];
  recipes.forEach((recipe) => {
    recipe.ingredients.forEach((item) => {
      if (!union.some((row) => sameFood(row.name, item.name))) union.push(item);
    });
  });
  const miss = union.filter((item) => !pantryHas(item.name));
  if (!state.pantry.length) return { text: "Кладовая пока пустая — ниже полный список продуктов.", ok: false };
  if (miss.length) return { text: `Докупить: ${miss.map((item) => item.name).join(", ")}`, ok: false };
  return { text: "Все основные продукты уже есть.", ok: true };
}

function renderTomorrow() {
  const date = addDays(startOfDay(new Date()), 1);
  const key = iso(date);
  ensureDay(key);
  const focus = SLOTS.includes(state.focusSlot) ? state.focusSlot : "lunch";
  const entry = dayEntry(key, focus);
  const recipe = entry && recipeById(entry.recipeId);
  const dayRecipes = SLOTS.map((slot) => slotRecipe(key, slot)).filter(Boolean);
  if (!recipe) return `<p>Не удалось собрать меню.</p>`;
  const pinned = Boolean(entry.pinned);
  const shopAll = tomorrowShopping(dayRecipes);
  const totalKcal = dayCalories(key);
  return `
    ${todayBand()}
    <p class="kicker">Завтра · ${esc(formatLong(date))}</p>
    <div class="meal-row">${SLOTS.map((slot) => mealCard(key, slot)).join("")}</div>
    <p class="hint day-kcal">≈ ${totalKcal} ккал за день (три приёма)</p>
    <section class="hero">
      ${photoHTML(recipe, "hero-photo")}
      <div>
        <p class="kicker">${esc(SLOT_LABEL[focus])}</p>
        <h1>${esc(recipe.name)}</h1>
        <p class="meta-line">${recipe.minutes} мин · ${recipe.calories} ккал · ${recipe.servings} ${plural(recipe.servings, "порция", "порции", "порций")}</p>
        <p class="desc">${esc(recipe.description)}</p>
        <p class="why">${esc(explain(recipe, focus))}</p>
        <div class="badges">${badges(recipe).map((badge) => `<span>${esc(badge)}</span>`).join("")}</div>
        <h3>Что нужно</h3>
        ${ingredientList(recipe)}
        <p class="shop-line ${shopAll.ok ? "ok-line" : ""}">${esc(shopAll.text)}</p>
        ${stepsBlock(recipe, true)}
        <div class="actions">
          <button type="button" class="primary ${pinned ? "is-set" : ""}" data-action="accept" data-slot="${focus}" ${pinned ? "disabled" : ""}>${pinned ? "Стоит в меню" : "Готовлю это"}</button>
          <button type="button" data-action="roll" data-slot="${focus}">Другое блюдо</button>
          <button type="button" class="ghost" data-action="avoid" data-slot="${focus}">Не предлагать</button>
        </div>
      </div>
    </section>
    <h2 class="section-title">Дальше по неделе</h2>
    ${weekStrip()}
  `;
}

function renderPantry() {
  const custom = state.pantry.filter((item) => !PRESET_SET.has(norm(item)));
  return `
    <section class="page">
      <p class="kicker">Продукты</p>
      <h1>Что есть дома</h1>
      <p class="lead">Отметьте, что уже куплено. Завтра и свободные дни месяца подстроятся сами. Приём, который вы закрепили, не меняется.</p>
      <div class="add-row">
        <input data-action="pantry-input" placeholder="Свой продукт или несколько через запятую" maxlength="80" autocomplete="off">
        <button type="button" class="primary" data-action="add-ingredient">Добавить</button>
      </div>
      ${PRESET_GROUPS.map((group) => `
        <h2 class="group-title">${group.title}</h2>
        <div class="presets">
          ${group.items.map((name) => `<button type="button" class="preset ${pantryHas(name) ? "on" : ""}" data-action="preset" data-name="${esc(name)}">${esc(cap(name))}</button>`).join("")}
        </div>
      `).join("")}
      ${custom.length ? `<h2 class="group-title">Свои</h2><div class="presets">${custom.map((name) => `<button type="button" class="preset on" data-action="remove-ingredient" data-name="${esc(name)}">${esc(cap(name))} ×</button>`).join("")}</div>` : ""}
    </section>
  `;
}

function renderWishes() {
  const avoid = state.avoid.map((id) => {
    const recipe = recipeById(id);
    return recipe ? `<button type="button" class="preset on" data-action="unavoid" data-id="${esc(id)}">${esc(recipe.name)} ×</button>` : "";
  }).join("");
  return `
    <section class="page">
      <p class="kicker">Пожелания</p>
      <h1>Как хочется поесть</h1>
      <p class="lead">Напишите своими словами. «Хочу суп, без рыбы» уберёт уху и поднимет остальные супы.</p>
      <textarea data-action="wish-text" rows="4" maxlength="500" placeholder="Например: хочу суп, без острого, что-нибудь сытное на ужин">${esc(state.wishText)}</textarea>
      <p class="hint" id="wish-preview">${esc(wishPreview())}</p>
      <h2 class="group-title">Быстрые отметки</h2>
      <div class="presets">
        ${CHIPS.map((chip) => `<button type="button" class="preset ${state.chips.includes(chip.id) ? "on" : ""}" data-action="chip" data-chip="${esc(chip.id)}">${esc(chip.label)}</button>`).join("")}
      </div>
      <h2 class="group-title">Сколько есть времени</h2>
      <div class="slider-row">
        <input type="range" min="15" max="120" step="5" value="${state.maxMinutes}" data-action="minutes" aria-label="Максимум минут на готовку">
        <span id="minutes-label">${esc(formatMinutes(state.maxMinutes))}</span>
      </div>
      ${avoid ? `<h2 class="group-title">Не предлагать</h2><div class="presets">${avoid}</div>` : ""}
      <p class="reset-row"><button type="button" class="ghost" data-action="reset">Сбросить всё</button></p>
    </section>
  `;
}

function monthSwitcher() {
  return `
    <div class="month-head">
      <button type="button" class="icon-btn" data-action="prev-month" aria-label="Предыдущий месяц">←</button>
      <h2>${MONTHS_NOM[state.month]} ${state.year}</h2>
      <button type="button" class="icon-btn" data-action="next-month" aria-label="Следующий месяц">→</button>
    </div>
  `;
}

function shoppingList(from, daysCount) {
  const map = new Map();
  for (let i = 0; i < daysCount; i += 1) {
    const key = iso(addDays(from, i));
    const day = state.days[key];
    if (!day) continue;
    SLOTS.forEach((slot) => {
      const entry = day[slot];
      if (!entry || entry.status === "skipped") return;
      const recipe = recipeById(entry.recipeId);
      if (!recipe) return;
      recipe.ingredients.forEach((item) => {
        if (pantryHas(item.name)) return;
        const id = norm(item.name);
        if (!map.has(id)) map.set(id, { name: item.name, count: 0 });
        map.get(id).count += 1;
      });
    });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ru"));
}

function dayStatus(dateKey) {
  const day = state.days[dateKey];
  if (!day) return "";
  const entries = SLOTS.map((slot) => day[slot]).filter((entry) => entry?.recipeId);
  if (!entries.length) return "";
  if (entries.every((entry) => entry.status === "cooked")) return "cooked";
  if (entries.every((entry) => entry.status === "skipped")) return "skipped";
  if (entries.some((entry) => entry.status === "planned" || entry.status === "cooked")) return "planned";
  return "planned";
}

function renderMonth() {
  const first = new Date(state.year, state.month, 1);
  const count = new Date(state.year, state.month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const todayKey = iso(startOfDay(new Date()));
  const tomorrowKey = iso(addDays(new Date(), 1));
  let cells = "";
  for (let i = 0; i < lead; i += 1) cells += `<div class="cal-empty"></div>`;
  for (let day = 1; day <= count; day += 1) {
    const date = new Date(state.year, state.month, day);
    const key = iso(date);
    const status = dayStatus(key);
    const classes = ["cal-day"];
    if (key === todayKey) classes.push("is-today");
    if (key === tomorrowKey) classes.push("is-tomorrow");
    if (status) classes.push(status);
    const lines = SLOTS.map((slot) => {
      const recipe = slotRecipe(key, slot);
      if (!recipe) return `<span class="dish-line muted">—</span>`;
      return `<span class="dish-line kind-${kindClass(recipe.kind)}"><em>${esc(SLOT_SHORT[slot])}</em> ${esc(recipe.name)}</span>`;
    }).join("");
    const dot = status === "cooked" ? "cooked" : status === "skipped" ? "skipped" : status === "planned" ? "planned" : "";
    cells += `<button type="button" class="${classes.join(" ")}" data-action="open-day" data-date="${key}"><span class="num">${day}</span><span class="dish-lines">${lines}</span>${dot ? `<i class="dot ${dot}"></i>` : ""}</button>`;
  }
  const shop = shoppingList(startOfDay(new Date()), 7);
  const shopTitle = state.pantry.length ? "Докупить на 7 дней" : "Если покупать всё на 7 дней";
  const shopHtml = shop.length
    ? `<ul class="shop-list">${shop.slice(0, 18).map((item) => `<li><span>${esc(cap(item.name))}</span><em>на ${item.count} ${plural(item.count, "день", "дня", "дней")}</em></li>`).join("")}</ul>${shop.length > 18 ? `<p class="hint">И ещё ${shop.length - 18}.</p>` : ""}`
    : `<p class="hint">На неделю всё основное уже есть дома.</p>`;
  return `
    <section class="page">
      <div class="page-row">
        ${monthSwitcher()}
        <button type="button" class="text-btn" data-action="rebuild">Собрать заново</button>
      </div>
      <p class="hint">Нажмите на день — три приёма пищи. Точка цвета: терракотовая — впереди, зелёная — уже было.</p>
      <div class="cal-head">${WEEK_SHORT.map((day) => `<span>${day}</span>`).join("")}</div>
      <div class="cal">${cells}</div>
      <h2 class="section-title">${shopTitle}</h2>
      ${shopHtml}
    </section>
  `;
}

function monthValues() {
  const count = new Date(state.year, state.month + 1, 0).getDate();
  const todayKey = iso(startOfDay(new Date()));
  const values = [];
  for (let day = 1; day <= count; day += 1) {
    const date = new Date(state.year, state.month, day);
    const key = iso(date);
    const calories = dayCalories(key);
    const dayState = state.days[key];
    let status = "empty";
    if (dayState && SLOTS.some((slot) => dayState[slot]?.recipeId)) {
      const statuses = SLOTS.map((slot) => dayState[slot]).filter((entry) => entry?.recipeId).map((entry) => entry.status);
      if (statuses.length && statuses.every((s) => s === "cooked")) status = "cooked";
      else if (statuses.length && statuses.every((s) => s === "skipped")) status = "skipped";
      else if (key < todayKey) status = "unmarked";
      else status = "planned";
    }
    values.push({
      day,
      date,
      key,
      status,
      calories: status !== "skipped" && status !== "empty" ? calories : 0,
      names: daySummaryNames(key).join(" · ")
    });
  }
  return values;
}

function renderChartSvg(values) {
  const width = 720;
  const height = 220;
  const padL = 28;
  const padB = 24;
  const padT = 12;
  const innerW = width - padL - 8;
  const innerH = height - padB - padT;
  const max = Math.max(2400, ...values.map((item) => item.calories));
  const gap = 3;
  const barW = (innerW - gap * (values.length - 1)) / values.length;
  const fills = {
    cooked: "#2f5d45",
    planned: "#b5522a",
    unmarked: "#d9c7a6",
    skipped: "#e4d9cc",
    empty: "#efe7dc"
  };
  const parts = values.map((item, index) => {
    const barH = item.calories ? Math.max(6, (item.calories / max) * innerH) : 3;
    const x = padL + index * (barW + gap);
    const y = padT + innerH - barH;
    const label = item.names ? `${item.day}. ${item.names}` : `${item.day}. пусто`;
    const text = item.day % 2 === 1
      ? `<text x="${(x + barW / 2).toFixed(1)}" y="${height - 6}" text-anchor="middle">${item.day}</text>`
      : "";
    return `<g data-action="open-day" data-date="${item.key}"><rect class="bar" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(barW, 1).toFixed(1)}" height="${barH.toFixed(1)}" rx="3" fill="${fills[item.status]}"><title>${esc(label)}</title></rect>${text}</g>`;
  });
  return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Калории по дням (сумма трёх приёмов)">${parts.join("")}</svg>`;
}

function dayRow(item) {
  return `<button type="button" class="day-row" data-action="open-day" data-date="${item.key}"><span class="when">${item.date.getDate()} ${MONTHS_GEN[item.date.getMonth()]}</span><span class="what">${esc(item.names || "—")}</span><span class="kcal">${item.calories} ккал</span></button>`;
}

function allCookedEntries() {
  const list = [];
  Object.entries(state.days).forEach(([key, day]) => {
    SLOTS.forEach((slot) => {
      const entry = day[slot];
      if (entry?.status === "cooked" && recipeById(entry.recipeId)) {
        list.push({
          key,
          slot,
          date: parseISO(key),
          recipe: recipeById(entry.recipeId),
          note: entry.note || ""
        });
      }
    });
  });
  return list.sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : SLOT_LABEL[a.slot].localeCompare(SLOT_LABEL[b.slot], "ru")));
}

function unmarkedPastSlots(limit = 12) {
  const today = startOfDay(new Date());
  const list = [];
  for (let i = 0; i < 45 && list.length < limit; i += 1) {
    const date = addDays(today, -i);
    const key = iso(date);
    const day = state.days[key];
    if (!day) continue;
    SLOTS.forEach((slot) => {
      if (list.length >= limit) return;
      const entry = day[slot];
      if (!entry?.recipeId || entry.status === "cooked" || entry.status === "skipped") return;
      const recipe = recipeById(entry.recipeId);
      if (!recipe) return;
      list.push({ key, slot, date, recipe });
    });
  }
  return list;
}

function recipeOptions(selectedId) {
  return [...RECIPES]
    .sort((a, b) => a.name.localeCompare(b.name, "ru"))
    .map((recipe) => `<option value="${esc(recipe.id)}" ${recipe.id === selectedId ? "selected" : ""}>${esc(recipe.name)}</option>`)
    .join("");
}

function slotOptions(selected) {
  return SLOTS.map((slot) => `<option value="${slot}" ${slot === selected ? "selected" : ""}>${esc(SLOT_LABEL[slot])}</option>`).join("");
}

function historyCard(item) {
  return `
    <article class="history-card">
      ${photoHTML(item.recipe, "mini")}
      <div>
        <p class="when">${esc(formatLong(item.date))} · ${esc(SLOT_LABEL[item.slot])}</p>
        <strong>${esc(item.recipe.name)}</strong>
        <p class="meta-line">${item.recipe.minutes} мин · ${item.recipe.calories} ккал${item.note ? ` · ${esc(item.note)}` : ""}</p>
      </div>
      <div class="history-actions">
        <button type="button" data-action="open-day" data-date="${item.key}">Открыть</button>
        <button type="button" class="ghost" data-action="uncook" data-date="${item.key}" data-slot="${item.slot}">Убрать</button>
      </div>
    </article>
  `;
}

function renderHistory() {
  const values = monthValues();
  const todayKey = iso(startOfDay(new Date()));
  const cookedMonth = values.filter((item) => item.status === "cooked");
  const planned = values.filter((item) => item.status === "planned" && item.key > todayKey);
  const known = values.filter((item) => item.calories > 0 && item.status !== "skipped" && item.status !== "empty");
  const avgMinutes = (() => {
    let total = 0;
    let count = 0;
    values.forEach((item) => {
      const day = state.days[item.key];
      if (!day) return;
      SLOTS.forEach((slot) => {
        const entry = day[slot];
        if (!entry?.recipeId || entry.status === "skipped") return;
        const recipe = recipeById(entry.recipeId);
        if (!recipe) return;
        total += recipe.minutes;
        count += 1;
      });
    });
    return count ? Math.round(total / count) : 0;
  })();
  const cookedAll = allCookedEntries();
  const pending = unmarkedPastSlots(10);
  const defaultRecipe = slotRecipe(todayKey, state.focusSlot)?.id || slotRecipe(todayKey, "lunch")?.id || RECIPES[0].id;
  const kinds = [
    ["суп", "#21556e"],
    ["горячее", "#b5522a"],
    ["салат", "#2f5d45"],
    ["завтрак", "#c4922a"]
  ];
  const kindCounts = kinds.map(([name, color]) => ({
    name,
    color,
    count: cookedAll.filter((item) => item.recipe.kind === name).length
  })).filter((item) => item.count);
  const kindTotal = kindCounts.reduce((sum, item) => sum + item.count, 0) || 1;
  return `
    <section class="page">
      <p class="kicker">Уже ели</p>
      <h1>Что уже было на столе</h1>
      <p class="lead">Записывайте приём пищи отдельно: завтрак, обед или ужин. Меню на будущее подстроится.</p>
      <form class="log-form" data-action="log-form">
        <label>Дата
          <input type="date" name="date" data-action="log-date" value="${todayKey}" max="${todayKey}" required>
        </label>
        <label>Приём
          <select name="slot" data-action="log-slot" required>${slotOptions(state.focusSlot)}</select>
        </label>
        <label>Блюдо
          <select name="recipe" data-action="log-recipe" required>${recipeOptions(defaultRecipe)}</select>
        </label>
        <label class="wide">Заметка <span class="optional">необязательно</span>
          <input type="text" name="note" data-action="log-note" maxlength="80" placeholder="Например: в гостях, полпорции">
        </label>
        <button type="submit" class="primary">Добавить в «уже ели»</button>
      </form>
      ${pending.length ? `
        <h2 class="section-title">Ещё не отмечено</h2>
        <p class="hint">Слоты с меню, но без отметки.</p>
        <div class="pending-list">
          ${pending.map((item) => `
            <div class="pending-row">
              <div>
                <strong>${esc(formatShort(item.date))} · ${esc(SLOT_LABEL[item.slot])}</strong>
                <span>${esc(item.recipe.name)}</span>
              </div>
              <button type="button" class="primary" data-action="cook" data-date="${item.key}" data-slot="${item.slot}">Уже съели</button>
              <button type="button" data-action="skip" data-date="${item.key}" data-slot="${item.slot}">Не готовил</button>
            </div>
          `).join("")}
        </div>
      ` : ""}
      <h2 class="section-title">История</h2>
      ${cookedAll.length
        ? `<div class="history-list">${cookedAll.slice(0, 40).map(historyCard).join("")}</div>${cookedAll.length > 40 ? `<p class="hint">Показаны последние 40 записей из ${cookedAll.length}.</p>` : ""}`
        : `<p class="hint">Пока пусто. Добавьте приём формой выше или на экране «Завтра».</p>`}
      <div class="page-row" style="margin-top:28px">${monthSwitcher()}</div>
      <p class="lead">График месяца: сумма калорий за день (три приёма).</p>
      <div class="stats">
        <div class="stat"><b>${cookedAll.length}</b><span>${plural(cookedAll.length, "запись", "записи", "записей")}</span></div>
        <div class="stat"><b>${cookedMonth.length}</b><span>${plural(cookedMonth.length, "день отмечен", "дня отмечено", "дней отмечено")}</span></div>
        <div class="stat"><b>${avgMinutes || "—"}</b><span>${avgMinutes ? "минут в среднем" : "пока нет меню"}</span></div>
      </div>
      <div class="chart-card">${renderChartSvg(values)}</div>
      <div class="legend">
        <span><i class="swatch was"></i>Было</span>
        <span><i class="swatch will"></i>Будет</span>
        <span><i class="swatch miss"></i>Не отмечено</span>
      </div>
      ${kindCounts.length ? `<div class="stack" aria-hidden="true">${kindCounts.map((item) => `<i style="width:${(item.count / kindTotal) * 100}%;background:${item.color}"></i>`).join("")}</div><div class="legend">${kindCounts.map((item) => `<span>${esc(item.name)} · ${item.count}</span>`).join("")}</div>` : ""}
      <div class="cols">
        <section>
          <h2 class="section-title">Будет</h2>
          ${planned.length ? planned.slice(0, 12).map(dayRow).join("") : `<p class="hint">В этом месяце впереди пусто.</p>`}
        </section>
        <section>
          <h2 class="section-title">Продукты дома</h2>
          ${state.pantry.length
            ? `<div class="presets">${state.pantry.map((name) => `<span class="preset on">${esc(cap(name))}</span>`).join("")}</div><p class="hint"><button type="button" class="text-btn" data-action="nav" data-view="pantry">Изменить продукты</button></p>`
            : `<p class="hint">Кладовая пустая. <button type="button" class="text-btn" data-action="nav" data-view="pantry">Заполнить продукты</button></p>`}
        </section>
      </div>
    </section>
  `;
}

function renderSheet(dateKey) {
  const sheet = document.getElementById("sheet");
  const date = parseISO(dateKey);
  ensureDay(dateKey);
  if (!SLOTS.includes(sheetSlot)) sheetSlot = "lunch";
  const entry = dayEntry(dateKey, sheetSlot);
  const recipe = entry && recipeById(entry.recipeId);
  const today = startOfDay(new Date());
  const canCook = date <= today;
  const otherRecipes = SLOTS.filter((slot) => slot !== sheetSlot)
    .map((slot) => recipeById(dayEntry(dateKey, slot)?.recipeId))
    .filter(Boolean);
  const alternatives = rank(dateKey, sheetSlot, otherRecipes)
    .map((item) => item.recipe)
    .filter((item) => item.id !== recipe?.id && !state.avoid.includes(item.id))
    .slice(0, 4);
  const statusText = entry?.status === "cooked"
    ? "Уже съели"
    : entry?.status === "skipped"
      ? "Не готовили"
      : date > today
        ? "В плане"
        : "Ещё не отмечено";
  sheet.hidden = false;
  document.body.classList.add("sheet-open");
  sheet.innerHTML = `
    <div class="backdrop" data-action="close-sheet"></div>
    <div class="card" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <p class="kicker">${esc(formatLong(date))}</p>
      <div class="slot-tabs" role="tablist">
        ${SLOTS.map((slot) => `<button type="button" class="slot-tab ${sheetSlot === slot ? "active" : ""}" data-action="sheet-slot" data-slot="${slot}" role="tab" aria-selected="${sheetSlot === slot}">${esc(SLOT_LABEL[slot])}</button>`).join("")}
      </div>
      <p class="hint sheet-status">${esc(statusText)} · ≈ ${dayCalories(dateKey)} ккал за день</p>
      ${recipe ? `<div class="sheet-top">${photoHTML(recipe, "mini")}<h2 id="sheet-title">${esc(recipe.name)}</h2></div><p class="meta-line">${recipe.minutes} мин · ${recipe.calories} ккал</p><p class="desc">${esc(recipe.description)}</p>${ingredientList(recipe)}${stepsBlock(recipe)}` : `<h2 id="sheet-title">Пустой слот</h2>`}
      <div class="actions">
        ${canCook ? `<button type="button" class="primary" data-action="cook" data-date="${dateKey}" data-slot="${sheetSlot}">Уже съели</button>` : ""}
        <button type="button" data-action="accept" data-date="${dateKey}" data-slot="${sheetSlot}">Закрепить</button>
        <button type="button" data-action="roll" data-date="${dateKey}" data-slot="${sheetSlot}">Другое</button>
        <button type="button" class="ghost" data-action="avoid" data-date="${dateKey}" data-slot="${sheetSlot}">Не предлагать</button>
        <button type="button" data-action="skip" data-date="${dateKey}" data-slot="${sheetSlot}">Не готовил</button>
        <button type="button" class="ghost" data-action="auto-slot" data-date="${dateKey}" data-slot="${sheetSlot}">Подобрать само</button>
        <button type="button" class="ghost" data-action="close-sheet">Закрыть</button>
      </div>
      <h3>Другие варианты</h3>
      ${alternatives.map((item) => `<button type="button" class="alt" data-action="set-recipe" data-date="${dateKey}" data-slot="${sheetSlot}" data-id="${esc(item.id)}">${photoHTML(item, "mini")}<span><strong>${esc(item.name)}</strong><em>${item.minutes} мин · ${item.calories} ккал</em></span></button>`).join("")}
    </div>
  `;
}

function captureFocus() {
  const el = document.activeElement;
  if (!el || !el.dataset) return null;
  if (!["wish-text", "minutes", "pantry-input", "log-note"].includes(el.dataset.action)) return null;
  return { action: el.dataset.action, start: el.selectionStart, end: el.selectionEnd };
}

function restoreFocus(focus) {
  if (!focus) return;
  const el = document.querySelector(`[data-action="${focus.action}"]`);
  if (!el) return;
  el.focus();
  if (typeof focus.start === "number" && el.setSelectionRange) {
    try { el.setSelectionRange(focus.start, focus.end); } catch (error) { /* range input */ }
  }
}

function render() {
  const focus = captureFocus();
  document.querySelectorAll("[data-action='nav']").forEach((button) => {
    const on = button.dataset.view === state.view;
    button.classList.toggle("active", on);
    if (on) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const label = document.getElementById("today-label");
  if (label) label.textContent = formatShort(new Date());
  const view = document.getElementById("view");
  const screens = { tomorrow: renderTomorrow, pantry: renderPantry, wishes: renderWishes, month: renderMonth, history: renderHistory };
  view.innerHTML = (screens[state.view] || renderTomorrow)();
  const sheet = document.getElementById("sheet");
  if (openDate) renderSheet(openDate);
  else {
    sheet.hidden = true;
    sheet.innerHTML = "";
    document.body.classList.remove("sheet-open");
  }
  restoreFocus(focus);
}

function setView(view) {
  if (!VIEWS.includes(view)) return;
  state.view = view;
  history.replaceState(null, "", `#${view}`);
  save();
  render();
}

function actionSlot(button) {
  if (button.dataset.slot && SLOTS.includes(button.dataset.slot)) return button.dataset.slot;
  return state.focusSlot;
}

function addIngredients(raw) {
  let added = false;
  String(raw || "").split(/[,;\n]+/).forEach((part) => {
    const name = part.trim().replace(/\s+/g, " ");
    if (name.length < 2 || name.length > 40) return;
    if (state.pantry.some((item) => norm(item) === norm(name))) return;
    state.pantry.push(name);
    added = true;
  });
  if (!added) return;
  refreshPlan();
  render();
  const input = document.querySelector("[data-action='pantry-input']");
  if (input) input.focus();
}

function togglePreset(name) {
  const exact = state.pantry.findIndex((item) => norm(item) === norm(name));
  if (exact >= 0) state.pantry.splice(exact, 1);
  else if (pantryHas(name)) state.pantry = state.pantry.filter((item) => !sameFood(item, name));
  else state.pantry.push(name);
  refreshPlan();
  render();
}

function removeIngredient(name) {
  state.pantry = state.pantry.filter((item) => norm(item) !== norm(name));
  refreshPlan();
  render();
}

function toggleChip(id) {
  if (!CHIPS.some((chip) => chip.id === id)) return;
  if (state.chips.includes(id)) state.chips = state.chips.filter((chip) => chip !== id);
  else state.chips.push(id);
  refreshPlan();
  render();
}

function tomorrowKey() {
  return iso(addDays(startOfDay(new Date()), 1));
}

function sameDayOtherIds(dateKey, slot) {
  const day = state.days[dateKey];
  if (!day) return [];
  return SLOTS.filter((s) => s !== slot).map((s) => day[s]?.recipeId).filter(Boolean);
}

function acceptSlot(dateKey, slot) {
  const day = ensureDay(dateKey);
  if (!day[slot]?.recipeId) return;
  day[slot].pinned = true;
  day[slot].status = "planned";
  save();
  render();
}

function rollSlot(dateKey, slot) {
  const day = ensureDay(dateKey);
  const token = rollToken(dateKey, slot);
  state.dayRoll[token] = (state.dayRoll[token] || 0) + 1;
  const current = day[slot]?.recipeId;
  const otherIds = sameDayOtherIds(dateKey, slot);
  let recipe = choose(dateKey, slot, [...idsAround(dateKey, 3), ...forwardIds(dateKey, 3), current], otherIds);
  if (!recipe || recipe.id === current) {
    const ranked = rank(dateKey, slot, otherIds.map((id) => recipeById(id)).filter(Boolean))
      .map((item) => item.recipe)
      .filter((item) => item.id !== current && !state.avoid.includes(item.id));
    if (ranked.length) recipe = ranked[hash(`${token}|roll|${state.dayRoll[token]}`) % Math.min(5, ranked.length)];
  }
  day[slot] = { recipeId: recipe.id, status: "planned", pinned: true, note: day[slot]?.note || "" };
  save();
  render();
}

function avoidSlot(dateKey, slot) {
  const day = ensureDay(dateKey);
  const id = day[slot]?.recipeId;
  if (id && !state.avoid.includes(id)) state.avoid.push(id);
  if (day[slot]) day[slot].pinned = false;
  rollSlot(dateKey, slot);
}

function unavoid(id) {
  state.avoid = state.avoid.filter((item) => item !== id);
  refreshPlan();
  render();
}

function cook(dateKey, slot) {
  const day = ensureDay(dateKey);
  const prev = day[slot];
  const otherIds = sameDayOtherIds(dateKey, slot);
  const recipeId = prev && recipeById(prev.recipeId) ? prev.recipeId : choose(dateKey, slot, idsAround(dateKey, 6), otherIds).id;
  day[slot] = {
    recipeId,
    status: "cooked",
    pinned: true,
    note: prev?.note || ""
  };
  save();
  render();
}

function logEaten(dateKey, slot, recipeId, note) {
  if (!SLOTS.includes(slot) || !recipeById(recipeId)) return;
  const date = parseISO(dateKey);
  if (Number.isNaN(date.getTime()) || date > startOfDay(new Date())) return;
  const day = ensureDay(dateKey);
  day[slot] = {
    recipeId,
    status: "cooked",
    pinned: true,
    note: String(note || "").trim().slice(0, 80)
  };
  if (date.getFullYear() !== state.year || date.getMonth() !== state.month) {
    state.year = date.getFullYear();
    state.month = date.getMonth();
  }
  save();
  openDate = null;
  render();
}

function uncook(dateKey, slot) {
  const day = state.days[dateKey];
  const prev = day?.[slot];
  if (!prev || !recipeById(prev.recipeId)) return;
  const today = startOfDay(new Date());
  const date = parseISO(dateKey);
  day[slot] = {
    recipeId: prev.recipeId,
    status: "planned",
    pinned: date > today,
    note: ""
  };
  save();
  render();
}

function skip(dateKey, slot) {
  const day = ensureDay(dateKey);
  const prev = day[slot];
  const otherIds = sameDayOtherIds(dateKey, slot);
  const recipeId = prev && recipeById(prev.recipeId) ? prev.recipeId : choose(dateKey, slot, [], otherIds).id;
  day[slot] = { recipeId, status: "skipped", pinned: true, note: prev?.note || "" };
  save();
  render();
}

function setRecipe(dateKey, slot, id) {
  if (!SLOTS.includes(slot) || !recipeById(id)) return;
  const day = ensureDay(dateKey);
  const prev = day[slot];
  day[slot] = {
    recipeId: id,
    status: prev?.status === "cooked" ? "cooked" : "planned",
    pinned: true,
    note: prev?.note || ""
  };
  save();
  render();
}

function autoSlot(dateKey, slot) {
  const token = rollToken(dateKey, slot);
  state.dayRoll[token] = (state.dayRoll[token] || 0) + 1;
  const day = ensureDay(dateKey);
  const prev = day[slot];
  const otherIds = sameDayOtherIds(dateKey, slot);
  const recipe = choose(dateKey, slot, [...idsAround(dateKey, 4), ...forwardIds(dateKey, 3)], otherIds);
  day[slot] = {
    recipeId: recipe.id,
    status: prev?.status === "cooked" ? "cooked" : "planned",
    pinned: false,
    note: prev?.note || ""
  };
  save();
  render();
}

function shiftMonth(delta) {
  const date = new Date(state.year, state.month + delta, 1);
  state.year = date.getFullYear();
  state.month = date.getMonth();
  refreshPlan();
  render();
}

function rebuild() {
  if (!confirm("Собрать будущее меню заново? Уже съеденное и слоты «не готовил» останутся.")) return;
  state.shuffle = (state.shuffle || 0) + 1;
  const today = startOfDay(new Date());
  Object.entries(state.days).forEach(([key, day]) => {
    if (parseISO(key) < today) return;
    SLOTS.forEach((slot) => {
      const entry = day[slot];
      if (!entry) return;
      if (entry.status === "cooked" || entry.status === "skipped") return;
      entry.pinned = false;
    });
  });
  refreshPlan();
  render();
}

function resetAll() {
  if (!confirm("Стереть продукты, пожелания и всё меню в этом браузере?")) return;
  clearTimeout(replanTimer);
  const view = state.view;
  state = defaultState();
  state.view = view;
  openDate = null;
  sheetSlot = "lunch";
  refreshPlan();
  render();
}

function scheduleReplan() {
  clearTimeout(replanTimer);
  replanTimer = setTimeout(() => {
    refreshPlan();
    render();
  }, 400);
}

function onClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const { action } = button.dataset;
  if (action === "nav") setView(button.dataset.view);
  else if (action === "add-ingredient") addIngredients(document.querySelector("[data-action='pantry-input']")?.value || "");
  else if (action === "preset") togglePreset(button.dataset.name);
  else if (action === "remove-ingredient") removeIngredient(button.dataset.name);
  else if (action === "chip") toggleChip(button.dataset.chip);
  else if (action === "focus-slot") {
    state.focusSlot = actionSlot(button);
    save();
    render();
  } else if (action === "accept") acceptSlot(button.dataset.date || tomorrowKey(), actionSlot(button));
  else if (action === "roll") rollSlot(button.dataset.date || tomorrowKey(), actionSlot(button));
  else if (action === "avoid") avoidSlot(button.dataset.date || tomorrowKey(), actionSlot(button));
  else if (action === "unavoid") unavoid(button.dataset.id);
  else if (action === "open-day") {
    openDate = button.dataset.date;
    sheetSlot = state.focusSlot;
    render();
  } else if (action === "sheet-slot") {
    sheetSlot = actionSlot(button);
    render();
  } else if (action === "close-sheet") {
    openDate = null;
    render();
  } else if (action === "cook") cook(button.dataset.date, actionSlot(button));
  else if (action === "skip") skip(button.dataset.date, actionSlot(button));
  else if (action === "set-recipe") setRecipe(button.dataset.date, actionSlot(button), button.dataset.id);
  else if (action === "auto-slot") autoSlot(button.dataset.date, actionSlot(button));
  else if (action === "prev-month") shiftMonth(-1);
  else if (action === "next-month") shiftMonth(1);
  else if (action === "rebuild") rebuild();
  else if (action === "reset") resetAll();
  else if (action === "uncook") uncook(button.dataset.date, actionSlot(button));
}

function onSubmit(event) {
  const form = event.target.closest("[data-action='log-form']");
  if (!form) return;
  event.preventDefault();
  const date = form.querySelector("[data-action='log-date']")?.value;
  const slot = form.querySelector("[data-action='log-slot']")?.value;
  const recipeId = form.querySelector("[data-action='log-recipe']")?.value;
  const note = form.querySelector("[data-action='log-note']")?.value || "";
  if (!date || !slot || !recipeId) return;
  logEaten(date, slot, recipeId, note);
}

function onInput(event) {
  const action = event.target.dataset.action;
  if (action === "wish-text") {
    state.wishText = event.target.value.slice(0, 500);
    const preview = document.getElementById("wish-preview");
    if (preview) preview.textContent = wishPreview();
    save();
    scheduleReplan();
  } else if (action === "minutes") {
    state.maxMinutes = clampMinutes(event.target.value);
    const label = document.getElementById("minutes-label");
    if (label) label.textContent = formatMinutes(state.maxMinutes);
    save();
    scheduleReplan();
  }
}

function onKey(event) {
  if (event.key === "Escape" && openDate) {
    openDate = null;
    render();
    return;
  }
  if (event.key === "Enter" && event.target.dataset.action === "pantry-input") {
    event.preventDefault();
    addIngredients(event.target.value);
  }
}

function onError(event) {
  const image = event.target;
  if (image && image.tagName === "IMG") {
    const frame = image.closest(".photo");
    if (frame) frame.classList.add("no-photo");
  }
}

function boot() {
  if (!Array.isArray(RECIPES) || !RECIPES.length) {
    document.getElementById("view").textContent = "Не удалось загрузить блюда.";
    return;
  }
  RECIPES.forEach(buildStems);
  state = load();
  state.avoid = state.avoid.filter((id) => recipeById(id));
  const route = location.hash.replace("#", "");
  if (route === "chart") state.view = "history";
  else if (VIEWS.includes(route)) state.view = route;
  refreshPlan();
  render();
  document.addEventListener("click", onClick);
  document.addEventListener("submit", onSubmit);
  document.addEventListener("input", onInput);
  document.addEventListener("keydown", onKey);
  document.addEventListener("error", onError, true);
  window.addEventListener("hashchange", () => {
    const next = location.hash.replace("#", "");
    const mapped = next === "chart" ? "history" : next;
    if (VIEWS.includes(mapped) && mapped !== state.view) {
      state.view = mapped;
      save();
      render();
    }
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", boot);
}