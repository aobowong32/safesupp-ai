import type { SupplementAnalysis } from "./types";

export interface SampleSupplement {
  id: string;
  /** 模擬標籤上顯示的文字（俾評審知道 AI 讀到啲乜） */
  labelText: string;
  emoji: string;
  /** 按鈕顯示名稱 */
  meta: {
    zh: string;
    en: string;
  };
  zh: SupplementAnalysis;
  en: SupplementAnalysis;
}

/** 3 款內置範例保健品（俾評審喺手邊冇實物時一鍵試玩） */
export const SAMPLE_SUPPLEMENTS: SampleSupplement[] = [
  {
    id: "vitamin-d3",
    emoji: "☀️",
    meta: {
      zh: "Vitamin D3 1000 IU",
      en: "Vitamin D3 1000 IU",
    },
    labelText: "Vitamin D3 1000 IU — Cholecalciferol, 1 softgel daily with meal",
    zh: {
      product_name: "Vitamin D3 1000 IU 軟膠囊",
      plain_summary:
        "呢樽係維他命 D3，主要幫身體吸收鈣質，對骨骼同牙齒健康好重要。",
      dosage: "每日 1 粒軟膠囊，隨餐（飯後）食，最好有少少油脂一齊食。",
      key_ingredients: ["Vitamin D3", "Cholecalciferol", "MCT Oil"],
      precautions: [
        "唔好同其他含維他命 D 嘅補充品（例如 Multivitamin、魚油）一齊大量食，以免總攝入量過高。",
        "如果有腎病、高血鈣或正在服食抗凝血藥，請先問醫生。",
      ],
    },
    en: {
      product_name: "Vitamin D3 1000 IU Softgels",
      plain_summary:
        "This is Vitamin D3, which helps your body absorb calcium and supports healthy bones and teeth.",
      dosage: "Take 1 softgel once daily with a meal (after food), ideally with some dietary fat.",
      key_ingredients: ["Vitamin D3", "Cholecalciferol", "MCT Oil"],
      precautions: [
        "Do not take with other Vitamin D-containing supplements (e.g. multivitamins, fish oil) without checking your total daily amount.",
        "Ask your doctor first if you have kidney disease, high blood calcium, or take blood thinners.",
      ],
    },
  },
  {
    id: "multivitamin",
    emoji: "💊",
    meta: {
      zh: "Multivitamin 綜合維他命",
      en: "Multivitamin Daily Tablet",
    },
    labelText:
      "Daily Multivitamin — 24 vitamins & minerals: Vitamin A, C, D, E, B1, B2, B6, B12, Folic Acid, Calcium, Magnesium, Zinc, Iron",
    zh: {
      product_name: "Multivitamin 綜合維他命（每日一粒）",
      plain_summary:
        "呢樽係綜合維他命，入面有多種維他命同礦物質，主要幫你補返平日飲食唔容易食到嘅營養。",
      dosage: "每日 1 粒，飯後用温水吞服。",
      key_ingredients: [
        "Multivitamin",
        "Vitamin D",
        "Calcium",
        "Magnesium",
        "Zinc",
        "Iron",
        "Folic Acid",
      ],
      precautions: [
        "已經含有 Vitamin D 同鈣，如果仲食緊 Vitamin D3、鈣片或者魚油，要留意重複攝取。",
        "含鐵質，盡量唔好同茶、咖啡、牛奶或者胃藥一齊食，會影響吸收。",
      ],
    },
    en: {
      product_name: "Multivitamin Daily Tablet",
      plain_summary:
        "A daily multivitamin with 24 vitamins and minerals to fill nutritional gaps you may not get from food.",
      dosage: "Take 1 tablet daily after a meal with water.",
      key_ingredients: [
        "Multivitamin",
        "Vitamin D",
        "Calcium",
        "Magnesium",
        "Zinc",
        "Iron",
        "Folic Acid",
      ],
      precautions: [
        "Contains Vitamin D and calcium — check for overlap if you already take Vitamin D3, calcium or fish oil.",
        "Contains iron; avoid taking it with tea, coffee, milk or antacids as they reduce absorption.",
      ],
    },
  },
  {
    id: "omega3",
    emoji: "🐟",
    meta: {
      zh: "Omega-3 Fish Oil 魚油",
      en: "Omega-3 Fish Oil 1000mg",
    },
    labelText: "Omega-3 Fish Oil 1000mg — EPA 180mg, DHA 120mg, Vitamin D3 200 IU per capsule",
    zh: {
      product_name: "Omega-3 魚油 1000mg 軟膠囊",
      plain_summary: "呢樽係魚油，主要含 Omega-3（EPA 同 DHA），幫心臟同腦部健康。",
      dosage: "每日 1 粒，飯後食，減少魚腥味同腸胃不適。",
      key_ingredients: ["Omega-3", "EPA", "DHA", "Vitamin D3"],
      precautions: [
        "呢樽魚油本身含有少量 Vitamin D3，如果同時食緊 Vitamin D 補充品或者綜合維他命，請向藥劑師確認總攝入量。",
        "正在服用薄血藥（如 Aspirin、Warfarin）或者準備做手術嘅人，請先諮詢醫生。",
        "如果對魚類過敏，請先諮詢醫護人員。",
      ],
    },
    en: {
      product_name: "Omega-3 Fish Oil 1000mg Softgels",
      plain_summary:
        "Fish oil providing Omega-3 (EPA and DHA) for heart and brain health.",
      dosage: "Take 1 softgel daily after a meal to reduce fishy aftertaste and stomach upset.",
      key_ingredients: ["Omega-3", "EPA", "DHA", "Vitamin D3"],
      precautions: [
        "This fish oil already contains a little Vitamin D3 — if you also take a Vitamin D supplement or multivitamin, check your total intake with a pharmacist.",
        "People on blood-thinning medication (e.g. Aspirin, Warfarin) or preparing for surgery should ask their doctor first.",
        "If you are allergic to fish, consult a healthcare professional first.",
      ],
    },
  },
  {
    id: "calcium-d3",
    emoji: "🦴",
    meta: {
      zh: "Calcium + D3 鈣+D3",
      en: "Calcium + D3 600mg",
    },
    labelText: "Calcium Carbonate 600mg + Vitamin D3 400 IU per tablet, 2 tablets daily",
    zh: {
      product_name: "Calcium + Vitamin D3 鈣片",
      plain_summary: "呢樽係鈣片加維他命 D3，主要幫骨骼同牙齒健康。",
      dosage: "每日 2 粒，飯後分開兩次食，每次 1 粒，吸收會好啲。",
      key_ingredients: ["Calcium", "Vitamin D3"],
      precautions: [
        "呢樽同時含有鈣同維他命 D3，如果已經食緊綜合維他命、Vitamin D3 或魚油，好大機會重複，請向藥劑師確認每日總攝取量。",
        "有腎結石病史或高血鈣嘅人，未問過醫生前唔好自行補充。",
      ],
    },
    en: {
      product_name: "Calcium + Vitamin D3 Tablets",
      plain_summary: "Calcium carbonate with Vitamin D3 to support healthy bones and teeth.",
      dosage: "Take 1 tablet twice daily after meals (2 tablets in total per day) for better absorption.",
      key_ingredients: ["Calcium", "Vitamin D3"],
      precautions: [
        "This bottle contains both calcium and Vitamin D3. If you already take a multivitamin, Vitamin D3 or fish oil, overlap is very likely — confirm your total daily intake with a pharmacist.",
        "Do not self-supplement without asking your doctor if you have a history of kidney stones or high blood calcium.",
      ],
    },
  },
];
