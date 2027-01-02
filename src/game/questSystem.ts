import { getOuterSealCount, WORLD_CLUES } from './puzzleLogic';
import {
  BiomeId,
  EndingType,
  InventoryItem,
  PuzzleProgress,
  ShrineId,
  StoryFlags,
} from './types';

export interface SecretShrineMeta {
  id: ShrineId;
  name: string;
  tifinagh: string;
  biome: BiomeId;
  x: number;
  z: number;
  loreTitle: string;
  loreText: string;
  blessingText: string;
}

export const SECRET_SHRINES: SecretShrineMeta[] = [
  {
    id: 'shrine_cedar',
    name: 'مذبح الأرز الغارق',
    tifinagh: 'ⴰⵙⴰⴳⵎ ⵏ ⵉⴷⴳⵍ',
    biome: 'cedar_forest',
    x: -66,
    z: 20,
    loreTitle: 'عهد جذور الأرز',
    loreText:
      '«عندما جفت العيون الأولى، غرس البنّاؤون الأوائل بذور الأرز فوق عروق النحاس لتمتص ارتجاف الصدع وتُهدئ أنفاس الأرض.»',
    blessingText: 'تبدّد جزء من الرهبة وانتعشت صحتك ودفؤك (+25 صحة).',
  },
  {
    id: 'shrine_waterfall',
    name: 'مغارة الشلال الخفية',
    tifinagh: 'ⵉⴼⵔⵉ ⵏ ⵡⴰⵎⴰⵏ',
    biome: 'valley_waterfall',
    x: 68,
    z: 6,
    loreTitle: 'نشيد الماء والنجوم',
    loreText:
      '«كان رعاة الأطلس يقيسون انعكاس سهيل (أمانار) في حوض هذا الشلال ليعرفوا موعد الشتاء وموعد إغلاق بوابة الكهف.»',
    blessingText: 'انتعشت قواك وشُحنت بطارية أدواتك بالكامل.',
  },
  {
    id: 'shrine_snow',
    name: 'مرصد القمم العتيق',
    tifinagh: 'ⵜⵉⵥⵕⵉ ⵏ ⵉⴷⵔⴰⵔⵏ',
    biome: 'snow_mountains',
    x: -64,
    z: -56,
    loreTitle: 'شهادة الراعي الأخير',
    loreText:
      '«وحدها الحقيقة الكاملة تُطفئ الصدع بلا تضحية؛ من يوقظ المزارات الثلاثة ويقرأ شهادة الأجداد يُعيد توازن أمانار إلى السماء.»',
    blessingText: 'تبدّد الصقيع عن جسدك وتوهّجت التميمة الأمازيغية بدفء القمم.',
  },
];

export interface TrailBrazierMeta {
  id: string;
  name: string;
  biome: BiomeId;
  x: number;
  z: number;
}

export const TRAIL_BRAZIERS: TrailBrazierMeta[] = [
  { id: 'brazier_village_gate', name: 'موقد بوابة القصبة', biome: 'village', x: -12, z: 24 },
  { id: 'brazier_cedar_trail', name: 'موقد ممر الأرز', biome: 'cedar_forest', x: -34, z: 16 },
  { id: 'brazier_valley_bridge', name: 'موقد جسر الوادي', biome: 'valley_waterfall', x: 30, z: 14 },
  { id: 'brazier_snow_ascent', name: 'موقد مرتفع الثلج', biome: 'snow_mountains', x: -28, z: -26 },
  { id: 'brazier_fog_watch', name: 'موقد حافة الضباب', biome: 'fog_region', x: 30, z: -26 },
];

export interface SupplyChestMeta {
  id: string;
  name: string;
  biome: BiomeId;
  x: number;
  z: number;
  rewardItems: InventoryItem[];
}

export const SUPPLY_CHESTS: SupplyChestMeta[] = [
  {
    id: 'chest_village_watch',
    name: 'صندوق شرفة القصبة',
    biome: 'village',
    x: 15,
    z: 27,
    rewardItems: [
      {
        id: 'atlas_thyme',
        name: 'زعتر الأطلس البري',
        category: 'resource',
        quantity: 2,
        description: 'أعشاب جبلية عطرية تُستخدم في تحضير المراهم والشاي الدافئ.',
      },
      {
        id: 'cedar_resin',
        name: 'راتنج الأرز العتيق',
        category: 'resource',
        quantity: 1,
        description: 'عصارة صمغية نادرة من أشجار الأرز المعمّرة لإشعال الشعلات وتطهير الجروح.',
      },
    ],
  },
  {
    id: 'chest_cedar_camp',
    name: 'صندوق المخيم المهجور',
    biome: 'cedar_forest',
    x: -54,
    z: 26,
    rewardItems: [
      {
        id: 'cedar_resin',
        name: 'راتنج الأرز العتيق',
        category: 'resource',
        quantity: 2,
        description: 'عصارة صمغية نادرة من أشجار الأرز المعمّرة لإشعال الشعلات وتطهير الجروح.',
      },
      {
        id: 'item_cell_charge',
        name: 'خلية شحن يدوية',
        category: 'resource',
        quantity: 1,
        description: 'بطارية احتياطية لشحن كشّاف الإشارة وكاشف الآثار.',
        effectText: 'تشحن +60% من البطارية',
      },
    ],
  },
  {
    id: 'chest_valley_ruin',
    name: 'صندوق قناطر الوادي',
    biome: 'valley_waterfall',
    x: 58,
    z: 24,
    rewardItems: [
      {
        id: 'atlas_thyme',
        name: 'زعتر الأطلس البري',
        category: 'resource',
        quantity: 2,
        description: 'أعشاب جبلية عطرية تُستخدم في تحضير المراهم والشاي الدافئ.',
      },
      {
        id: 'quartz_shard',
        name: 'شظية مرو متوهجة',
        category: 'resource',
        quantity: 2,
        description: 'بلورة جبلية مشحونة تُستخدم في صناعة خلايا الطاقة وشعلات الإشارة.',
      },
    ],
  },
  {
    id: 'chest_snow_ridge',
    name: 'صندوق بعثة الثلوج',
    biome: 'snow_mountains',
    x: -52,
    z: -32,
    rewardItems: [
      {
        id: 'quartz_shard',
        name: 'شظية مرو متوهجة',
        category: 'resource',
        quantity: 2,
        description: 'بلورة جبلية مشحونة تُستخدم في صناعة خلايا الطاقة وشعلات الإشارة.',
      },
      {
        id: 'item_spiced_tea',
        name: 'قارورة شاي النعناع والميرمية',
        category: 'resource',
        quantity: 1,
        description: 'قارورة نحاسية معزولة تحفظ منقوعاً جبلياً دافئاً.',
        effectText: 'تمنح +4.5°م دفئاً و +50 طاقة تحمّل',
      },
    ],
  },
];

export type QuestCategory = 'main' | 'side' | 'secret';

export interface QuestStatus {
  id: string;
  title: string;
  category: QuestCategory;
  giver: string;
  description: string;
  progress: number;
  target: number;
  completed: boolean;
  rewardText: string;
  markerX?: number;
  markerZ?: number;
}

export function evaluateQuests(
  story: StoryFlags,
  puzzles: PuzzleProgress
): QuestStatus[] {
  const outerSeals =
    (puzzles.solved.village_hidden_door ? 1 : 0) + getOuterSealCount(puzzles);
  const validBrazierIds = new Set(TRAIL_BRAZIERS.map((b) => b.id));
  const uniqueLitBraziers = new Set(story.litBraziers.filter((id) => validBrazierIds.has(id))).size;
  const validChestIds = new Set(SUPPLY_CHESTS.map((c) => c.id));
  const uniqueOpenedChests = new Set(story.openedChests.filter((id) => validChestIds.has(id))).size;
  const validClueIds = new Set(WORLD_CLUES.map((c) => c.id));
  const uniqueCluesCount = new Set(
    story.foundClues.filter((id) => validClueIds.has(id))
  ).size;
  const validShrineIds = new Set(SECRET_SHRINES.map((s) => s.id));
  const uniqueShrinesCount = new Set(
    story.discoveredShrines.filter((id) => validShrineIds.has(id))
  ).size;

  const mainQuests: QuestStatus[] = [
    {
      id: 'main_speak_taslit',
      title: 'نداء تيزي ن إغرم',
      category: 'main',
      giver: 'تسليت — شيخة القرية',
      description: 'تحدّث إلى تسليت قرب موقد القرية لمعرفة سر اختفاء عائلتك والأختام الخمسة.',
      progress: story.metTaslit ? 1 : 0,
      target: 1,
      completed: story.metTaslit,
      rewardText: 'إرشاد إلى الأختام الخمسة',
      markerX: -4,
      markerZ: 34,
    },
    {
      id: 'main_five_seals',
      title: 'أختام الأطلس الخمسة',
      category: 'main',
      giver: 'القصة الرئيسية',
      description: 'حلّ الألغاز القديمة في القصبة، غابة الأرز، وادي الشلال، جبال الثلج، وإقليم الضباب.',
      progress: outerSeals,
      target: 5,
      completed: outerSeals >= 5,
      rewardText: 'إضعاف قفل بوابة الكهوف',
    },
    {
      id: 'main_cave_gate',
      title: 'بوابة تيفيناغ السفلية',
      category: 'main',
      giver: 'القصة الرئيسية',
      description: 'رتّب رموز ⴰ ⵎ ⵏ ⵔ عند بوابة الكهف الشمالي واهبط نحو المدينة العتيقة.',
      progress: puzzles.caveGateOpen ? 1 : 0,
      target: 1,
      completed: puzzles.caveGateOpen,
      rewardText: 'العبور إلى مدينة أمانار المنسية',
      markerX: 0,
      markerZ: -18,
    },
    {
      id: 'main_amanar_seal',
      title: 'إغلاق صدع أمانار',
      category: 'main',
      giver: 'الحارس العتيق',
      description: 'فعّل قنوات الطاقة الثلاث داخل المدينة السفلية وأعد توازن الأسطرلاب العتيق.',
      progress: puzzles.cityConduits.filter(Boolean).length,
      target: 3,
      completed: puzzles.solved.city_amanar_seal,
      rewardText: 'حسم مصير الجبال وإنهاء الرحلة',
      markerX: 0,
      markerZ: -88,
    },
  ];

  const sideQuests: QuestStatus[] = [
    {
      id: 'side_braziers',
      title: 'درب المواقد المطفأة',
      category: 'side',
      giver: 'إدير — راعي القمم',
      description: 'أشعل المواقد الخمسة المنطفئة على الممرات الجبلية لطرد البرد والظلال وتأمين طريق المسافرين.',
      progress: uniqueLitBraziers,
      target: TRAIL_BRAZIERS.length,
      completed: uniqueLitBraziers >= TRAIL_BRAZIERS.length,
      rewardText: 'دفء دائم على الممرات وتقليص الرهبة',
      markerX: 25,
      markerZ: 22,
    },
    {
      id: 'side_aksel_expedition',
      title: 'صناديق البعثة المفقودة',
      category: 'side',
      giver: 'أكسل — الباحث الميداني',
      description: 'اعثر على صناديق الإمداد الأربعة المتناثرة في القمم والوديان واستخدم مكوناتها للتصنيع الميداني.',
      progress: uniqueOpenedChests,
      target: SUPPLY_CHESTS.length,
      completed: uniqueOpenedChests >= SUPPLY_CHESTS.length,
      rewardText: 'موارد نادرة للتصنيع والبقاء',
      markerX: -46,
      markerZ: 22,
    },
    {
      id: 'side_archive_clues',
      title: 'رسائل العائلة والمخطوطات',
      category: 'side',
      giver: 'دفتر أيور',
      description: 'اجمع الشواهد والرسائل العشرة المخبأة في أرجاء الأطلس المتوسط لكشف ما جرى لوالد أيور.',
      progress: uniqueCluesCount,
      target: 10,
      completed: uniqueCluesCount >= 10,
      rewardText: 'فتح الحقيقة الكاملة في النهاية',
    },
  ];

  const secretQuests: QuestStatus[] = [
    {
      id: 'secret_shrines',
      title: 'مزارات أمانار الثلاثة المخفية',
      category: 'secret',
      giver: 'أسرار الأطلس',
      description: 'اكتشف المزارات الأمازيغية الثلاثة السرية (مذبح الأرز، مغارة الشلال، مرصد الثلوج) لفتح النهاية الحقيقية.',
      progress: uniqueShrinesCount,
      target: SECRET_SHRINES.length,
      completed: uniqueShrinesCount >= SECRET_SHRINES.length,
      rewardText: 'فتح «النهاية الحقيقية — يقظة أمانار»',
    },
  ];

  return [...mainQuests, ...sideQuests, ...secretQuests];
}

export interface CraftRecipe {
  id: string;
  name: string;
  description: string;
  ingredients: { itemId: string; label: string; count: number }[];
  output: InventoryItem;
}

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'craft_warm_tea',
    name: 'قارورة شاي النعناع والميرمية',
    description: 'منقوع جبلي ساخن يطرد الصقيع ويجدد التحمل بسرعة.',
    ingredients: [{ itemId: 'atlas_thyme', label: 'زعتر الأطلس البري', count: 1 }],
    output: {
      id: 'item_spiced_tea',
      name: 'قارورة شاي النعناع والميرمية',
      category: 'resource',
      quantity: 1,
      description: 'قارورة نحاسية معزولة تحفظ منقوعاً جبلياً دافئاً.',
      effectText: 'تمنح +4.5°م دفئاً و +50 طاقة تحمّل',
    },
  },
  {
    id: 'craft_salve',
    name: 'مرهم زعتر الأطلس',
    description: 'ضماد علاجي قوي يُعالج الجروح العميقة ويُهدئ التوتر.',
    ingredients: [
      { itemId: 'atlas_thyme', label: 'زعتر الأطلس البري', count: 1 },
      { itemId: 'cedar_resin', label: 'راتنج الأرز العتيق', count: 1 },
    ],
    output: {
      id: 'item_thyme_salve',
      name: 'مرهم زعتر الأطلس',
      category: 'resource',
      quantity: 1,
      description: 'زعتر جبلي برّي مسحوق مع راتنج الأرز لتضميد الجراح.',
      effectText: 'يستعيد +38 من الصحة',
    },
  },
  {
    id: 'craft_battery',
    name: 'خلية شحن يدوية',
    description: 'بلورة مرو متوهجة ملفوفة براتنج موصل لشحن الكشاف والكاشف.',
    ingredients: [
      { itemId: 'quartz_shard', label: 'شظية مرو متوهجة', count: 1 },
      { itemId: 'cedar_resin', label: 'راتنج الأرز العتيق', count: 1 },
    ],
    output: {
      id: 'item_cell_charge',
      name: 'خلية شحن يدوية',
      category: 'resource',
      quantity: 1,
      description: 'بطارية احتياطية لشحن كشّاف الإشارة وكاشف الآثار.',
      effectText: 'تشحن +60% من البطارية',
    },
  },
];

export function canCraftRecipe(inventory: InventoryItem[], recipeId: string): boolean {
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  return recipe.ingredients.every((ing) => {
    const held = inventory
      .filter((i) => i.id === ing.itemId)
      .reduce((sum, i) => sum + Math.max(0, i.quantity), 0);
    return held >= ing.count;
  });
}

export function craftRecipe(
  inventory: InventoryItem[],
  recipeId: string
): { nextInventory: InventoryItem[]; craftedName: string | null } {
  const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
  if (!recipe || !canCraftRecipe(inventory, recipeId)) {
    return { nextInventory: inventory, craftedName: null };
  }

  let next = inventory.map((item) => ({ ...item }));
  for (const ing of recipe.ingredients) {
    let remaining = ing.count;
    for (let i = 0; i < next.length && remaining > 0; i++) {
      if (next[i].id !== ing.itemId || next[i].quantity <= 0) continue;
      const take = Math.min(next[i].quantity, remaining);
      next[i].quantity -= take;
      remaining -= take;
    }
  }
  next = next.filter((i) => i.quantity > 0 || i.category !== 'resource');

  const outIdx = next.findIndex((i) => i.id === recipe.output.id);
  if (outIdx >= 0) {
    next[outIdx].quantity += recipe.output.quantity;
  } else {
    next.push({ ...recipe.output });
  }
  return { nextInventory: next, craftedName: recipe.output.name };
}

export function evaluateEnding(
  story: StoryFlags,
  puzzles: PuzzleProgress
): EndingType {
  if (!puzzles.solved.city_amanar_seal) return 'none';
  const knownShrineIds = new Set(SECRET_SHRINES.map((s) => s.id));
  const uniqueValidShrines = new Set(
    story.discoveredShrines.filter((id) => knownShrineIds.has(id))
  );
  const validClueIds = new Set(WORLD_CLUES.map((c) => c.id));
  const uniqueClues = new Set(
    story.foundClues.filter((id) => validClueIds.has(id))
  );
  const allShrines = uniqueValidShrines.size >= SECRET_SHRINES.length;
  const deepLore = uniqueClues.size >= 7;
  if (allShrines && deepLore) {
    return 'true_awakening';
  }
  return 'standard_seal';
}

export interface ClimbLedge {
  id: string;
  label: string;
  baseX: number;
  baseZ: number;
  topX: number;
  topY: number;
  topZ: number;
  platformHeight: number;
  facingYaw: number;
  radius: number;
}

export const WORLD_CLIMB_LEDGES: ClimbLedge[] = [
  {
    id: 'ledge_village_terrace',
    label: 'تسلق شرفة برج القصبة',
    baseX: 13.0,
    baseZ: 29.6,
    topX: 15.0,
    topY: 0,
    topZ: 27.0,
    platformHeight: 2.35,
    facingYaw: Math.PI * 0.78,
    radius: 3.0,
  },
  {
    id: 'ledge_cedar_shrine',
    label: 'تسلق مصطبة مذبح الأرز',
    baseX: -63.0,
    baseZ: 21.8,
    topX: -66.0,
    topY: 0,
    topZ: 20.0,
    platformHeight: 2.2,
    facingYaw: -Math.PI * 0.65,
    radius: 3.2,
  },
  {
    id: 'ledge_valley_overlook',
    label: 'تسلق جرف الشلال',
    baseX: 64.5,
    baseZ: 8.2,
    topX: 68.0,
    topY: 0,
    topZ: 6.0,
    platformHeight: 2.3,
    facingYaw: Math.PI * 0.65,
    radius: 3.3,
  },
  {
    id: 'ledge_snow_observatory',
    label: 'تسلق درج مرصد القمم',
    baseX: -61.0,
    baseZ: -53.5,
    topX: -64.0,
    topY: 0,
    topZ: -56.0,
    platformHeight: 2.4,
    facingYaw: -Math.PI * 0.75,
    radius: 3.3,
  },
];

export function findNearestClimbLedge(
  playerX: number,
  playerZ: number,
  ledges: ClimbLedge[] = WORLD_CLIMB_LEDGES
): ClimbLedge | null {
  let best: ClimbLedge | null = null;
  let bestDist = Infinity;
  for (const l of ledges) {
    const d = Math.hypot(playerX - l.baseX, playerZ - l.baseZ);
    if (d <= l.radius && d < bestDist) {
      bestDist = d;
      best = l;
    }
  }
  return best;
}

export interface DetectorWeatherModulation {
  rangeScale: number;
  pingIntervalScale: number;
  signalJitter: number;
}

/**
 * Pure, NaN-safe atmospheric modulation for the Amazigh Artifact Detector.
 * Dense fog extends resonance reach so the detector acts as a lifeline when sight fails,
 * while mountain storms tighten pulse cadence and add subtle atmospheric static.
 */
export function computeDetectorWeatherModulation(
  weatherVisibilityRaw: number,
  stormIntensityRaw = 0
): DetectorWeatherModulation {
  const visibility = Number.isFinite(weatherVisibilityRaw)
    ? Math.max(0.25, Math.min(1, weatherVisibilityRaw))
    : 1;
  const storm = Number.isFinite(stormIntensityRaw)
    ? Math.max(0, Math.min(1, stormIntensityRaw))
    : 0;

  const fogDepth = 1 - visibility; // 0..0.75
  const rangeScale = Math.min(1.18, 1 + fogDepth * 0.24);
  const pingIntervalScale = Math.max(0.76, 1 - fogDepth * 0.14 - storm * 0.14);
  const signalJitter = Math.min(0.18, storm * 0.12 + fogDepth * 0.08);

  return { rangeScale, pingIntervalScale, signalJitter };
}

export interface DetectorReading {
  strength: number;
  relativeAngleRad: number | null;
  distanceMeters: number | null;
  targetKind: 'shrine' | 'clue' | 'creature' | null;
}

/**
 * Pure directional Artifact Detector reading across undiscovered clues,
 * secret shrines, and active creatures within maxRange (default 48m).
 * Returns signed relativeAngleRad (-PI..PI) where 0 = straight ahead of playerYaw,
 * positive = clockwise/right, negative = counter-clockwise/left.
 */
export function computeDetectorReading(
  playerX: number,
  playerZ: number,
  playerYaw: number,
  foundClues: readonly string[],
  discoveredShrines: readonly string[],
  creatures: readonly { x: number; z: number; state: string }[],
  maxRange = 48,
  weatherMod?: { weatherVisibility: number; stormIntensity?: number }
): DetectorReading {
  const px = Number.isFinite(playerX) ? playerX : 0;
  const pz = Number.isFinite(playerZ) ? playerZ : 0;
  const yaw = Number.isFinite(playerYaw) ? playerYaw : 0;
  const baseRange = Number.isFinite(maxRange) && maxRange > 1 ? maxRange : 48;
  const mod = weatherMod
    ? computeDetectorWeatherModulation(weatherMod.weatherVisibility, weatherMod.stormIntensity ?? 0)
    : null;
  const range = mod ? baseRange * mod.rangeScale : baseRange;

  const foundClueSet = new Set(foundClues);
  const foundShrineSet = new Set(discoveredShrines);

  let bestDist = range;
  let bestX: number | null = null;
  let bestZ: number | null = null;
  let bestKind: 'shrine' | 'clue' | 'creature' | null = null;

  for (const shrine of SECRET_SHRINES) {
    if (foundShrineSet.has(shrine.id)) continue;
    const d = Math.hypot(shrine.x - px, shrine.z - pz);
    if (d < bestDist) {
      bestDist = d;
      bestX = shrine.x;
      bestZ = shrine.z;
      bestKind = 'shrine';
    }
  }

  for (const clue of WORLD_CLUES) {
    if (foundClueSet.has(clue.id)) continue;
    const d = Math.hypot(clue.x - px, clue.z - pz);
    if (d < bestDist) {
      bestDist = d;
      bestX = clue.x;
      bestZ = clue.z;
      bestKind = 'clue';
    }
  }

  for (const cr of creatures) {
    if (cr.state === 'banished') continue;
    const d = Math.hypot(cr.x - px, cr.z - pz);
    if (d < bestDist) {
      bestDist = d;
      bestX = cr.x;
      bestZ = cr.z;
      bestKind = 'creature';
    }
  }

  if (bestX === null || bestZ === null || bestKind === null) {
    return {
      strength: 0,
      relativeAngleRad: null,
      distanceMeters: null,
      targetKind: null,
    };
  }

  const dx = bestX - px;
  const dz = bestZ - pz;
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const fwdDot = dx * fwdX + dz * fwdZ;
  const rightDot = dx * rightX + dz * rightZ;
  const relativeAngleRad = Math.atan2(rightDot, fwdDot);

  return {
    strength: Math.max(0, Math.min(1, 1 - bestDist / range)),
    relativeAngleRad,
    distanceMeters: Math.round(bestDist),
    targetKind: bestKind,
  };
}

export interface ExpeditionCompletionSummary {
  percent: number;
  rankTitle: string;
  badges: string[];
}

/**
 * Pure weighted expedition completion calculator for the GameOver / Victory screen.
 */
export function computeExpeditionCompletion(stats: {
  sealsSolved: number;
  sealsTotal: number;
  cluesFound: number;
  cluesTotal: number;
  shrinesFound: number;
  shrinesTotal: number;
  braziersLit: number;
  braziersTotal: number;
  chestsOpened: number;
  chestsTotal: number;
  regionsVisited: number;
  regionsTotal?: number;
}): ExpeditionCompletionSummary {
  const ratio = (done: number, total: number): number => {
    if (!Number.isFinite(done) || !Number.isFinite(total) || total <= 0) return 0;
    return Math.max(0, Math.min(1, done / total));
  };

  const weighted =
    ratio(stats.sealsSolved, stats.sealsTotal) * 0.32 +
    ratio(stats.cluesFound, stats.cluesTotal) * 0.2 +
    ratio(stats.shrinesFound, stats.shrinesTotal) * 0.18 +
    ratio(stats.braziersLit, stats.braziersTotal) * 0.1 +
    ratio(stats.chestsOpened, stats.chestsTotal) * 0.1 +
    ratio(stats.regionsVisited, stats.regionsTotal ?? 7) * 0.1;

  const percent = Math.round(Math.max(0, Math.min(100, weighted * 100)));
  const rankTitle =
    percent >= 95
      ? 'حارس أمانار الأسطوري'
      : percent >= 75
        ? 'خبير قمم الأطلس'
        : percent >= 45
          ? 'مستكشف الجبال'
          : 'عابر الضباب';

  const badges: string[] = [];
  if (ratio(stats.sealsSolved, stats.sealsTotal) >= 1) badges.push('فاتح الأختام');
  if (ratio(stats.shrinesFound, stats.shrinesTotal) >= 1) badges.push('كاشف المزارات');
  if (ratio(stats.braziersLit, stats.braziersTotal) >= 1) badges.push('حارس المواقد');
  if (ratio(stats.cluesFound, stats.cluesTotal) >= 1) badges.push('حافظ الحكايا');
  if (ratio(stats.regionsVisited, stats.regionsTotal ?? 7) >= 1) badges.push('رحّالة الأطلس');

  return { percent, rankTitle, badges };
}

export interface PuzzleLocationEntry {
  id: keyof PuzzleProgress['solved'];
  title: string;
  biomeTitle: string;
  x: number;
  z: number;
}

export const PUZZLE_LOCATIONS: PuzzleLocationEntry[] = [
  { id: 'village_hidden_door', title: 'باب المخزن السري', biomeTitle: 'القرية الجبلية المهجورة', x: 8.2, z: 26.8 },
  { id: 'forest_light_mirrors', title: 'مرايا الضوء في الأرز', biomeTitle: 'غابة الأرز العتيقة', x: -46, z: 4 },
  { id: 'valley_water_sluices', title: 'بوابات قناة المياه', biomeTitle: 'الوادي والشلالات', x: 54, z: 15 },
  { id: 'snow_sound_chimes', title: 'أجراس الرياح الجبلية', biomeTitle: 'جبال الثلوج العالية', x: -34, z: -52 },
  { id: 'fog_beacon_runes', title: 'منارات الضباب الثلاث', biomeTitle: 'إقليم الضباب الكثيف', x: 46, z: -42 },
  { id: 'cave_tifinagh_lock', title: 'بوابة تيفيناغ الصخرية', biomeTitle: 'الكهوف الجوفية المظلمة', x: 0, z: -53.2 },
  { id: 'city_amanar_seal', title: 'ختم أمانار الأعظم', biomeTitle: 'المدينة الجوفية العتيقة', x: 0, z: -84 },
];

export interface NearestPuzzleHint {
  id: keyof PuzzleProgress['solved'];
  title: string;
  biomeTitle: string;
  distanceMeters: number;
  directionLabel: string;
  x: number;
  z: number;
}

/**
 * Converts a 2D world offset (dx, dz) where -Z is North and +X is East into an 8-point Arabic compass label.
 */
export function getArabicCompassDirection(dx: number, dz: number): string {
  if (!Number.isFinite(dx) || !Number.isFinite(dz) || Math.hypot(dx, dz) < 0.01) {
    return 'في موقعك';
  }
  // Angle in degrees where 0° = North (-Z), 90° = East (+X), 180° = South (+Z), 270° = West (-X)
  const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  const labels = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];
  return labels[Math.round(deg / 45) % 8];
}

/**
 * Finds the nearest unsolved accessible puzzle from (rawX, rawZ) with distance and Arabic compass direction.
 */
export function findNearestUnsolvedPuzzle(
  rawX: number,
  rawZ: number,
  puzzles: PuzzleProgress
): NearestPuzzleHint | null {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const z = Number.isFinite(rawZ) ? rawZ : 0;
  let best: PuzzleLocationEntry | null = null;
  let bestDist = Infinity;

  for (const loc of PUZZLE_LOCATIONS) {
    if (puzzles.solved[loc.id]) continue;
    if (loc.id === 'city_amanar_seal' && !puzzles.caveGateOpen) continue;
    const d = Math.hypot(loc.x - x, loc.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = loc;
    }
  }
  if (!best) return null;
  return {
    id: best.id,
    title: best.title,
    biomeTitle: best.biomeTitle,
    distanceMeters: Math.max(0, Math.round(bestDist)),
    directionLabel: getArabicCompassDirection(best.x - x, best.z - z),
    x: best.x,
    z: best.z,
  };
}

export interface PuzzleSummaryItem {
  id: keyof PuzzleProgress['solved'];
  title: string;
  biomeTitle: string;
  solved: boolean;
  locked: boolean;
}

export interface PuzzleProgressSummary {
  solvedCount: number;
  totalCount: number;
  items: PuzzleSummaryItem[];
}

/**
 * Summarizes solved, available, and cave-gated puzzles across all 7 regions for the Journal UI.
 */
export function summarizePuzzleProgress(puzzles: PuzzleProgress): PuzzleProgressSummary {
  const items: PuzzleSummaryItem[] = PUZZLE_LOCATIONS.map((loc) => ({
    id: loc.id,
    title: loc.title,
    biomeTitle: loc.biomeTitle,
    solved: Boolean(puzzles.solved[loc.id]),
    locked: loc.id === 'city_amanar_seal' && !puzzles.caveGateOpen,
  }));
  const solvedCount = items.filter((item) => item.solved).length;
  return {
    solvedCount,
    totalCount: items.length,
    items,
  };
}

export type ExpeditionMilestoneKind = 'puzzle' | 'shrine' | 'brazier' | 'clue';

export interface ExpeditionMilestone {
  kind: ExpeditionMilestoneKind;
  kindLabel: string;
  id: string;
  title: string;
  distanceMeters: number;
  directionLabel: string;
  x: number;
  z: number;
}

/**
 * Pure, NaN-safe evaluator that selects the nearest remaining exploration milestone
 * (unsolved puzzle, undiscovered secret shrine, unlit trail brazier, or unfound clue)
 * with rounded distance and Arabic compass direction.
 */
export function computeNextExpeditionMilestone(
  rawX: number,
  rawZ: number,
  story: StoryFlags,
  puzzles: PuzzleProgress
): ExpeditionMilestone | null {
  const x = Number.isFinite(rawX) ? rawX : 0;
  const z = Number.isFinite(rawZ) ? rawZ : 0;

  const candidates: Array<{
    kind: ExpeditionMilestoneKind;
    kindLabel: string;
    id: string;
    title: string;
    x: number;
    z: number;
  }> = [];

  for (const loc of PUZZLE_LOCATIONS) {
    if (puzzles.solved[loc.id]) continue;
    if (loc.id === 'city_amanar_seal' && !puzzles.caveGateOpen) continue;
    candidates.push({
      kind: 'puzzle',
      kindLabel: 'لغز وختم',
      id: loc.id,
      title: loc.title,
      x: loc.x,
      z: loc.z,
    });
  }

  for (const s of SECRET_SHRINES) {
    if (story.discoveredShrines.includes(s.id)) continue;
    candidates.push({
      kind: 'shrine',
      kindLabel: 'مزار سري',
      id: s.id,
      title: s.name,
      x: s.x,
      z: s.z,
    });
  }

  for (const b of TRAIL_BRAZIERS) {
    if (story.litBraziers.includes(b.id)) continue;
    candidates.push({
      kind: 'brazier',
      kindLabel: 'موقد درب',
      id: b.id,
      title: b.name,
      x: b.x,
      z: b.z,
    });
  }

  for (const c of WORLD_CLUES) {
    if (story.foundClues.includes(c.id)) continue;
    candidates.push({
      kind: 'clue',
      kindLabel: 'شاهد أثري',
      id: c.id,
      title: c.title,
      x: c.x,
      z: c.z,
    });
  }

  let best: (typeof candidates)[number] | null = null;
  let bestDist = Infinity;
  for (const cand of candidates) {
    const d = Math.hypot(cand.x - x, cand.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = cand;
    }
  }
  if (!best) return null;

  return {
    kind: best.kind,
    kindLabel: best.kindLabel,
    id: best.id,
    title: best.title,
    distanceMeters: Math.max(0, Math.round(bestDist)),
    directionLabel: getArabicCompassDirection(best.x - x, best.z - z),
    x: best.x,
    z: best.z,
  };
}


export interface RegionalCompletionBadge {
  biome: BiomeId;
  badgeTitle: string;
  tier: 'unexplored' | 'exploring' | 'mastered';
  completedCount: number;
  totalCount: number;
  percent: number;
}

const REGIONAL_PUZZLE_MAP: Record<BiomeId, keyof PuzzleProgress['solved']> = {
  village: 'village_hidden_door',
  cedar_forest: 'forest_light_mirrors',
  valley_waterfall: 'valley_water_sluices',
  snow_mountains: 'snow_sound_chimes',
  fog_region: 'fog_beacon_runes',
  underground_caves: 'cave_tifinagh_lock',
  ancient_city: 'city_amanar_seal',
};

const REGIONAL_MASTER_BADGES: Record<BiomeId, string> = {
  village: 'حارس قصبة الأطلس',
  cedar_forest: 'رائد غابة الأرز',
  valley_waterfall: 'شاهد وادي الشلال',
  snow_mountains: 'قاهر قمم الثلج',
  fog_region: 'كاشف وادي الضباب',
  underground_caves: 'سالك أعماق الكهف',
  ancient_city: 'أمين مدينة أمانار',
};

/**
 * Pure, deterministic evaluator awarding an Arabic exploration completion badge
 * for each of the seven Middle Atlas biomes based on discovery, puzzles, shrines, and braziers.
 */
export function computeRegionalCompletionBadge(
  biome: BiomeId,
  story: StoryFlags,
  puzzles: PuzzleProgress
): RegionalCompletionBadge {
  const visitedList = Array.isArray(story?.visitedBiomes) ? story.visitedBiomes : [];
  const shrinesList = Array.isArray(story?.discoveredShrines) ? story.discoveredShrines : [];
  const braziersList = Array.isArray(story?.litBraziers) ? story.litBraziers : [];
  const solvedMap = puzzles?.solved ?? ({} as PuzzleProgress['solved']);

  let totalCount = 1; // biome visit
  let completedCount = visitedList.includes(biome) ? 1 : 0;

  const puzzleId = REGIONAL_PUZZLE_MAP[biome];
  if (puzzleId) {
    totalCount += 1;
    if (solvedMap[puzzleId]) completedCount += 1;
  }

  for (const s of SECRET_SHRINES) {
    if (s.biome === biome) {
      totalCount += 1;
      if (shrinesList.includes(s.id)) completedCount += 1;
    }
  }

  for (const b of TRAIL_BRAZIERS) {
    if (b.biome === biome) {
      totalCount += 1;
      if (braziersList.includes(b.id)) completedCount += 1;
    }
  }

  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const tier: 'unexplored' | 'exploring' | 'mastered' =
    completedCount <= 0
      ? 'unexplored'
      : completedCount >= totalCount
      ? 'mastered'
      : 'exploring';

  const badgeTitle =
    tier === 'mastered'
      ? REGIONAL_MASTER_BADGES[biome] ?? 'مستكشف الأطلس'
      : tier === 'exploring'
      ? 'قيد الاستكشاف'
      : 'إقليم مجهول';

  return {
    biome,
    badgeTitle,
    tier,
    completedCount,
    totalCount,
    percent,
  };
}


export interface StoryClueCompletionRate {
  foundCount: number;
  totalCount: number;
  percent: number;
  rankTitle: string;
  epilogueNote: string;
  isComplete: boolean;
}

/**
 * Pure, deduplicating evaluator for AMANAR's archaeological clues and hidden lore mastery.
 * Computes verified discovery percentage and an Arabic epilogue rank for the ending screen.
 */
export function computeStoryClueCompletionRate(story: StoryFlags): StoryClueCompletionRate {
  const validIds = new Set(WORLD_CLUES.map((c) => c.id));
  const rawFound = Array.isArray(story?.foundClues) ? story.foundClues : [];
  const uniqueValid = new Set<string>();
  for (const id of rawFound) {
    if (typeof id === 'string' && validIds.has(id)) {
      uniqueValid.add(id);
    }
  }

  const totalCount = WORLD_CLUES.length;
  const foundCount = uniqueValid.size;
  const percent = totalCount > 0 ? Math.round((foundCount / totalCount) * 100) : 0;
  const isComplete = totalCount > 0 && foundCount >= totalCount;

  let rankTitle = 'باحث مبتدئ';
  let epilogueNote = 'ما تزال أسرار كثيرة مدفونة تحت ثلوج الأطلس بانتظار من يكشفها.';
  if (isComplete) {
    rankTitle = 'أمين حقيقة أمانار الكاملة';
    epilogueNote = 'جمعتَ كل شواهد الأجداد وأعدتَ كتابة ذاكرة الجبل كاملةً للأجيال القادمة.';
  } else if (percent >= 70) {
    rankTitle = 'حافظ أسرار الأطلس';
    epilogueNote = 'أدركتَ جوهر المأساة القديمة ولم يبقَ سوى القليل ليكتمل السجلّ الأثري.';
  } else if (percent >= 35) {
    rankTitle = 'مؤرّخ الدرب';
    epilogueNote = 'التقطتَ خيوط القصة بين القصبة والغابة، لكن أعماق الكهف ما تزال تخفي البقية.';
  }

  return {
    foundCount,
    totalCount,
    percent,
    rankTitle,
    epilogueNote,
    isComplete,
  };
}


export interface ExpeditionReadinessBanner {
  score: number;
  readyForCaves: boolean;
  level: 'low' | 'caution' | 'ready';
  label: string;
  missingHint: string | null;
}

/**
 * Pure, NaN-safe pre-cave expedition readiness evaluator checking battery, warmth,
 * outer regional seals (>= 2), and Amazigh amulet status to give Ayyur an actionable Arabic banner.
 */
export function computeExpeditionReadinessBanner(params: {
  batteryRaw: number;
  temperatureRaw: number;
  outerSealsCountRaw: number;
  amuletEquipped: boolean;
}): ExpeditionReadinessBanner {
  const battery = Number.isFinite(params.batteryRaw) ? Math.max(0, Math.min(100, params.batteryRaw)) : 0;
  const temp = Number.isFinite(params.temperatureRaw) ? Math.max(25, Math.min(40, params.temperatureRaw)) : 36.5;
  const seals = Number.isFinite(params.outerSealsCountRaw)
    ? Math.max(0, Math.min(4, Math.floor(params.outerSealsCountRaw)))
    : 0;

  const hasSeals = seals >= 2;
  const hasBattery = battery >= 35;
  const hasWarmth = temp >= 34.0;
  const hasAmulet = Boolean(params.amuletEquipped);

  const rawScore =
    (hasSeals ? 25 : Math.round((seals / 2) * 20)) +
    (hasBattery ? 25 : Math.round((battery / 35) * 20)) +
    (hasWarmth ? 25 : 10) +
    (hasAmulet ? 25 : 0);
  const score = Math.max(0, Math.min(100, rawScore));

  const readyForCaves = hasSeals && hasBattery && hasWarmth;
  const level: 'low' | 'caution' | 'ready' =
    readyForCaves && hasAmulet ? 'ready' : readyForCaves ? 'caution' : 'low';

  let missingHint: string | null = null;
  if (!hasSeals) {
    missingHint = 'يلزم ختمَان إقليميان على الأقل لفتح بوابة الكهف';
  } else if (!hasBattery) {
    missingHint = 'اشحن البطارية فوق 35% قبل الهبوط للكهوف';
  } else if (!hasWarmth) {
    missingHint = 'استعد دفء جسدك قرب موقد قبل دخول الأعماق';
  } else if (!hasAmulet) {
    missingHint = 'قلّد التميمة الأمازيغية [6] للحماية من الظلال';
  }

  const label =
    level === 'ready'
      ? 'جاهز تماماً للهبوط إلى إفري ن تيلاس'
      : level === 'caution'
        ? 'جاهزية متوسطة · يُنصح بتقليد التميمة الأمازيغية'
        : 'تحضير ناقص قبل دخول الكهوف الجوفية';

  return { score, readyForCaves, level, label, missingHint };
}


export interface ObjectiveCompassBearingProfile {
  distanceMeters: number;
  relativeBearingDeg: number;
  isArrived: boolean;
  directionLabel: string;
}

/**
 * Pure, NaN-safe objective compass bearing evaluator for Ayyur's Arabic HUD compass.
 * Computes distance and normalized relative angle [-180..180] from Ayyur's heading
 * (yaw=0 facing -Z in Three.js) toward the active quest landmark.
 */
export function computeObjectiveCompassBearing(
  playerXRaw: number,
  playerZRaw: number,
  playerYawRadRaw: number,
  targetXRaw: number,
  targetZRaw: number
): ObjectiveCompassBearingProfile {
  const px = Number.isFinite(playerXRaw) ? playerXRaw : 0;
  const pz = Number.isFinite(playerZRaw) ? playerZRaw : 0;
  const tx = Number.isFinite(targetXRaw) ? targetXRaw : 0;
  const tz = Number.isFinite(targetZRaw) ? targetZRaw : 0;
  const yaw = Number.isFinite(playerYawRadRaw) ? playerYawRadRaw : 0;

  const dx = tx - px;
  const dz = tz - pz;
  const distanceMeters = Number(Math.hypot(dx, dz).toFixed(2));
  const isArrived = distanceMeters <= 4.5;

  if (isArrived) {
    return {
      distanceMeters,
      relativeBearingDeg: 0,
      isArrived: true,
      directionLabel: 'وصلت إلى الموقع',
    };
  }

  // Forward unit vector in Three.js when yaw = 0 is (0, -1), right is (+1, 0)
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);

  const forwardDot = dx * fx + dz * fz;
  const rightDot = dx * rx + dz * rz;
  const relativeBearingDeg = Number(
    ((Math.atan2(rightDot, forwardDot) * 180) / Math.PI).toFixed(2)
  );

  const absDeg = Math.abs(relativeBearingDeg);
  const directionLabel =
    absDeg <= 28
      ? 'أمامك مباشرة'
      : absDeg > 135
        ? 'خلفك'
        : relativeBearingDeg > 0
          ? 'إلى يمينك'
          : 'إلى يسارك';

  return {
    distanceMeters,
    relativeBearingDeg,
    isArrived: false,
    directionLabel,
  };
}


export interface BiomeDiscoveryRewardProfile {
  isNewDiscovery: boolean;
  xpBonus: number;
  discoveredCount: number;
  totalBiomes: number;
  explorationPct: number;
  isAllExplored: boolean;
  bannerTitle: string;
}

const KNOWN_BIOME_LABELS: Record<string, { label: string; xp: number }> = {
  village: { label: 'قرية أيت أمانار', xp: 150 },
  cedar_forest: { label: 'غابة الأرز المظلمة', xp: 150 },
  fog_region: { label: 'إقليم الضباب الصامت', xp: 150 },
  ancient_ruins: { label: 'أطلال الأطلس العتيقة', xp: 150 },
  snow_mountains: { label: 'قمم الثلج العاتية', xp: 150 },
  underground_caves: { label: 'كهوف إفري ن تيلاس', xp: 250 },
  ancient_city: { label: 'المدينة الجوفية المنسية', xp: 250 },
};

/**
 * Pure, NaN-safe first-entry biome discovery reward & exploration progress evaluator.
 * Deduplicates visited regions across AMANAR's 7 biomes and awards a mastery bonus at 7/7.
 */
export function computeBiomeDiscoveryReward(
  biomeId: string,
  discoveredBiomesRaw: readonly string[]
): BiomeDiscoveryRewardProfile {
  const totalBiomes = Object.keys(KNOWN_BIOME_LABELS).length;
  const visited = new Set<string>();
  if (Array.isArray(discoveredBiomesRaw)) {
    for (const id of discoveredBiomesRaw) {
      if (typeof id === 'string' && id in KNOWN_BIOME_LABELS) {
        visited.add(id);
      }
    }
  }

  const meta = typeof biomeId === 'string' ? KNOWN_BIOME_LABELS[biomeId] : undefined;
  if (!meta) {
    const count = visited.size;
    return {
      isNewDiscovery: false,
      xpBonus: 0,
      discoveredCount: count,
      totalBiomes,
      explorationPct: Math.round((count / totalBiomes) * 100),
      isAllExplored: count === totalBiomes,
      bannerTitle: '',
    };
  }

  const isNewDiscovery = !visited.has(biomeId);
  if (isNewDiscovery) {
    visited.add(biomeId);
  }
  const discoveredCount = visited.size;
  const isAllExplored = discoveredCount === totalBiomes;
  const explorationPct = Math.round((discoveredCount / totalBiomes) * 100);
  const xpBonus = isNewDiscovery ? meta.xp + (isAllExplored ? 300 : 0) : 0;

  const bannerTitle = !isNewDiscovery
    ? ''
    : isAllExplored
      ? `استكشفت جميع أقاليم الأطلس السبعة! (+${xpBonus} خبرة)`
      : `اكتشفت ${meta.label} (+${xpBonus} خبرة)`;

  return {
    isNewDiscovery,
    xpBonus,
    discoveredCount,
    totalBiomes,
    explorationPct,
    isAllExplored,
    bannerTitle,
  };
}
