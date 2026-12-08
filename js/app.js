const KEY = "na-zavtra-v1";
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
    shuffle: 0
  };
}

function clampMinutes(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 120;
  return Math.min(120, Math.max(15, Math.round(n / 5) * 5));
}

function load() {
  const base = defaultState();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!raw || typeof raw !== "object") return base;
    base.pantry = Array.isArray(raw.pantry) ? raw.pantry.filter((item) => typeof item === "string").slice(0, 80) : [];
    base.wishText = typeof raw.wishText === "string" ? raw.wishText.slice(0, 500) : "";
    base.chips = Array.isArray(raw.chips) ? raw.chips.filter((item) => CHIPS.some((chip) => chip.id === item)) : [];
    base.maxMinutes = clampMinutes(raw.maxMinutes);
    base.days = raw.days && typeof raw.days === "object" ? raw.days : {};
    base.dayRoll = raw.dayRoll && typeof raw.dayRoll === "object" ? raw.dayRoll : {};
    base.avoid = Array.isArray(raw.avoid) ? raw.avoid.filter((item) => typeof item === "string") : [];
    base.view = raw.view === "chart" ? "history" : (VIEWS.includes(raw.view) ? raw.view : "tomorrow");
    base.year = Number.isInteger(raw.year) ? raw.year : base.year;
    base.month = Number.isInteger(raw.month) && raw.month >= 0 && raw.month <= 11 ? raw.month : base.month;
    base.shuffle = Number.isInteger(raw.shuffle) ? raw.shuffle : 0;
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

function rank(dateKey) {
  return RECIPES.map((recipe) => {
    const jitter = (hash(`${dateKey}:${recipe.id}:${state.shuffle || 0}`) % 100) / 100 * 8;
    return { recipe, score: scoreRecipe(recipe) + jitter };
  }).sort((a, b) => b.score - a.score);
}

function choose(dateKey, recentIds) {
  const recent = new Set((recentIds || []).filter(Boolean));
  const avoid = new Set(state.avoid);
  const ranked = rank(dateKey);
  const notAvoid = ranked.filter((item) => !avoid.has(item.recipe.id));
  const base = notAvoid.length ? notAvoid : ranked;
  const fresh = base.filter((item) => !recent.has(item.recipe.id));
  const source = fresh.length ? fresh : base;
  const best = source[0] ? source[0].score : 0;
  let pool = source.filter((item) => best - item.score <= 5);
  if (!pool.length) pool = source.slice(0, 1);
  pool = pool.slice(0, 4);
  if (!pool.length) return RECIPES[0];
  const index = hash(`${dateKey}|${state.dayRoll[dateKey] || 0}`) % pool.length;
  return pool[index].recipe;
}

function idsAround(dateValue, back) {
  const ids = [];
  const date = typeof dateValue === "string" ? parseISO(dateValue) : dateValue;
  for (let i = back; i >= 1; i -= 1) {
    const id = state.days[iso(addDays(date, -i))]?.recipeId;
    if (id) ids.push(id);
  }
  return ids;
}

function forwardIds(dateValue, count) {
  const ids = [];
  const date = typeof dateValue === "string" ? parseISO(dateValue) : dateValue;
  for (let i = 1; i <= count; i += 1) {
    const id = state.days[iso(addDays(date, i))]?.recipeId;
    if (id) ids.push(id);
  }
  return ids;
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
    const existing = state.days[key];
    if (existing && recipeById(existing.recipeId) && (existing.pinned || existing.status === "cooked" || existing.status === "skipped")) {
      assigned[key] = existing.recipeId;
    }
  });
  for (let i = 1; i <= 8; i += 1) {
    const pastKey = iso(addDays(start, -i));
    const pastId = state.days[pastKey]?.recipeId;
    if (pastId && recipeById(pastId)) assigned[pastKey] = pastId;
  }
  const nearby = (key) => {
    const date = parseISO(key);
    const ids = [];
    for (let i = -8; i <= 8; i += 1) {
      if (!i) continue;
      const id = assigned[iso(addDays(date, i))];
      if (id) ids.push(id);
    }
    return ids;
  };
  keys.forEach((key) => {
    if (assigned[key] && state.days[key] && (state.days[key].pinned || state.days[key].status === "cooked" || state.days[key].status === "skipped")) return;
    const recipe = choose(key, nearby(key));
    state.days[key] = { recipeId: recipe.id, status: "planned", pinned: false };
    assigned[key] = recipe.id;
  });
  save();
}

function refreshPlan() {
  replan(startOfDay(new Date()), planEnd());
}

function explain(recipe) {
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

function todayBand() {
  const today = startOfDay(new Date());
  const key = iso(today);
  const entry = state.days[key];
  const recipe = entry && recipeById(entry.recipeId);
  if (!recipe) return "";
  if (entry.status === "cooked") {
    return `<section class="today cooked"><div><span>Сегодня было</span><strong>${esc(recipe.name)}</strong></div><button type="button" data-action="open-day" data-date="${key}">Открыть</button></section>`;
  }
  if (entry.status === "skipped") {
    return `<section class="today"><div><span>Сегодня</span><strong>Без готовки</strong></div><button type="button" data-action="open-day" data-date="${key}">Выбрать блюдо</button></section>`;
  }
  return `<section class="today"><div><span>Сегодня можно съесть</span><strong>${esc(recipe.name)}</strong></div><button type="button" class="primary" data-action="cook" data-date="${key}">Уже съели</button></section>`;
}

function weekStrip() {
  const today = startOfDay(new Date());
  const cells = [];
  for (let i = 0; i < 7; i += 1) {
    const date = addDays(today, i);
    const key = iso(date);
    const recipe = recipeById(state.days[key]?.recipeId);
    const label = i === 0 ? "сегодня" : i === 1 ? "завтра" : weekdayMon(date);
    cells.push(`<button type="button" class="week-day ${i === 1 ? "is-tomorrow" : ""}" data-action="open-day" data-date="${key}"><span class="wd">${label}</span><span class="wn">${date.getDate()}</span><span class="wr">${recipe ? esc(recipe.name) : "—"}</span></button>`);
  }
  return `<div class="week">${cells.join("")}</div>`;
}

function renderTomorrow() {
  const date = addDays(startOfDay(new Date()), 1);
  const key = iso(date);
  const entry = state.days[key];
  const recipe = entry && recipeById(entry.recipeId);
  if (!recipe) return `<p>Не удалось собрать меню.</p>`;
  const miss = recipe.ingredients.filter((item) => !pantryHas(item.name));
  const pinned = Boolean(entry.pinned);
  let shop = "Кладовая пока пустая — ниже полный список продуктов.";
  if (state.pantry.length && miss.length) shop = `Докупить: ${miss.map((item) => item.name).join(", ")}`;
  if (state.pantry.length && !miss.length) shop = "Все основные продукты уже есть.";
  return `
    ${todayBand()}
    <section class="hero">
      ${photoHTML(recipe, "hero-photo")}
      <div>
        <p class="kicker">Завтра · ${esc(formatLong(date))}</p>
        <h1>${esc(recipe.name)}</h1>
        <p class="meta-line">${recipe.minutes} мин · ${recipe.calories} ккал · ${recipe.servings} ${plural(recipe.servings, "порция", "порции", "порций")}</p>
        <p class="desc">${esc(recipe.description)}</p>
        <p class="why">${esc(explain(recipe))}</p>
        <div class="badges">${badges(recipe).map((badge) => `<span>${esc(badge)}</span>`).join("")}</div>
        <h3>Что нужно</h3>
        ${ingredientList(recipe)}
        <p class="shop-line ${state.pantry.length && !miss.length ? "ok-line" : ""}">${esc(shop)}</p>
        ${stepsBlock(recipe, true)}
        <div class="actions">
          <button type="button" class="primary ${pinned ? "is-set" : ""}" data-action="accept" ${pinned ? "disabled" : ""}>${pinned ? "Стоит в меню" : "Готовлю это"}</button>
          <button type="button" data-action="roll">Другое блюдо</button>
          <button type="button" class="ghost" data-action="avoid">Не предлагать</button>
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
      <p class="lead">Отметьте, что уже куплено. Завтра и свободные дни месяца подстроятся сами. День, который вы закрепили, не меняется.</p>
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
    const entry = state.days[iso(addDays(from, i))];
    if (!entry || entry.status === "skipped") continue;
    const recipe = recipeById(entry.recipeId);
    if (!recipe) continue;
    recipe.ingredients.forEach((item) => {
      if (pantryHas(item.name)) return;
      const id = norm(item.name);
      if (!map.has(id)) map.set(id, { name: item.name, count: 0 });
      map.get(id).count += 1;
    });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ru"));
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
    const entry = state.days[key];
    const recipe = entry && recipeById(entry.recipeId);
    const classes = ["cal-day"];
    if (key === todayKey) classes.push("is-today");
    if (key === tomorrowKey) classes.push("is-tomorrow");
    if (entry?.status) classes.push(entry.status);
    const dot = entry?.status === "cooked" ? "cooked" : entry?.status === "skipped" ? "skipped" : entry?.status === "planned" ? "planned" : "";
    cells += `<button type="button" class="${classes.join(" ")}" data-action="open-day" data-date="${key}"><span class="num">${day}</span>${recipe ? `<span class="dish kind-${kindClass(recipe.kind)}">${esc(recipe.name)}</span>` : `<span class="dish">—</span>`}${dot ? `<i class="dot ${dot}"></i>` : ""}</button>`;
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
      <p class="hint">Нажмите на день, чтобы заменить блюдо или отметить, что уже съели. Точка цвета: терракотовая — впереди, зелёная — уже было.</p>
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
    const entry = state.days[key];
    const recipe = entry && recipeById(entry.recipeId);
    let status = "empty";
    if (entry && recipe) {
      if (entry.status === "cooked") status = "cooked";
      else if (entry.status === "skipped") status = "skipped";
      else if (key < todayKey) status = "unmarked";
      else status = "planned";
    }
    values.push({
      day,
      date,
      key,
      recipe,
      status,
      calories: recipe && status !== "skipped" && status !== "empty" ? recipe.calories : 0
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
  const max = Math.max(800, ...values.map((item) => item.calories));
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
    const label = item.recipe ? `${item.day}. ${item.recipe.name}` : `${item.day}. пусто`;
    const text = item.day % 2 === 1
      ? `<text x="${(x + barW / 2).toFixed(1)}" y="${height - 6}" text-anchor="middle">${item.day}</text>`
      : "";
    return `<g data-action="open-day" data-date="${item.key}"><rect class="bar" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(barW, 1).toFixed(1)}" height="${barH.toFixed(1)}" rx="3" fill="${fills[item.status]}"><title>${esc(label)}</title></rect>${text}</g>`;
  });
  return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Калории по дням: зелёные столбцы уже съедены, терракотовые ещё впереди">${parts.join("")}</svg>`;
}

function dayRow(item) {
  return `<button type="button" class="day-row" data-action="open-day" data-date="${item.key}"><span class="when">${item.date.getDate()} ${MONTHS_GEN[item.date.getMonth()]}</span><span class="what">${esc(item.recipe.name)}</span><span class="kcal">${item.recipe.calories} ккал</span></button>`;
}

function allCookedEntries() {
  return Object.entries(state.days)
    .filter(([, day]) => day.status === "cooked" && recipeById(day.recipeId))
    .map(([key, day]) => ({
      key,
      date: parseISO(key),
      recipe: recipeById(day.recipeId),
      note: day.note || ""
    }))
    .sort((a, b) => (a.key < b.key ? 1 : -1));
}

function unmarkedPastDays(limit = 10) {
  const today = startOfDay(new Date());
  const list = [];
  for (let i = 0; i < 45 && list.length < limit; i += 1) {
    const date = addDays(today, -i);
    const key = iso(date);
    const entry = state.days[key];
    if (!entry || entry.status === "cooked" || entry.status === "skipped") continue;
    const recipe = recipeById(entry.recipeId);
    if (!recipe) continue;
    list.push({ key, date, recipe });
  }
  return list;
}

function recipeOptions(selectedId) {
  return [...RECIPES]
    .sort((a, b) => a.name.localeCompare(b.name, "ru"))
    .map((recipe) => `<option value="${esc(recipe.id)}" ${recipe.id === selectedId ? "selected" : ""}>${esc(recipe.name)}</option>`)
    .join("");
}

function historyCard(item) {
  return `
    <article class="history-card">
      ${photoHTML(item.recipe, "mini")}
      <div>
        <p class="when">${esc(formatLong(item.date))}</p>
        <strong>${esc(item.recipe.name)}</strong>
        <p class="meta-line">${item.recipe.minutes} мин · ${item.recipe.calories} ккал${item.note ? ` · ${esc(item.note)}` : ""}</p>
      </div>
      <div class="history-actions">
        <button type="button" data-action="open-day" data-date="${item.key}">Открыть</button>
        <button type="button" class="ghost" data-action="uncook" data-date="${item.key}">Убрать</button>
      </div>
    </article>
  `;
}

function renderHistory() {
  const values = monthValues();
  const todayKey = iso(startOfDay(new Date()));
  const cookedMonth = values.filter((item) => item.status === "cooked");
  const planned = values.filter((item) => item.status === "planned" && item.key > todayKey);
  const known = values.filter((item) => item.recipe && item.status !== "skipped" && item.status !== "empty");
  const avgMinutes = known.length ? Math.round(known.reduce((sum, item) => sum + item.recipe.minutes, 0) / known.length) : 0;
  const cookedAll = allCookedEntries();
  const pending = unmarkedPastDays(8);
  const defaultRecipe = state.days[todayKey]?.recipeId || RECIPES[0].id;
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
      <p class="lead">Сюда пишите блюда, которые уже ели: за сегодня или за прошлые дни. Они больше не будут считаться «впереди», а меню на будущее подстроится.</p>
      <form class="log-form" data-action="log-form">
        <label>Дата
          <input type="date" name="date" data-action="log-date" value="${todayKey}" max="${todayKey}" required>
        </label>
        <label>Блюдо
          <select name="recipe" data-action="log-recipe" required>${recipeOptions(defaultRecipe)}</select>
        </label>
        <label class="wide">Заметка <span class="optional">необязательно</span>
          <input type="text" name="note" data-action="log-note" maxlength="80" placeholder="Например: на ужин, в гостях, полпорции">
        </label>
        <button type="submit" class="primary">Добавить в «уже ели»</button>
      </form>
      ${pending.length ? `
        <h2 class="section-title">Ещё не отмечено</h2>
        <p class="hint">Дни с меню, но без отметки. Можно быстро зафиксировать.</p>
        <div class="pending-list">
          ${pending.map((item) => `
            <div class="pending-row">
              <div>
                <strong>${esc(formatShort(item.date))}</strong>
                <span>${esc(item.recipe.name)}</span>
              </div>
              <button type="button" class="primary" data-action="cook" data-date="${item.key}">Уже съели</button>
              <button type="button" data-action="skip" data-date="${item.key}">Не готовил</button>
            </div>
          `).join("")}
        </div>
      ` : ""}
      <h2 class="section-title">История</h2>
      ${cookedAll.length
        ? `<div class="history-list">${cookedAll.slice(0, 40).map(historyCard).join("")}</div>${cookedAll.length > 40 ? `<p class="hint">Показаны последние 40 записей из ${cookedAll.length}.</p>` : ""}`
        : `<p class="hint">Пока пусто. Добавьте блюдо формой выше или нажмите «Уже съели» на экране «Завтра».</p>`}
      <div class="page-row" style="margin-top:28px">${monthSwitcher()}</div>
      <p class="lead">График месяца: зелёное — уже съели, терракотовое — ещё впереди.</p>
      <div class="stats">
        <div class="stat"><b>${cookedAll.length}</b><span>${plural(cookedAll.length, "запись в истории", "записи в истории", "записей в истории")}</span></div>
        <div class="stat"><b>${cookedMonth.length}</b><span>${plural(cookedMonth.length, "блюдо в этом месяце", "блюда в этом месяце", "блюд в этом месяце")}</span></div>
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
  const entry = state.days[dateKey];
  const recipe = entry && recipeById(entry.recipeId);
  const today = startOfDay(new Date());
  const canCook = date <= today;
  const alternatives = rank(dateKey)
    .map((item) => item.recipe)
    .filter((item) => item.id !== recipe?.id && !state.avoid.includes(item.id))
    .slice(0, 4);
  const statusText = entry?.status === "cooked"
    ? "Уже съели"
    : entry?.status === "skipped"
      ? "В этот день не готовили"
      : date > today
        ? "В плане"
        : "Ещё не отмечено";
  sheet.hidden = false;
  document.body.classList.add("sheet-open");
  sheet.innerHTML = `
    <div class="backdrop" data-action="close-sheet"></div>
    <div class="card" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <p class="kicker">${esc(formatLong(date))} · ${esc(statusText)}</p>
      ${recipe ? `<div class="sheet-top">${photoHTML(recipe, "mini")}<h2 id="sheet-title">${esc(recipe.name)}</h2></div><p class="meta-line">${recipe.minutes} мин · ${recipe.calories} ккал</p><p class="desc">${esc(recipe.description)}</p>${ingredientList(recipe)}${stepsBlock(recipe)}` : `<h2 id="sheet-title">Пустой день</h2>`}
      <div class="actions">
        ${canCook ? `<button type="button" class="primary" data-action="cook" data-date="${dateKey}">Уже съели</button>` : ""}
        <button type="button" data-action="skip" data-date="${dateKey}">Не готовил</button>
        <button type="button" class="ghost" data-action="auto-day" data-date="${dateKey}">Подобрать само</button>
        <button type="button" class="ghost" data-action="close-sheet">Закрыть</button>
      </div>
      <h3>Другие варианты</h3>
      ${alternatives.map((item) => `<button type="button" class="alt" data-action="set-recipe" data-date="${dateKey}" data-id="${esc(item.id)}">${photoHTML(item, "mini")}<span><strong>${esc(item.name)}</strong><em>${item.minutes} мин · ${item.calories} ккал</em></span></button>`).join("")}
    </div>
  `;
}

function captureFocus() {
  const el = document.activeElement;
  if (!el || !el.dataset) return null;
  if (!["wish-text", "minutes", "pantry-input"].includes(el.dataset.action)) return null;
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

function acceptTomorrow() {
  const key = tomorrowKey();
  if (!state.days[key]) return;
  state.days[key].pinned = true;
  state.days[key].status = "planned";
  save();
  render();
}

function rollTomorrow() {
  const key = tomorrowKey();
  const current = state.days[key]?.recipeId;
  state.dayRoll[key] = (state.dayRoll[key] || 0) + 1;
  let recipe = choose(key, [...idsAround(key, 3), ...forwardIds(key, 3), current]);
  if (!recipe || recipe.id === current) {
    const ranked = rank(key).map((item) => item.recipe).filter((item) => item.id !== current && !state.avoid.includes(item.id));
    if (ranked.length) {
      recipe = ranked[hash(`${key}|roll|${state.dayRoll[key]}`) % Math.min(5, ranked.length)];
    }
  }
  state.days[key] = { recipeId: recipe.id, status: "planned", pinned: true };
  save();
  render();
}

function avoidTomorrow() {
  const key = tomorrowKey();
  const id = state.days[key]?.recipeId;
  if (id && !state.avoid.includes(id)) state.avoid.push(id);
  if (state.days[key]) state.days[key].pinned = false;
  rollTomorrow();
}

function unavoid(id) {
  state.avoid = state.avoid.filter((item) => item !== id);
  refreshPlan();
  render();
}

function cook(dateKey) {
  const prev = state.days[dateKey];
  const recipeId = prev && recipeById(prev.recipeId) ? prev.recipeId : choose(dateKey, idsAround(dateKey, 6)).id;
  state.days[dateKey] = {
    recipeId,
    status: "cooked",
    pinned: true,
    note: prev?.note || ""
  };
  save();
  render();
}

function logEaten(dateKey, recipeId, note) {
  if (!recipeById(recipeId)) return;
  const date = parseISO(dateKey);
  if (Number.isNaN(date.getTime()) || date > startOfDay(new Date())) return;
  state.days[dateKey] = {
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

function uncook(dateKey) {
  const prev = state.days[dateKey];
  if (!prev || !recipeById(prev.recipeId)) return;
  const today = startOfDay(new Date());
  const date = parseISO(dateKey);
  state.days[dateKey] = {
    recipeId: prev.recipeId,
    status: "planned",
    pinned: date > today,
    note: ""
  };
  save();
  render();
}

function skip(dateKey) {
  const prev = state.days[dateKey];
  const recipeId = prev && recipeById(prev.recipeId) ? prev.recipeId : choose(dateKey, []).id;
  state.days[dateKey] = { recipeId, status: "skipped", pinned: true };
  save();
  render();
}

function setRecipe(dateKey, id) {
  if (!recipeById(id)) return;
  const prev = state.days[dateKey];
  state.days[dateKey] = {
    recipeId: id,
    status: prev?.status === "cooked" ? "cooked" : "planned",
    pinned: true
  };
  save();
  render();
}

function autoDay(dateKey) {
  state.dayRoll[dateKey] = (state.dayRoll[dateKey] || 0) + 1;
  const prev = state.days[dateKey];
  const recipe = choose(dateKey, [...idsAround(dateKey, 4), ...forwardIds(dateKey, 3)]);
  state.days[dateKey] = {
    recipeId: recipe.id,
    status: prev?.status === "cooked" ? "cooked" : "planned",
    pinned: false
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
  if (!confirm("Собрать будущее меню заново? Уже съеденное и дни «не готовил» останутся.")) return;
  state.shuffle = (state.shuffle || 0) + 1;
  const today = startOfDay(new Date());
  Object.entries(state.days).forEach(([key, day]) => {
    if (parseISO(key) < today) return;
    if (day.status === "cooked" || day.status === "skipped") return;
    day.pinned = false;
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
  else if (action === "accept") acceptTomorrow();
  else if (action === "roll") rollTomorrow();
  else if (action === "avoid") avoidTomorrow();
  else if (action === "unavoid") unavoid(button.dataset.id);
  else if (action === "open-day") {
    openDate = button.dataset.date;
    render();
  } else if (action === "close-sheet") {
    openDate = null;
    render();
  } else if (action === "cook") cook(button.dataset.date);
  else if (action === "skip") skip(button.dataset.date);
  else if (action === "set-recipe") setRecipe(button.dataset.date, button.dataset.id);
  else if (action === "auto-day") autoDay(button.dataset.date);
  else if (action === "prev-month") shiftMonth(-1);
  else if (action === "next-month") shiftMonth(1);
  else if (action === "rebuild") rebuild();
  else if (action === "reset") resetAll();
  else if (action === "uncook") uncook(button.dataset.date);
}

function onSubmit(event) {
  const form = event.target.closest("[data-action='log-form']");
  if (!form) return;
  event.preventDefault();
  const date = form.querySelector("[data-action='log-date']")?.value;
  const recipeId = form.querySelector("[data-action='log-recipe']")?.value;
  const note = form.querySelector("[data-action='log-note']")?.value || "";
  if (!date || !recipeId) return;
  logEaten(date, recipeId, note);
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
  const hash = location.hash.replace("#", "");
  if (hash === "chart") state.view = "history";
  else if (VIEWS.includes(hash)) state.view = hash;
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
