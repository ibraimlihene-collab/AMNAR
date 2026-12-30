# سجل التطوير المستمر — لعبة أمانار (AMANAR Continuous Dev Log)

هذا الملف يوثّق التطويرات التراكمية التي تُنفّذ كل ساعة عبر 10 مسارات متخصصة لضمان بناء مستمر دون تكرار.

---

## الدورة 1 — 2026-12-30 (14:40 UTC)

### ملخص نتائج تدقيق المسارات العشرة المتوازية
1. **محرك اللعب والفيزياء (`terrainMath.ts`)**: اكتشاف سقف 16 خطوة في `moveWithSubsteppedCollisions` مما يسمح بالاختراق (tunneling) عند التحرك لمسافة تفوق 1.76م في إطار واحد.
2. **العالم والبيئات والمعالم (`worldLandmarks.ts`)**: الأضرحة الخاملة تعرض الكرة والهالة المضيئة رغم أن حالة `activated` تساوي `false`.
3. **الرسوميات والإضاءة والمؤثرات (`postProcessing.ts`)**: تهيئة `uResolution` في `cinematicPass` بالبكسل المنطقي بدل البكسل الفيزيائي (`width * pixelRatio`) على شاشات HiDPI.
4. **ذكاء المخلوقات وتوتر الرعب (`creatureAI.ts`)**: فحص الرؤية `canSee` يعتمد على المسافة فقط دون التحقق من خط الرؤية (Line of Sight).
5. **الألغاز والمهام والقصة (`puzzleLogic.ts` / `questSystem.ts`)**: عدم تطابق بين شرط هدف الأختام في `evaluateQuests()` (5 أختام) وفتح هدف الكهف في `getActiveObjective()` (ختمان).
6. **شخصية أيور والرسوم المتحركة (`ayyurCharacter.ts`)**: `loadAyyurGlb` ينشئ الـ Mixer والأفعال قبل التحقق من وجود جميع المقاطع التسعة المطلوبة.
7. **الصوتيات والإخراج السينمائي (`soundEngine.ts`)**: استدعاء `applySettings()` أثناء الإيقاف المؤقت يعيد رفع الصوت لأن حالة `paused` لم تكن محفوظة.
8. **واجهة المستخدم العربية (`TitleScreen.tsx`)**: الحاجة لتأكيد `dir="rtl"` وإدارة التركيز للوصول السلس بلوحة المفاتيح.
9. **الأداء وتدفق المستويات (`streamingLod.ts`)**: `StreamingLodController.update` يستخدم `camera.position` المحلي بدل الإحداثي العالمي `camera.getWorldPosition()`.
10. **منطق البقاء والاختبارات (`survivalLogic.ts` / `logic.test.ts`)**: `deserializeSavePayload` يدمج بيانات البقاء من ملفات الحفظ دون التحقق من صلاحية الأرقام أو تقييد نطاقاتها.

### التعديلات المُنفّذة فعليًا في الدورة 1
- **`src/game/terrainMath.ts`**: إزالة السقف التعسفي (16 خطوة) في `moveWithSubsteppedCollisions` لضمان بقاء كل خطوة فرعية ضمن `<= 0.11m` ومنع اختراق الجدران الرقيقة حتى عند هبوط الإطارات الشديد.
- **`src/game/postProcessing.ts`**: تهيئة `cinematicPass.uniforms.uResolution` بالبكسل الفيزيائي (`width * pr`, `height * pr`) لضمان دقة مؤثرات العمق والتباين من الإطار الأول على شاشات HiDPI.
- **`src/game/creatureAI.ts`**: إضافة معامل اختياري متوافق مع الكود السابق `hasLineOfSight` في `PlayerPerception` وربطه بشرط `canSee` لتمكين التسلل الحقيقي خلف الجدران والتضاريس.
- **`src/game/soundEngine.ts`**: إضافة علم `private paused = false` وحفظه في `setPaused()` ومراعاته داخل `applySettings()` لمنع عودة الصوت عند تعديل الإعدادات أثناء الإيقاف المؤقت.
- **`src/game/streamingLod.ts`**: استخدام متجه معاد الاستخدام `cameraWorldPos` مع `camera.getWorldPosition()` لحساب مسافات LOD بدقة في الفضاء العالمي دون تخصيصات ذاكرة إضافية.
- **`src/game/survivalLogic.ts`**: إضافة دالة `sanitizeFiniteNumber` لتنظيف وتقييد جميع قيم `SurvivalState` (الصحة، التحمل، الحرارة، البطارية، التعرض للضباب، الرعب) والتحقق من صلاحية إحداثيات اللاعب عند تحميل الحفظ.
- **`src/game/logic.test.ts`**: إضافة اختبارات وحدة جديدة للتحقق من منع الاختراق على الدفعات الكبيرة (`> 2m`) وتنظيف ملفات الحفظ المعطوبة أو خارج النطاق.

### أولويات الدورة 2 (الساعة القادمة)
- [ ] ربط `hasLineOfSight` فعليًا بـ `engine.ts` عبر فحص التصادم مع صناديق الجدران (`ColliderBox[]`) لتفعيل التسلل الكامل للمخلوقات.
- [ ] إصلاح تناسق عرض الأضرحة الخاملة في `src/game/worldLandmarks.ts` وإضافة معامل اختياري `activatedShrineIds`.
- [ ] توحيد عدّاد الأختام بين `puzzleLogic.ts` و`questSystem.ts` عبر دالة مشتركة `getOuterSealCount`.
- [ ] التحقق المسبق من جميع مقاطع الرسوم المتحركة التسعة في `src/game/ayyurCharacter.ts` قبل إنشاء `AnimationMixer`.
- [ ] تعزيز سمات RTL وإمكانية الوصول بلوحة المفاتيح في `src/components/TitleScreen.tsx` و`GameHud.tsx`.

---

## الدورة 2 — 2026-12-30 (15:12 UTC)

### القفزة التطويرية الطموحة المُنفّذة (9 ملفات كود واختبارات + سجل التطوير)
- **محرك خط الرؤية والتسلل الحقيقي (`src/game/terrainMath.ts` + `src/game/engine.ts`):**
  - بناء خوارزمية `hasLineOfSight2D` (بطريقة Slab-Method السريعة) لفحص تقاطع شعاع الرؤية مع صناديق الجدران (`ColliderBox[]`) مع تجاهل الحواجز المنخفضة (`< 1.35m`) والبوابات المفتوحة (`active === false`).
  - ربط `hasLineOfSight2D` مباشرةً باستدعاء `stepCreatures` داخل `engine.ts` لتفعيل الاختباء الحقيقي خلف جدران القصبة والصخور.
- **مطاردة ذكية نحو آخر موقع معروف (`src/game/creatureAI.ts`):**
  - عند كسر خط الرؤية أثناء المطاردة (`chase`)، تتجه المخلوقات نحو آخر إحداثي معروف (`investigateX / investigateZ`) بدل التتبع السحري عبر الجدران، مما يرفع توتر التسلل والهروب.
- **ارتجاف الفانوس التفاعلي مع الرعب (`src/game/dynamicLighting.ts` + `src/game/engine.ts`):**
  - تطوير `evaluateLanternFlicker(elapsed, windStrength, threatLevel)` ليُحدث اختلاجات وهبوطًا عضويًا في وهج فانوس أيور عند ارتفاع مستوى الرعب (`survival.dread`).
- **همسات رعب صوتية مكانية (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - إضافة دالة `playThreatWhisper(pan, intensity)` باستخدام `StereoPannerNode` ومرشّح ترددي حي يطلق همسات اتجاهية (يمين/يسار حسب اتجاه نظر أيور) فور تنبّه مخلوق قريب.
- **أمان تحميل الرسوم المتحركة (`src/game/ayyurCharacter.ts`):**
  - التحقق المسبق من وجود جميع المقاطع التسعة المطلوبة داخل ملف GLB قبل إنشاء `AnimationMixer` لتجنب أي تسرب للموارد.
- **توحيد عدّاد الأختام الإقليمية (`src/game/puzzleLogic.ts` + `src/game/questSystem.ts`):**
  - تصدير دالة مشتركة `getOuterSealCount(puzzles)` واعتمادها في نظام الألغاز ونظام المهام كمصدر حقيقة واحد.
- **إمكانية الوصول وRTL (`src/components/TitleScreen.tsx`):**
  - إضافة `dir="rtl"` و`role="dialog"` و`aria-modal="true"` و`aria-label` عربي لشاشة البداية.
- **تغطية الاختبارات (`src/game/logic.test.ts`):**
  - إضافة 3 اختبارات وحدة جديدة تغطي `hasLineOfSight2D`، وارتجاف الفانوس تحت الرعب، و`getOuterSealCount`.

### أولويات الدورة 3 (الساعة القادمة)
- [ ] إصلاح حالة الأضرحة الخاملة في `src/game/worldLandmarks.ts` ومزامنة تفعيلها البصري مع `engine.ts` بحيث يشتعل الضوء والهالة فقط بعد الاكتشاف.
- [ ] إضافة مؤشر تسلل وخط رؤية (مخفي / مرصود / مطارد) في `src/components/GameHud.tsx` وإصلاح `tabIndex={-1}` لأزرار الوصول بلوحة المفاتيح.
- [ ] تطوير سلوك «نداء القطيع / صدى الكهف» في `creatureAI.ts` بحيث يُنبّه المخلوق عند رصد اللاعب أقرب مخلوق في نطاق 18م.
- [ ] إضافة وميض برق العواصف الثلجية والمطرية المتزامن مع رعد متأخر في `dynamicLighting.ts` و`soundEngine.ts`.
