import type { SavedSupplement } from "./types";

/**
 * 將成分名稱正規化成比較用的 key，令以下寫法都會被視為同一種成分：
 *   "Vitamin D3" / "Vitamin D-3" / "Vitamin D 1000 IU" / "Cholecalciferol" → "vitamin d"
 *   "Omega-3" / "Omega 3" / "Fish Oil" / "Fish Oil Concentrate" → "omega-3"
 *   "Calcium" / "Calcium Carbonate" → "calcium"
 *   "Multivitamin (A, C, D, B12)" → "multivitamin"
 */
export function normalizeIngredient(name: string): string {
  let s = name.trim().toLowerCase();
  // 去掉括號內的子成分（例如 Multivitamin (A, C, D, B12)）
  s = s.replace(/\([^)]*\)/g, " ");
  // 去掉劑量數字（例如 1000 IU、50mg、2 %）
  s = s.replace(/\d+(\.\d+)?\s*(iu|mg|mcg|µg|ug|g|ml|%|billion|cfu)?/g, " ");
  s = s.replace(/[^a-z\u4e00-\u9fff]+/g, " ").trim();

  const words = s.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";

  // 中文成分名（例如 鈣、鋅、維他命D）→ 先對照中文名，再處理一般情況
  if (/[\u4e00-\u9fff]/.test(s)) {
    const zh = normalizeChinese(s);
    if (zh) return zh;
    // 中文但無對照（例如「魚油 1000mg」已去掉數字）→ 取首兩字
    return s.replace(/\s+/g, "").slice(0, 2);
  }

  // 別名／同義詞合併（先處理有別名者）
  if (/\b(cholecalciferol|ergocalciferol|calciferol)\b/.test(s)) return "vitamin d";
  if (/omega/.test(s) || /\bfish\b/.test(s) || /\bcod\b/.test(s)) return "omega-3";

  // 維他命：Vitamin D3 → vitamin d；Vitamin B12 → vitamin b12
  if (words[0] === "vitamin" && words[1]) {
    return `vitamin ${words[1].replace(/^([a-z])\d+$/, "$1")}`;
  }

  // 一般情況：取第一個詞，令 "Calcium Carbonate" → "calcium"、"Magnesium Oxide" → "magnesium"
  return words[0];
}

function normalizeChinese(s: string): string {
  const map: Record<string, string> = {
    "維他命d": "vitamin d",
    "維生素d": "vitamin d",
    "維他命c": "vitamin c",
    "維生素c": "vitamin c",
    "魚油": "omega-3",
    "奧米加3": "omega-3",
    "歐米加3": "omega-3",
    "鈣": "calcium",
    "鎂": "magnesium",
    "鐵": "iron",
    "鋅": "zinc",
    "綜合維他命": "multivitamin",
    "多種維他命": "multivitamin",
  };
  for (const [k, v] of Object.entries(map)) {
    if (s.includes(k)) return v;
  }
  // 未列出的中文成分 → 回空字串，交由呼叫方用首兩字 fallback
  return "";
}

/** 重複成分的檢查結果 */
export interface OverlapItem {
  /** 正規化 key（例如 "vitamin d"） */
  key: string;
  /** 友善顯示名稱（例如 "Vitamin D"） */
  label: string;
  /** 涉及哪幾件保健品（名稱） */
  products: string[];
}

/** 顯示用的規範名稱：去除劑量與括號，保留 "Vitamin D" 這類名稱 */
export function prettyIngredient(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, "")
    .replace(/\d+(\.\d+)?\s*(iu|mg|mcg|µg|ug|g|ml|%|billion|cfu)?/gi, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** 友善顯示名稱（重複成分用） */
function displayLabel(ingredients: string[], normKey: string): string {
  const hit = ingredients.find((x) => normalizeIngredient(x) === normKey);
  if (!hit) return normKey;
  const pretty = prettyIngredient(hit);
  return pretty || normKey;
}

/**
 * 掃描清單內所有保健品，找出出現在兩件或以上保健品的重複成分。
 * 以英文 canonical key_ingredients 比對，所以中英版本同樣有效。
 */
export function findOverlaps(list: SavedSupplement[]): OverlapItem[] {
  const map = new Map<string, { raw: string[]; products: Set<string> }>();
  for (const item of list) {
    const seenInThis = new Set<string>();
    for (const ing of item.key_ingredients ?? []) {
      const key = normalizeIngredient(ing);
      if (!key || seenInThis.has(key)) continue;
      seenInThis.add(key);
      const entry = map.get(key) ?? { raw: [], products: new Set<string>() };
      entry.raw.push(ing);
      entry.products.add(item.id);
      map.set(key, entry);
    }
  }
  const overlaps: OverlapItem[] = [];
  for (const [key, entry] of map) {
    // 必須出現在「兩件或以上不同保健品」才算重複成分（同一樽標籤重複出現只算一次）
    if (entry.products.size >= 2) {
      const names = list.filter((x) => entry.products.has(x.id)).map((x) => x.product_name);
      overlaps.push({
        key,
        label: displayLabel(entry.raw, key) || key,
        products: names,
      });
    }
  }
  // 多件重複的排在前面
  return overlaps.sort((a, b) => b.products.length - a.products.length);
}
