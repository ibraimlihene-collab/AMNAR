import { DialogueNode, PuzzleId, PuzzleProgress, StoryFlags } from './types';

/**
 * Verified Neo-Tifinagh Unicode characters used accurately as script letters:
 * ⴰ (U+2D30 YA), ⵎ (U+2D4E YAM), ⵏ (U+2D4F YAN), ⵔ (U+2D54 YAR), ⵜ (U+2D5C YAT).
 * Note: All story lore, entities, and mechanisms in AMANAR are original fiction
 * inspired by the geography and vernacular architecture of Morocco's Middle Atlas.
 */
export const TIFINAGH_GLYPHS = [
  { char: 'ⴰ', name: 'يا (أ)' },
  { char: 'ⵎ', name: 'يام (م)' },
  { char: 'ⵏ', name: 'يان (ن)' },
  { char: 'ⵔ', name: 'يار (ر)' },
  { char: 'ⵜ', name: 'يات (ت)' },
] as const;

export const TIFINAGH_SOLUTION = [0, 1, 2, 3]; // ⴰ ⵎ ⵏ ⵔ (أ-م-ن-ر -> أمانار)
export const MIRROR_SOLUTION = [1, 2, 0];
export const SLUICE_SOLUTION = [2, 3, 1];
export const CHIME_SOLUTION = [2, 0, 3, 1];

export function createInitialPuzzleProgress(): PuzzleProgress {
  return {
    solved: {
      village_hidden_door: false,
      forest_light_mirrors: false,
      valley_water_sluices: false,
      snow_sound_chimes: false,
      fog_beacon_runes: false,
      cave_tifinagh_lock: false,
      city_amanar_seal: false,
    },
    villageDoorOpen: false,
    caveGateOpen: false,
    mirrors: [0, 0, 2],
    sluices: [1, 1, 0],
    chimeInput: [],
    fogBeacons: [false, false, false],
    tifinaghSlots: [4, 2, 0, 1],
    cityConduits: [false, false, false],
  };
}

export function createInitialStoryFlags(): StoryFlags {
  return {
    metTaslit: false,
    metAksel: false,
    metGuardian: false,
    metIdir: false,
    foundClues: [],
    visitedBiomes: ['village'],
    openedDoors: [],
    discoveredShrines: [],
    litBraziers: [],
    openedChests: [],
    playedCinematics: [],
  };
}

export interface WorldClue {
  id: string;
  title: string;
  biome: string;
  x: number;
  z: number;
  text: string;
  hintGlyph?: string;
}

export const WORLD_CLUES: WorldClue[] = [
  {
    id: 'clue_village_ledger',
    title: 'سجلّ حارس القصبة',
    biome: 'القرية الجبلية المهجورة',
    x: -7,
    z: 27,
    text: '«بعد ذوبان ثلوج الربيع بثلاث ليالٍ، ارتفعت الهزّات من كهف إفري ن تيلاس. أغلق الشيوخ باب المخزن بالمفتاح البرونزي المخفي في الساحة وقادوا العائلات جنوباً.»',
    hintGlyph: 'حرف الكهف الأول: ⴰ (يا)',
  },
  {
    id: 'clue_forest_stone',
    title: 'حجر حدود غابة الأرز المنقوش',
    biome: 'غابة الأرز',
    x: -51,
    z: 10,
    text: '«حين يشتدّ ضباب الغابة، وجّه عواكس البرونز الثلاثة نحو الشرق والجنوب والشمال لإيقاد موشور الموقد. حارس الغابة يتجنّب الموجات الصوتية المفاجئة.»',
    hintGlyph: 'حرف الكهف الثاني: ⵎ (يام)',
  },
  {
    id: 'clue_valley_aqueduct',
    title: 'لوح بنّاء قنوات المياه',
    biome: 'الوادي والشلالات',
    x: 42,
    z: 14,
    text: '«يغذّي صهريج الجرف ثلاث قنوات حجرية: تدفّق متوسّط في البوابة الغربية، وتدفّق كامل في الوسطى، وتدفّق خفيف في الشرقية لرفع ثقل الكهف الموازن.»',
    hintGlyph: 'حرف الكهف الثالث: ⵏ (يان)',
  },
  {
    id: 'clue_snow_journal',
    title: 'مذكّرات أكسل في الممرّ المرتفع',
    biome: 'القمم الثلجية',
    x: -36,
    z: -41,
    text: '«تضرب رياح الجبل أجراس البرونز الأربعة في نغمة لا تُخطئها الأذن: الحجر العالي، المنخفض، القمّة، المتوسّط (3 — 1 — 4 — 2). أبقِ الفانوس موقَداً فوق ارتفاع 1800 متر.»',
    hintGlyph: 'حرف الكهف الرابع: ⵔ (يار)',
  },
  {
    id: 'clue_fog_compass',
    title: 'دفتر المسّاح المفقود',
    biome: 'إقليم الضباب',
    x: 42,
    z: -36,
    text: '«لا تدخل تاغوت تامقرانت قطّ دون قناع الضباب الفحمي. وجّه كشّاف الإشارة مباشرة نحو ظل الضباب لدفعه إلى التراجع ريثما تُوقد المنارات الحجرية الثلاث.»',
  },
  {
    id: 'clue_city_chronicle',
    title: 'نقش القبو المنسيّ',
    biome: 'المدينة العتيقة تحت الأرض',
    x: -8,
    z: -74,
    text: '«شيّد أسلافنا هذه القاعة الجوفية حول صدع رنينيّ تحت جبال الأطلس. وحين وهن الختم، عاهد جدّ أيور أن يعود حامل تميمة العائلة لإعادة ربط قنواته الثلاث.»',
  },
  {
    id: 'clue_father_letter',
    title: 'وصية والد أيور المخبّأة',
    biome: 'القرية الجبلية المهجورة',
    x: 15,
    z: 27,
    text: '«بُنيّ أيور، إن بلغتك رسالتي بعد غيابي فاعلم أنّني لم أهجر تيزي ن إغرم خوفاً، بل صعدتُ لإصلاح المزارات الثلاثة المنسية قبل أن يغرق الوادي في العتمة.»',
  },
  {
    id: 'clue_shepherd_carving',
    title: 'نحت الراعي على قناطر الوادي',
    biome: 'الوادي والشلالات',
    x: 54,
    z: 22,
    text: '«المواقد الخمسة المنطفئة على الممرات الجبلية ليست للدفء وحده؛ حين تُشعل جميعاً يتقلّص توحّش الظلال وتستردّ القمم سكينتها.»',
  },
  {
    id: 'clue_frost_stalker_note',
    title: 'تقرير بعثة الثلوج الأخير',
    biome: 'جبال الثلوج العالية',
    x: -54,
    z: -36,
    text: '«رأينا مطارد الثلوج يزحف بين العواصف عند ممر أدرار نْ أودفل؛ عيناه تلمعان بزرقة الصقيع ويُضاعف سرعته عند الانقضاض. النبضة الصوتية [F] وحدها توقف اندفاعه.»',
  },
  {
    id: 'clue_astronomy_tablet',
    title: 'لوح الفلك الأمازيغي العتيق',
    biome: 'إقليم الضباب',
    x: 56,
    z: -48,
    text: '«في تقويم القمم يُشير نجم أمانار (سهيل) إلى تبدّل الفصول. من يجمع الشواهد السبعة ويوقظ المزارات الثلاثة يفتح عهد اليقظة الحقيقية لا مجرد إغلاق مؤقت.»',
  },
];

export const NPC_DIALOGUES: Record<
  'taslit' | 'aksel' | 'guardian' | 'idir',
  Record<string, DialogueNode>
> = {
  taslit: {
    start: {
      id: 'start',
      speaker: 'تسليت',
      role: 'شيخة القرية · تيزي ن إغرم',
      text: 'أيور... لقد عدتَ صعوداً عبر الممرّ الجبلي. خلت القرية قبل قمرين حين أخذت الأرض تدمدم تحت جذور الأرز. بقيتُ وحدي قرب الموقد بانتظار حفيد حارس القصبة.',
      culturalNote: 'شخصية خيالية ضمن عالم مستوحى من قرى جبال الأطلس المتوسط الأمازيغية بالمغرب.',
      choices: [
        { label: 'ماذا حلّ بسكّان القرية جميعاً؟', nextId: 'missing' },
        { label: 'رسالتي حملت أربعة حروف تيفيناغ: ⴰ ⵎ ⵏ ⵔ.', nextId: 'amanar' },
        { label: 'إلى أين ينبغي أن أتوجّه أولاً؟', nextId: 'guidance', setFlag: 'metTaslit' },
      ],
    },
    missing: {
      id: 'missing',
      speaker: 'تسليت',
      role: 'شيخة القرية · تيزي ن إغرم',
      text: 'نزحوا إلى الوديان السفلى بعد أن بدأت ظلالٌ تتجول بين أشجار الأرز. أمّا أكسل، المسّاح الجبلي، فقد سار غرباً نحو تاغانت ن إدغل لدراسة أحجار المرايا القديمة ولم يعد.',
      choices: [
        { label: 'أخبريني عن الحروف الأربعة في رسالتي.', nextId: 'amanar' },
        { label: 'سأعثر على أكسل وأكشف ما يرقد تحت الجبل.', nextId: 'guidance', setFlag: 'metTaslit' },
      ],
    },
    amanar: {
      id: 'amanar',
      speaker: 'تسليت',
      role: 'شيخة القرية · تيزي ن إغرم',
      text: 'أمانار — النجم الهادي فوق القمم. ساهم جدّك في صون الختم الجوفي شمال القرية خلف إفري ن تيلاس. بوابة الكهف تتطلّب تلك الحروف الأربعة بالترتيب: ⴰ · ⵎ · ⵏ · ⵔ.',
      choices: [
        { label: 'شكراً يا تسليت. سأُبقي جذوة الموقد متّقدة.', nextId: null, setFlag: 'metTaslit' },
      ],
    },
    guidance: {
      id: 'guidance',
      speaker: 'تسليت',
      role: 'شيخة القرية · تيزي ن إغرم',
      text: 'خذ مرهمي العشبي، وأبقِ فانوس الاستكشاف قريباً لدفع البرد، وجرّب النبضة الدفاعية [F] إن تربّص بك مخلوق. استكشف الغابة والوادي والقمم الثلجية وإقليم الضباب لإيقاظ الأختام، ثم اهبط شمالاً نحو الكهوف.',
      choices: [
        {
          label: 'قبول الإمدادات والانطلاق للاستكشاف',
          nextId: null,
          setFlag: 'metTaslit',
          grantItem: {
            id: 'item_thyme_salve',
            name: 'مرهم زعتر الأطلس',
            category: 'resource',
            quantity: 1,
            description: 'زعتر جبلي برّي مسحوق مع راتنج الأرز لتضميد الجراح.',
            effectText: 'يستعيد +38 من الصحة',
          },
        },
      ],
    },
  },
  aksel: {
    start: {
      id: 'start',
      speaker: 'أكسل',
      role: 'مستكشف الجبال · تاغانت ن إدغل',
      text: 'ثبّت فانوسك! ظننتُ لوهلة أنّ حارس الغابة قد عاد متسلّلاً! لا بدّ أنك أيور؛ أخبرتني تسليت أنّ أحد أبناء عائلة برج المراقبة قادمٌ لا محالة.',
      choices: [
        { label: 'ما حقيقة هذه المخلوقات في الجبال؟', nextId: 'creatures' },
        { label: 'كيف أنجو في الممرّ الثلجي وإقليم الضباب؟', nextId: 'survival', setFlag: 'metAksel' },
      ],
    },
    creatures: {
      id: 'creatures',
      speaker: 'أكسل',
      role: 'مستكشف الجبال · تاغانت ن إدغل',
      text: 'ليست مخلوقاتٍ طبيعية؛ تظهر كلّما تصاعد الرنين الجوفي. حارس الغابة يصطاد بالسمع فاخفض قامتك [C] حين يقترب. أمّا في إقليم الضباب فظلّ الضباب يتراجع أمام كشّاف الإشارة [5].',
      choices: [
        { label: 'هل لديك نصيحة لحلّ ألغاز الجبال؟', nextId: 'survival', setFlag: 'metAksel' },
      ],
    },
    survival: {
      id: 'survival',
      speaker: 'أكسل',
      role: 'مستكشف الجبال · تاغانت ن إدغل',
      text: 'ارتدِ قناع الضباب [3] قبل دخول تاغوت تامقرانت في الشمال الشرقي، وشغّل كاشف الآثار [4] لتعقّب الأدلة الخفية. وجّه عواكس المرايا الثلاثة هنا في الغابة لتنشيط الختم الأول!',
      choices: [
        {
          label: 'أخذ قارورة أكسل الساخنة ومتابعة المسير',
          nextId: null,
          setFlag: 'metAksel',
          grantItem: {
            id: 'item_spiced_tea',
            name: 'قارورة شاي النعناع والميرمية',
            category: 'resource',
            quantity: 1,
            description: 'قارورة نحاسية معزولة تحفظ منقوعاً جبلياً دافئاً.',
            effectText: 'تمنح +4.5°م دفئاً و +50 طاقة تحمّل',
          },
        },
      ],
    },
  },
  guardian: {
    start: {
      id: 'start',
      speaker: 'الحارس العتيق',
      role: 'حارس المدينة العتيقة · إغرم ن زيك',
      text: 'تحمل التميمة الفضية وسط الصخور المظلمة يا ابن القرية العالية. تحت هذه الأعمدة يرقد الصدع الذي قيّده بنّاؤنا منذ القدم — وقد تجسّد الآن في المتحوّل العتيق الذي يجوب الساحة المركزية.',
      choices: [
        { label: 'لماذا استُدعيت عائلتي إلى هذا المكان؟', nextId: 'truth' },
        { label: 'كيف أعيد تفعيل ختم أمانار؟', nextId: 'ritual', setFlag: 'metGuardian' },
      ],
    },
    truth: {
      id: 'truth',
      speaker: 'الحارس العتيق',
      role: 'حارس المدينة العتيقة · إغرم ن زيك',
      text: 'ترك جدّك تلك الرسالة قبل اختفائه وهو يغلق الشقوق العليا. وحده من يطأ قمم الجبال كلها ويتقن مفتاح الحروف الأربعة يستطيع إعادة موازنة القنوات الجوفية.',
      choices: [
        { label: 'أخبرني كيف أُتمّ الختم.', nextId: 'ritual', setFlag: 'metGuardian' },
      ],
    },
    ritual: {
      id: 'ritual',
      speaker: 'الحارس العتيق',
      role: 'حارس المدينة العتيقة · إغرم ن زيك',
      text: 'قلّد التميمة الواقية [6]، وأشلّ المتحوّل العتيق بالنبضة الدفاعية [F] حين يستعدّ للهجوم، ثم نشّط قنوات الختم الثلاث المحيطة بالإسطرلاب المركزي، وبعدها أطلق ختم أمانار في قلب المدينة.',
      choices: [
        { label: 'سأُحكم إغلاق القبو الجبلي.', nextId: null, setFlag: 'metGuardian' },
      ],
    },
  },
  idir: {
    start: {
      id: 'start',
      speaker: 'إدير',
      role: 'راعي القمم العتيق · مطلّ الوادي',
      text: 'سلامُ الجبال عليك يا أيور! عرفتُ خطواتك قبل أن تبلغ التلّة؛ كنتُ أرافق والدك في مسالك الأرز حين كانت المواقد الخمسة تُضيء الدرب من القصبة حتى قمم الثلج.',
      culturalNote: 'شخصية خيالية تستلهم حكمة رعاة الأطلس المتوسط وحكايات نجوم أمانار.',
      choices: [
        { label: 'ماذا تعرف عن المواقد المطفأة على الممرات؟', nextId: 'braziers' },
        { label: 'هل سمعتَ عن المزارات السرية الثلاثة؟', nextId: 'shrines' },
        { label: 'أشكرك يا إدير، سأواصل المسير.', nextId: null, setFlag: 'metIdir' },
      ],
    },
    braziers: {
      id: 'braziers',
      speaker: 'إدير',
      role: 'راعي القمم العتيق · مطلّ الوادي',
      text: 'أُطفئت المواقد الخمسة يوم ارتجّ الصدع: واحد عند بوابة القصبة، وآخر في ممر الأرز، وثالث عند جسر الوادي، ورابع في مرتفع الثلج، وخامس عند حافة الضباب. إن أشعلتها بفانوسك عاد الدفء للطرق كلها.',
      choices: [
        { label: 'وماذا عن المزارات السرية الثلاثة؟', nextId: 'shrines' },
        {
          label: 'سأُشعلها جميعاً — خذ عني التحية',
          nextId: null,
          setFlag: 'metIdir',
          grantItem: {
            id: 'cedar_resin',
            name: 'راتنج الأرز العتيق',
            category: 'resource',
            quantity: 2,
            description: 'عصارة صمغية نادرة من أشجار الأرز المعمّرة لإشعال الشعلات وتطهير الجروح.',
          },
        },
      ],
    },
    shrines: {
      id: 'shrines',
      speaker: 'إدير',
      role: 'راعي القمم العتيق · مطلّ الوادي',
      text: 'ثلاثة مزارات عتيقة لم يذكرها الشيوخ للغرباء: مذبح الأرز في أقصى الغرب، ومغارة الشلال خلف صخور الوادي الشرقية، ومرصد القمم العتيق فوق الثلوج. تسلّق الحواف الصخرية للوصول إليها، فهي مفتاح الحقيقة الكاملة.',
      choices: [
        {
          label: 'سأبحث عنها وأكشف الحقيقة الكاملة',
          nextId: null,
          setFlag: 'metIdir',
          grantItem: {
            id: 'atlas_thyme',
            name: 'زعتر الأطلس البري',
            category: 'resource',
            quantity: 2,
            description: 'أعشاب جبلية عطرية تُستخدم في التصنيع الميداني لتحضير الشاي والمراهم.',
          },
        },
      ],
    },
  },
};

export function checkMirrorsSolved(mirrors: number[]): boolean {
  return (
    Array.isArray(mirrors) &&
    mirrors.length === 3 &&
    mirrors.every((v, i) => Number.isFinite(v) && v === MIRROR_SOLUTION[i])
  );
}

export function checkSluicesSolved(sluices: number[]): boolean {
  return (
    Array.isArray(sluices) &&
    sluices.length === 3 &&
    sluices.every((v, i) => Number.isFinite(v) && v === SLUICE_SOLUTION[i])
  );
}

export function checkChimesSolved(chimeInput: number[]): boolean {
  if (!Array.isArray(chimeInput) || chimeInput.length < CHIME_SOLUTION.length) return false;
  const tail = chimeInput.slice(-CHIME_SOLUTION.length);
  return tail.every((v, i) => Number.isFinite(v) && v === CHIME_SOLUTION[i]);
}

export function checkTifinaghSolved(slots: number[]): boolean {
  return (
    Array.isArray(slots) &&
    slots.length === 4 &&
    slots.every((v, i) => Number.isFinite(v) && v === TIFINAGH_SOLUTION[i])
  );
}

export function countSolvedPuzzles(puzzles: PuzzleProgress): number {
  return (Object.keys(puzzles.solved) as PuzzleId[]).filter((k) => puzzles.solved[k]).length;
}

export function getActiveObjective(
  puzzles: PuzzleProgress,
  story: StoryFlags
): { title: string; detail: string } {
  if (!story.metTaslit) {
    return {
      title: 'تحدّث إلى تسليت في تيزي ن إغرم',
      detail: 'اتّبع دخان الموقد الدافئ نحو ساحة القرية واضغط E للتحدّث، أو استكشف منازل القرية.',
    };
  }
  if (!puzzles.solved.cave_tifinagh_lock) {
    const outerSolved = getOuterSealCount(puzzles);
    if (outerSolved < 2) {
      return {
        title: `استكشف أقاليم الجبل (${outerSolved}/4 أختام)`,
        detail:
          'تفحّص غابة الأرز (غرباً)، وادي الشلالات (شرقاً)، القمم الثلجية (شمال غرب)، وإقليم الضباب (شمال شرق) لكشف الأدلة وإيقاظ الأختام.',
      };
    }
    return {
      title: 'افتح بوابة الكهوف الجوفية',
      detail: 'اتّجه شمالاً إلى إفري ن تيلاس وأدخل تتابع حروف التيفيناغ (ⴰ ⵎ ⵏ ⵔ) على قفل العمود العتيق.',
    };
  }
  const activeConduits = puzzles.cityConduits.filter(Boolean).length;
  if (activeConduits < 3) {
    return {
      title: `نشّط قنوات المدينة العتيقة (${activeConduits}/3)`,
      detail: 'اهبط إلى إغرم ن زيك، وتحدّث إلى الحارس العتيق، ونشّط القنوات الجوفية الثلاث.',
    };
  }
  if (!puzzles.solved.city_amanar_seal) {
    return {
      title: 'فعّل ختم أمانار',
      detail: 'عد إلى الإسطرلاب الجوفي المركزي في إغرم ن زيك لإحكام الختم وتقييد المتحوّل العتيق.',
    };
  }
  return {
    title: 'عاد الجبل إلى سكونه',
    detail: 'أُحكم إغلاق جميع القنوات الجوفية وانكشفت حقيقة أمانار.',
  };
}

/**
 * Counts how many of the 4 regional outer seals (forest, valley, snow, fog) have been awakened.
 */
export function getOuterSealCount(puzzles: PuzzleProgress): number {
  return [
    puzzles.solved.forest_light_mirrors,
    puzzles.solved.valley_water_sluices,
    puzzles.solved.snow_sound_chimes,
    puzzles.solved.fog_beacon_runes,
  ].filter(Boolean).length;
}

const PUZZLE_HINTS: Record<keyof PuzzleProgress['solved'], string> = {
  village_hidden_door: 'تفقّد آلية القفل خلف بيوت القصبة للوصول إلى إمدادات القرية المخفية.',
  forest_light_mirrors: 'أدِر المرايا الثلاث لتعكس شعاع الفانوس نحو حجر ختم الأرز.',
  valley_water_sluices: 'وازن ارتفاع بوابات الساقية الثلاث حتى ينساب الماء بتناغم نحو الختم.',
  snow_sound_chimes: 'اقرع أجراس الرياح بالترتيب الصوتي المسجّل في مخطوطة الملجأ الثلجي.',
  fog_beacon_runes: 'أشعل منارات الضباب الثلاث المتناثرة لتبديد الأبواغ وكشف الختم.',
  cave_tifinagh_lock: 'رتّب حروف تيفيناغ الأربعة من رسالة العائلة: ⴰ · ⵎ · ⵏ · ⵔ.',
  city_amanar_seal: 'نشّط القنوات الثلاث حول الإسطرلاب لإحكام ختم أمانار الأعظم.',
};

export function getPuzzleClueHint(puzzleId: keyof PuzzleProgress['solved']): string {
  return PUZZLE_HINTS[puzzleId] ?? 'تفقّد الشواهد المحيطة في هذا الإقليم لحل اللغز.';
}

export interface ClueBeaconShimmer {
  scalePulse: number;
  floatOffsetY: number;
  visibilityBoost: number;
}

/**
 * Pure, NaN-safe proximity & fog-adaptive shimmer for undiscovered story clues.
 * Enhances subtle golden pulse when Ayyur approaches (<22m) or searches through dense mist.
 */
export function computeClueBeaconShimmer(
  distanceRaw: number,
  weatherVisibilityRaw: number,
  elapsedRaw: number
): ClueBeaconShimmer {
  const dist = Number.isFinite(distanceRaw) && distanceRaw >= 0 ? distanceRaw : 30;
  const vis = Number.isFinite(weatherVisibilityRaw)
    ? Math.max(0.25, Math.min(1, weatherVisibilityRaw))
    : 1;
  const elapsed = Number.isFinite(elapsedRaw) ? elapsedRaw : 0;

  const prox = dist < 22 ? Math.max(0, Math.min(1, 1 - dist / 22)) : 0;
  const fogNeed = Math.max(0, Math.min(1, (1 - vis) / 0.75));
  const visibilityBoost = Number(Math.max(0, Math.min(1, prox * 0.65 + fogNeed * 0.45)).toFixed(3));
  const wave = Math.sin(elapsed * (2.2 + visibilityBoost * 1.4));

  const scalePulse = Number(
    Math.max(0.95, Math.min(1.2, 1.0 + visibilityBoost * 0.1 + wave * (0.025 + visibilityBoost * 0.045))).toFixed(4)
  );
  const floatOffsetY = Number(
    Math.max(-0.08, Math.min(0.08, Math.cos(elapsed * 2.0) * (0.02 + visibilityBoost * 0.045))).toFixed(4)
  );

  return { scalePulse, floatOffsetY, visibilityBoost };
}

export interface PuzzleProgressOverview {
  solvedCount: number;
  totalCount: number;
  percent: number;
  caveGateOpen: boolean;
  statusLabel: string;
}

/**
 * Pure, NaN-safe puzzle progression summary across all Atlas seals & locks
 * with Arabic status messaging for the Journal UI.
 */
export function computePuzzleProgressPercent(puzzles: PuzzleProgress): PuzzleProgressOverview {
  const entries = Object.values(puzzles.solved);
  const totalCount = Math.max(1, entries.length);
  const solvedCount = entries.filter(Boolean).length;
  const percent = Math.max(0, Math.min(100, Math.round((solvedCount / totalCount) * 100)));
  const caveGateOpen = Boolean(puzzles.caveGateOpen);

  let statusLabel = 'بداية البحث عن ألغاز الأطلس';
  if (percent >= 100) {
    statusLabel = 'اكتملت جميع الأختام والألغاز';
  } else if (caveGateOpen) {
    statusLabel = 'بوابة الكهف مفتوحة · نحو ختم أمانار';
  } else if (solvedCount > 0) {
    statusLabel = 'ابحث عن الأختام لفتح بوابة الكهف';
  }

  return { solvedCount, totalCount, percent, caveGateOpen, statusLabel };
}


export interface TifinaghResonanceHint {
  matchedSlots: number;
  totalSlots: number;
  resonanceRatio: number;
  toneHz: number;
  hintText: string;
  isSolved: boolean;
}

/**
 * Pure, NaN-safe resonance evaluator for the ancient Tifinagh cave lock.
 * Computes harmonic proximity (0..4 matching dials) to guide the player with audio/visual feedback
 * without spoiling which individual dial is misaligned.
 */
export function computeTifinaghResonanceHint(slotsRaw: readonly number[]): TifinaghResonanceHint {
  const totalSlots = TIFINAGH_SOLUTION.length;
  const slots = Array.isArray(slotsRaw) ? slotsRaw : [];
  let matchedSlots = 0;
  for (let i = 0; i < totalSlots; i++) {
    const v = slots[i];
    if (typeof v === 'number' && Number.isFinite(v) && Math.floor(v) === TIFINAGH_SOLUTION[i]) {
      matchedSlots += 1;
    }
  }
  const resonanceRatio = Number((matchedSlots / totalSlots).toFixed(3));
  const toneHz = Math.round(220 + resonanceRatio * 308);
  const isSolved = matchedSlots === totalSlots;
  let hintText = 'صمتٌ حجري — الأقراص بعيدة عن التناغم';
  if (isSolved) {
    hintText = 'تناغمٌ كامل — انفتحت بوابة أمانار!';
  } else if (matchedSlots === 3) {
    hintText = 'اهتزازٌ قوي — قرصٌ واحد يفصلك عن الفتح';
  } else if (matchedSlots === 2) {
    hintText = 'رنينٌ واضح — اقتربتَ من توازن الحروف';
  } else if (matchedSlots === 1) {
    hintText = 'همسٌ خافت يتردّد داخل القفل';
  }
  return {
    matchedSlots,
    totalSlots,
    resonanceRatio,
    toneHz,
    hintText,
    isSolved,
  };
}


export interface MirrorBeamAlignment {
  alignedCount: number;
  totalMirrors: number;
  scorePercent: number;
  crystalGlow: number;
  statusLabel: string;
  solved: boolean;
}

/**
 * Pure, NaN-safe alignment evaluator for the 3 ancient cedar-forest bronze mirrors.
 * Scores both exact matches and 90-degree proximity (mod 4) to drive real-time crystal shimmer
 * and clear Arabic guidance without breaking puzzle immersion.
 */
export function computeMirrorBeamAlignmentScore(mirrorsRaw: readonly number[]): MirrorBeamAlignment {
  const totalMirrors = MIRROR_SOLUTION.length;
  const mirrors = Array.isArray(mirrorsRaw) ? mirrorsRaw : [];
  let alignedCount = 0;
  let scoreAccum = 0;

  for (let i = 0; i < totalMirrors; i++) {
    const raw = mirrors[i];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) continue;
    const norm = ((Math.floor(raw) % 4) + 4) % 4;
    const target = MIRROR_SOLUTION[i];
    const diff = Math.abs(norm - target);
    const circularDist = Math.min(diff, 4 - diff);
    if (circularDist === 0) {
      alignedCount += 1;
      scoreAccum += 1.0;
    } else if (circularDist === 1) {
      scoreAccum += 0.45;
    }
  }

  const ratio = scoreAccum / totalMirrors;
  const scorePercent = Math.round(ratio * 100);
  const solved = alignedCount === totalMirrors;
  const crystalGlow = Number((0.18 + ratio * 0.82).toFixed(3));

  let statusLabel = 'الشعاع مشتّت — أدر المرايا نحو الموشور';
  if (solved) {
    statusLabel = 'توحّد شعاع الغسق — اشتعل الموشور العتيق!';
  } else if (alignedCount === 2) {
    statusLabel = 'وهجٌ ساطع — مرآة واحدة فقط تحتاج ضبطاً';
  } else if (alignedCount === 1 || scorePercent >= 45) {
    statusLabel = 'انعكاسٌ جزئي — الشعاع يقترب من المركز';
  }

  return {
    alignedCount,
    totalMirrors,
    scorePercent,
    crystalGlow,
    statusLabel,
    solved,
  };
}


export interface AncientDialHarmonicProfile {
  proximityRatio: number;
  alignedRings: number;
  totalRings: number;
  harmonicGain: number;
  ringGlow: number;
  isSolved: boolean;
  hintLabel: string;
}

/**
 * Pure, NaN-safe concentric Amazigh stone-dial harmonic evaluator.
 * Measures circular angular proximity of each rotating ring to its target alignment
 * and drives progressive audio resonance and carved-glyph luminescence cues.
 */
export function computeAncientDialHarmonic(
  currentAnglesDegRaw: readonly number[],
  targetAnglesDegRaw: readonly number[],
  toleranceDegRaw = 12
): AncientDialHarmonicProfile {
  const current = Array.isArray(currentAnglesDegRaw) ? currentAnglesDegRaw : [];
  const target = Array.isArray(targetAnglesDegRaw) ? targetAnglesDegRaw : [];
  const totalRings = Math.min(current.length, target.length);
  const tolerance = Number.isFinite(toleranceDegRaw)
    ? Math.max(2, Math.min(45, toleranceDegRaw))
    : 12;

  if (totalRings === 0) {
    return {
      proximityRatio: 0,
      alignedRings: 0,
      totalRings: 0,
      harmonicGain: 0.08,
      ringGlow: 0.15,
      isSolved: false,
      hintLabel: 'القرص صامت — أدر الحلقات بحثاً عن الرنين',
    };
  }

  let alignedRings = 0;
  let scoreSum = 0;

  for (let i = 0; i < totalRings; i++) {
    const c = current[i];
    const t = target[i];
    if (typeof c !== 'number' || !Number.isFinite(c) || typeof t !== 'number' || !Number.isFinite(t)) {
      continue;
    }
    const normC = ((c % 360) + 360) % 360;
    const normT = ((t % 360) + 360) % 360;
    const rawDiff = Math.abs(normC - normT);
    const circDiff = Math.min(rawDiff, 360 - rawDiff);
    if (circDiff <= tolerance) {
      alignedRings += 1;
      scoreSum += 1.0;
    } else {
      scoreSum += Math.max(0, 1 - circDiff / 180);
    }
  }

  const proximityRatio = Number(Math.max(0, Math.min(1, scoreSum / totalRings)).toFixed(3));
  const isSolved = alignedRings === totalRings;
  const harmonicGain = Number(Math.max(0.08, Math.min(1.0, 0.08 + proximityRatio * 0.92)).toFixed(3));
  const ringGlow = Number(Math.max(0.15, Math.min(1.0, 0.15 + proximityRatio * 0.85)).toFixed(3));

  const hintLabel = isSolved
    ? 'تطابق القرص الأمازيغي — انفتح الختم!'
    : proximityRatio >= 0.72
      ? 'رنينٌ قوي — حلقة أخيرة قريبة من التطابق'
      : proximityRatio >= 0.42
        ? 'همسٌ حجري خافت يقترب'
        : 'القرص صامت — أدر الحلقات بحثاً عن الرنين';

  return {
    proximityRatio,
    alignedRings,
    totalRings,
    harmonicGain,
    ringGlow,
    isSolved,
    hintLabel,
  };
}


export interface RuneSequenceHintProfile {
  matchedCount: number;
  totalLength: number;
  progressRatio: number;
  isComplete: boolean;
  hasMismatch: boolean;
  chimePitchHz: number;
  hintLabel: string;
}

/**
 * Pure, NaN-safe Tifinagh rune sequence progress & harmonic chime evaluator for ancient seal doors.
 * Tracks exact prefix matches, flags divergences cleanly, and raises audio chime pitch with each rune.
 */
export function computeRuneSequenceHintProgress(
  enteredRunesRaw: readonly string[],
  targetRunesRaw: readonly string[]
): RuneSequenceHintProfile {
  const target = Array.isArray(targetRunesRaw)
    ? targetRunesRaw.filter((r): r is string => typeof r === 'string' && r.trim().length > 0).map((r) => r.trim())
    : [];
  const entered = Array.isArray(enteredRunesRaw)
    ? enteredRunesRaw.filter((r): r is string => typeof r === 'string' && r.trim().length > 0).map((r) => r.trim())
    : [];

  const totalLength = target.length;
  if (totalLength === 0) {
    return {
      matchedCount: 0,
      totalLength: 0,
      progressRatio: 0,
      isComplete: false,
      hasMismatch: false,
      chimePitchHz: 260,
      hintLabel: 'أدخل رموز تيفيناغ بالترتيب الصحيح',
    };
  }

  let matchedCount = 0;
  let hasMismatch = false;
  const checkLen = Math.min(entered.length, totalLength);
  for (let i = 0; i < checkLen; i++) {
    if (entered[i] === target[i]) {
      matchedCount += 1;
    } else {
      hasMismatch = true;
      break;
    }
  }
  if (!hasMismatch && entered.length > totalLength) {
    hasMismatch = true;
  }

  const progressRatio = Number(Math.max(0, Math.min(1, matchedCount / totalLength)).toFixed(3));
  const isComplete = !hasMismatch && matchedCount === totalLength;
  const chimePitchHz = hasMismatch
    ? 195
    : Math.round(260 + progressRatio * 360);

  const hintLabel = isComplete
    ? 'اكتمل نقش تيفيناغ — انفتح الباب!'
    : hasMismatch
      ? 'رمز غير متطابق — أعد المحاولة'
      : matchedCount > 0
        ? 'توافق جزئي — واصل النقش'
        : 'أدخل رموز تيفيناغ بالترتيب الصحيح';

  return {
    matchedCount,
    totalLength,
    progressRatio,
    isComplete,
    hasMismatch,
    chimePitchHz,
    hintLabel,
  };
}
