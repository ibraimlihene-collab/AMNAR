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

---

## الدورة 3 — 2026-12-30 (16:06 UTC)

### القفزة التطويرية الطموحة المُنفّذة (6 ملفات كود واختبارات + سجل التطوير)
- **سلوك «نداء القطيع / صدى الكهف» (`src/game/creatureAI.ts`):**
  - عند انتقال أي مخلوق من مرحلة الرصد (`detect`) إلى المطاردة (`chase`)، يُطلق نداءً ينبّه المخلوقات القريبة ضمن نطاق 18م ويرفع تأهبها (`alertLevel >= 0.55`) ويوجهها للتحري عند موقع اللاعب المرصود.
  - إضافة دالة `computeStealthStatus(creatures)` لحساب حالة التسلل الشاملة (`hidden` / `caution` / `hunted`).
- **مؤشر التسلل وخط الرؤية الحي في الواجهة العربية (`src/game/types.ts` + `src/game/engine.ts` + `src/components/GameHud.tsx`):**
  - ربط `stealthStatus` بحزمة `HudSnapshot` وعرض شارة تسلل تفاعلية باللغة العربية أعلى تنبيه الخطر: **«مخفي في الظلال»** (أخضر)، **«مشكوك بك · مخلوق يتحرّى أثرك»** (كهرماني)، أو **«مُطارَد · اكسر خط الرؤية خلف الجدران»** (قرمزي نابض).
- **رعد العواصف المتأخر المتزامن مع البرق (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - بناء مؤثر صوتي توليدي `playThunderRumble(intensity)` يمزج دويًّا منخفض التردد مع ضوضاء مرشّحة بتأخير فيزيائي واقعي (`0.35s–0.80s`) بعد وميض البرق، وربطه مباشرةً بـ `stepStormLightning` داخل `engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة اختباري وحدة جديدين للتحقق من انتشار تنبيه القطيع ضمن 18م دون إزعاج المخلوقات البعيدة، ودقة تصنيف `computeStealthStatus`.
- **ملاحظة تدقيقية (الأضرحة الخاملة):** بعد فحص `engine.ts` تبيّن أن إظهار الكرة باللون السماوي الخافت (`0x2688a8`) قبل الاكتشاف وتحوّلها للكهرماني المتوهج (`0xffaa38`) مع إشعال اللهب بعد الاكتشاف هو سلوك بصري مقصود، لذا أُبقي عليه سليمًا.

### أولويات الدورة 4 (الساعة القادمة)
- [ ] إضافة مخروط رؤية أمامي واقعي (Field-of-View Cone) للمخلوقات في `creatureAI.ts` مع هامش سمعي قريب، لتعميق اللعب التسللي خلف ظهور المخلوقات.
- [ ] إضافة صدى خطوات الكهوف والمدينة القديمة في `soundEngine.ts` (`playFootstep` مع رنين قصير عند التواجد تحت الأرض).
- [ ] تحسين التنقل بلوحة المفاتيح في `GameHud.tsx` و`Overlays.tsx` عبر إزالة `tabIndex={-1}` غير الضروري ودعم `aria-live="polite"` للتنبيهات.
- [ ] تعزيز المؤثرات البصرية لـ `footstepVfx.ts` بآثار ثلج ورماد أكثر تباينًا حسب الطقس.

---

## الدورة 4 — 2026-12-30 (17:57 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **مخروط الرؤية الأمامي للمخلوقات (`src/game/creatureAI.ts`):**
  - إضافة دالة `isWithinCreatureVisionCone(creature, targetX, targetZ, halfAngleRad = 1.15, closeSenseRadius = 3.2)` لحساب مخروط رؤية أمامي بزاوية `~132°` مع حساسية قريبة بنصف قطر `3.2م`.
  - ربط المخروط بشرط `canSee` أثناء الدورية والبحث والتحري، مما يتيح لأيور التسلل الفعلي خلف ظهور المخلوقات دون رصد سحري بزاوية 360°.
- **صدى خطوات الكهوف والمدينة القديمة (`src/game/soundEngine.ts`):**
  - ترقية انعكاس الصوت في `playFootstep` على سطح `cave` إلى ارتداد ثلاثي المراحل (`115ms` ثم `245ms` ثم `410ms` مع تلاشي التردد والشدة) لإضفاء عمق صوتي مرعب داخل الكهوف الجوفية والمدينة المنسية.
- **آثار الأقدام في غبار الكهوف (`src/game/footstepVfx.ts`):**
  - توسيع نظام آثار الأقدام ليشمل سطح `cave` بحيث تترك خطوات أيور أثرًا خفيفًا على رماد وغبار الكهوف والآثار.
- **إمكانية الوصول للتنبيهات (`src/components/GameHud.tsx`):**
  - إضافة `role="status"` و`aria-live="polite"` و`aria-atomic="true"` لشريط الإشعارات وأحداث العالم الديناميكية.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة اختباري وحدة جديدين للتحقق من مخروط الرؤية الأمامي/الخلفي والتسلل خلف ظهر مخلوق في حالة دورية دون إثارة أي تنبيه.

### أولويات الدورة 5 (الساعة القادمة)
- [ ] إضافة صوت «لهاث الإرهاق» التوليدي في `soundEngine.ts` وربطه بانخفاض التحمل (`stamina < 20`) داخل `engine.ts` لتعميق الإحساس بالبقاء.
- [ ] تعزيز سلوك استجابة المخلوقات لضوء المصباح الكاشف (`flashlightOn`) في `creatureAI.ts` بحيث يوسّع مدى الرصد الأمامي بدقة عند تسليطه مباشرةً نحو المخلوق.
- [ ] إضافة ميزة إغلاق النوافذ المنبثقة بوضوح وتحسين خصائص `aria-label` في `src/components/Overlays.tsx`.
- [ ] تحسين توازن استهلاك البطارية والدفء في `src/game/survivalLogic.ts` مع اختبارات وحدة إضافية.

---

## الدورة 5 — 2026-12-30 (18:29 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **لهاث الإرهاق الصوتي التفاعلي (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - إضافة مؤثر صوتي توليدي `playExhaustedBreath(intensity)` يولّد أنفاسًا لاهثة مرشّحة تردديًا (`540Hz -> 320Hz`)، وربطه بمؤقت إيقاعي داخل `engine.ts` يعمل تلقائيًا كل `1.45s` عندما ينخفض التحمل عن `20` خارج المناطق الآمنة.
- **تفاعل المخلوقات مع شعاع المصباح الكاشف (`src/game/creatureAI.ts`):**
  - استخراج وتصدير دالة `isFlashlightAimedAtCreature(playerX, playerZ, playerYaw, creatureX, creatureZ)` لتوحيد منطق شعاع المصباح.
  - عند تسليط شعاع المصباح الكاشف مباشرةً نحو مخلوق غير «ظل الضباب»، يرتفع مدى الرصد (`1.48x`) ويكسر وهج الضوء التسلل الخلفي، مما يخلق قرارًا تكتيكيًا متوترًا بين الرؤية والتخفّي.
- **إمكانية الوصول لنوافذ الحوار (`src/components/Overlays.tsx`):**
  - إضافة `dir="rtl"` و`role="dialog"` و`aria-modal="true"` و`aria-label={node.speaker}` لحاوية الحوارات.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة اختباري وحدة جديدين للتحقق من دقة `isFlashlightAimedAtCreature` وتنبّه المخلوقات عند تسليط المصباح الكاشف نحوها.

### أولويات الدورة 6 (الساعة القادمة)
- [ ] مراجعة وتطوير منطق استهلاك البطارية والإطفاء التلقائي للمصباح عند نفادها في `src/game/survivalLogic.ts` مع اختبارات وحدة.
- [ ] تحسين سلوك البحث (`search`) للمخلوقات في `creatureAI.ts` لتدور برأسها وتمسح المكان بحثًا عن أيور بدل التوقف الساكن.
- [ ] إضافة تلميحات إضافية للبوصلة أو الرادار في `GameHud.tsx` عند اقتراب المخلوقات في حالة المطاردة.
- [ ] فحص وإغلاق أي فرص تسرب موارد أو تحسينات أداء في `src/game/entities3d.ts` و`src/game/materials.ts`.

---

## الدورة 6 — 2026-12-30 (19:37 UTC)

### القفزة التطويرية الطموحة المُنفّذة (8 ملفات كود واختبارات + سجل التطوير)
- **إصلاح خطأ نطاق حرج في «عواء القطيع» (`src/game/creatureAI.ts`):**
  - رفع تعريف `playerSafe` إلى النطاق الأعلى لدالة `stepCreatures` قبل `creatures.map`، مما أصلح خطأ `ReferenceError: playerSafe is not defined` الذي كان يحدث عند تفعيل عواء القطيع، وأعاد جميع اختبارات الذكاء الاصطناعي والوحدة إلى النجاح الكامل (30/30).
- **إدارة البطارية والإطفاء التلقائي الحتمي (`src/game/survivalLogic.ts`):**
  - استخراج وتصدير دالة `stepBattery(battery, flashlightOn, detectorOn, dt, inSafeZone)` لتوحيد استهلاك البطارية والشحن والإطفاء التلقائي للأدوات (`flashlightOn` و`detectorOn`) عند وصول البطارية إلى `0`، مع إغلاق ثغرة بقاء الكشاف مفتوحًا عند تحميل حفظ ببطارية فارغة داخل منطقة آمنة.
- **تدفق مستويات التفاصيل الواعي بحدود المجسّم (`src/game/streamingLod.ts`):**
  - ترقية `evaluateStreamingLod` و`StreamingLodController.update` لاعتماد المسافة إلى سطح كرة الإحاطة (`Math.max(0, dist - boundingRadius)`) بدل مركز المجسّم فقط، مما يمنع اختفاء تفاصيل المعالم والقصبات الكبيرة عندما تكون حافتها قريبة من الكاميرا.
- **التحقق من فرادة المعابد والأدلة في النهاية الحقيقية (`src/game/questSystem.ts`):**
  - ترقية `evaluateEnding` للتحقق من فرادة وصحة معرّفات المعابد السرية الثلاثة والأدلة السبعة عبر `Set`، لمنع التكرار من فتح نهاية `true_awakening` عن طريق الخطأ.
- **تحصين المخرج السينمائي ومؤثرات الخطوات (`src/game/cinematicDirector.ts` + `src/game/footstepVfx.ts`):**
  - تنقية وتقييد قيمة `dt` داخل `CinematicDirector.step(dt)` لحماية الكاميرا والتوقيت السينمائي من قيم `NaN` أو طفرات الإطارات عند العودة للتبويب.
  - حماية `FootstepVfxSystem.emitStep` ضد مصفوفات الأثر أو الغبار الفارغة لمنع أي قسمة على صفر (`% 0`).
- **تنبيه اقتراب المطاردة التكتيكي في الواجهة العربية (`src/components/GameHud.tsx`):**
  - ترقية شريط تحذير المخلوقات بخصائص `role="status"` و`aria-live="polite"` مع تمييز مستوى «خطر داهم» (`nearbyThreatLevel >= 0.72`) بنبض بصري وتوجيه واضح لكسر خط الرؤية أو استخدام النبضة الدفاعية (`F`).
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 4 اختبارات حتمية جديدة تغطي `stepBattery` داخل المنطقة الآمنة، `evaluateStreamingLod` الواعي بـ `boundingRadius`، التحقق من فرادة المعرّفات في `evaluateEnding`، وحماية `CinematicDirector.step(NaN)`.

### أولويات الدورة 7 (الساعة القادمة)
- [ ] معالجة حالة بدء شعاع الكاميرا داخل صندوق جدار موسّع في `clampCameraAgainstWallBoxes` داخل `src/game/terrainMath.ts` مع اختبار وحدة مخصص.
- [ ] إضافة مسار تحرير موارد GPU (`dispose`) للوحات ورموز المعابد السرية في `src/game/worldLandmarks.ts` لمنع تسرب الذاكرة عند إعادة البناء.
- [ ] تنقية مدخلات السرعة غير المنتهية (`NaN`) في `computeAyyurAnimationWeights` داخل `src/game/ayyurCharacter.ts` مع اختبار وحدة.
- [ ] إضافة مسار تظليل خفيف لمرحلة المعالجة اللاحقة (`postProcessing.ts`) على إعدادات الجودة المنخفضة وإضافة `role="dialog"` و`aria-modal="true"` لنوافذ الألغاز في `src/components/Overlays.tsx`.

---

## الدورة 7 — 2026-12-30 (20:06 UTC)

### القفزة التطويرية الطموحة المُنفّذة (9 ملفات كود واختبارات + سجل التطوير)
- **معالجة اختراق الكاميرا للجدران من الداخل (`src/game/terrainMath.ts`):**
  - ترقية `clampCameraAgainstWallBoxes` لمعالجة حالة بدء شعاع الكاميرا داخل صندوق جدار موسّع (`originInside && tmax > 0.04`) بحيث تبقى الكاميرا محجوزة على الجانب القريب ولا تخترق الجدار إلى الجهة المقابلة.
- **تحرير موارد GPU للمعالم والمعابد (`src/game/worldLandmarks.ts` + `src/game/postProcessing.ts`):**
  - إضافة دالة `dispose()` إلى `WorldLandmarksResult` لتحرير خامات اللوحات المولّدة (`CanvasTexture`) ومواد الأجرام السحرية والنجوم والشفق عند إعادة بناء العالم دون المساس بالمواد المشتركة.
  - ترقية `dispose()` في `postProcessing.ts` لتحرير `cinematicPass.material` و`fxaaPass.material` صراحةً لمنع تسرب موارد التظليل.
- **تحصين الرسوم المتحركة والذكاء الاصطناعي والطقس ضد القيم غير المنتهية (`src/game/ayyurCharacter.ts` + `src/game/creatureAI.ts` + `src/game/graphicsConfig.ts`):**
  - تنقية `horizontalSpeed` و`interactTimer` و`pulseCastTimer` داخل `computeAyyurAnimationWeights` لمنع تسرب `NaN` إلى أوزان التحريك.
  - تحصين `stepCreatures` (`dtRaw`) و`stepWeatherState` (`dt`) ضد القيم غير المنتهية (`NaN`) للحفاظ على استقرار المؤقتات والحركة وشدة الطقس.
- **حساب التقدّم الفريد للمهام الجانبية والسرية (`src/game/questSystem.ts`):**
  - توحيد `evaluateQuests` مع `evaluateEnding` بالتحقق من فرادة وصحة معرّفات المواقد والصناديق والأدلة والمعابد السرية عبر `Set`، لمنع التكرار من إكمال المهام خطأً.
- **إمكانية الوصول لنوافذ الألغاز العربية (`src/components/Overlays.tsx`):**
  - إضافة `dir="rtl"` و`role="dialog"` و`aria-modal="true"` و`aria-label="نافذة اللغز"` على حاوية `PuzzleModal`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **35/35 اختباراً ناجحاً**) تغطي كبح الكاميرا داخل الجدران، تنقية `NaN` في تحريك أيور وذكاء المخلوقات ودورة الطقس، وإزالة التكرار في `evaluateQuests`.

### أولويات الدورة 8 (الساعة القادمة)
- [ ] إضافة مسار تظليل خفيف داخل شادر المعالجة اللاحقة (`postProcessing.ts`) يتخطى التمويه الطرفي رباعي العينات والتباين الدقيق على الإعداد المنخفض (`low`).
- [ ] تحصين `AmanarSoundEngine.updateAmbience` في `src/game/soundEngine.ts` عبر دالة تنقية نقية لـ `dt` و`threatLevel` و`dreadLevel` مع اختبار وحدة.
- [ ] ربط استدعاء `landmarks.dispose()` داخل مسار إعادة البناء/التنظيف في `src/game/engine.ts` وفحص تنظيف موارد `entities3d.ts`.
- [ ] تحسين تفاعل شاشة العنوان (`TitleScreen.tsx`) وتجربة لوحة المفاتيح (`Tab` / `Escape`) عبر النوافذ المنبثقة.

---

## الدورة 8 — 2026-12-30 (21:01 UTC)

### القفزة التطويرية الطموحة المُنفّذة (7 ملفات كود واختبارات + سجل التطوير)
- **مسار تظليل خفيف لإعداد الجودة المنخفضة (`src/game/postProcessing.ts`):**
  - إضافة موحّد `uLowQuality` في `AmanarCinematicShader` يتخطى التمويه الطرفي رباعي العينات (DOF) وعينات التباين الدقيق (Micro-AO) عند تفعيل الإعداد المنخفض (`low`) لتخفيف حمل البطاقة الرسومية لكل بكسل مع الحفاظ الكامل على المظهر السينمائي في الإعدادات الأعلى.
  - إضافة `outputPass.dispose()` في `dispose()` لإغلاق آخر تسرب محتمل لموارد التظليل عند إعادة بناء خط المعالجة اللاحقة.
- **تحصين محرّك الصوتيات المحيطية (`src/game/soundEngine.ts`):**
  - استخراج وتصدير دالة نقية `sanitizeAmbienceInputs(dt, threatLevel, dreadLevel)` وربطها داخل `AmanarSoundEngine.updateAmbience` لتقييد `dt` و`threatLevel` و`dreadLevel` ومنع قيم `NaN`/`Infinity` من تعطيل مؤقتات الموسيقى أو أهداف Web Audio.
- **إغلاق تسربات GPU في المحرك (`src/game/engine.ts`):**
  - تحرير `roomEnv.dispose()` فور توليد خريطة الإضاءة `PMREM` عند بدء التشغيل، وربط `this.world?.landmarks?.dispose()` داخل `AmanarEngine.dispose()`.
- **تحصين دورة البقاء وإمكانية الوصول بلوحة المفاتيح (`src/game/survivalLogic.ts` + `src/components/GameHud.tsx`):**
  - تنقية `input.dt` و`nearbyThreatLevel` ضد `NaN` في `stepSurvival`.
  - إزالة `tabIndex={-1}` من أزرار الواجهة التفاعلية في `GameHud.tsx` لتمكين التنقّل الكامل بلوحة المفاتيح.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 3 اختبارات حتمية جديدة (إجمالي **38/38 اختباراً ناجحاً**) تغطي `sanitizeAmbienceInputs`، وتنقية `stepSurvival` من `NaN`، واختبار استبعاد العناصر خارج مجال الرؤية في `evaluateStreamingLod`.

### أولويات الدورة 9 (الساعة القادمة)
- [ ] التحقق من معرّفات الأدلة المعتمدة فقط في `evaluateQuests` (`src/game/questSystem.ts`) بحيث لا تُحتسب سلاسل نصية غير معرّفة ضمن مهمة المخطوطات.
- [ ] تحرير موارد المجسّم المحمّل جزئياً عند رفض `loadAyyurGlb` بسبب نقص مقطع تحريك في `src/game/ayyurCharacter.ts`.
- [ ] إضافة مسار تحرير صريح لمواد اللاعب المملوكة (`leather` و`silverMat`) في `src/game/entities3d.ts`.
- [ ] تعزيز إدارة تركيز لوحة المفاتيح (`Tab` / `Escape`) وإعادة التركيز عند إغلاق النوافذ المنبثقة في `src/App.tsx`.

---

## الدورة 9 — 2026-12-30 (22:42 UTC)

### القفزة التطويرية الطموحة المُنفّذة (7 ملفات كود واختبارات + سجل التطوير)
- **التحقق الصارم من معرّفات الأدلة المعتمدة (`src/game/questSystem.ts`):**
  - ربط `evaluateQuests` و`evaluateEnding` بقائمة الأدلة الرسمية `WORLD_CLUES` بحيث لا تُحتسب أي سلاسل نصية مجهولة أو ملفّقة في تقدّم مهمة المخطوطات أو فتح النهاية الحقيقية `true_awakening`.
- **تحرير موارد GPU عند رفض تحميل مجسّم أيور (`src/game/ayyurCharacter.ts`):**
  - عند رفض `loadAyyurGlb` بسبب نقص مقطع تحريك أساسي، يتم اجتياز المشهد المحمّل وتحرير جميع الهندسات والمواد والخامات تلقائياً لمنع تسرب ذاكرة البطاقة الرسومية.
- **تحصين وميض الفانوس والضرر ودورة الطقس ضد `NaN` (`src/game/dynamicLighting.ts` + `src/game/survivalLogic.ts` + `src/game/graphicsConfig.ts`):**
  - تنقية مدخلات `elapsed` و`windStrength` و`threatLevel` داخل `evaluateLanternFlicker`.
  - تحصين `applyCreatureDamage` ضد قيم الضرر غير المنتهية أو غير الموجبة (`NaN`, `0`, سالب) لحماية شريط الصحة من التلوث بـ `NaN`.
  - استعادة `prev.duration` تلقائياً إلى قيمة منتهية موجبة داخل `stepWeatherState` إذا تضرّرت بقيمة `NaN`.
- **حماية اختصارات لوحة المفاتيح أثناء الإدخال (`src/App.tsx`):**
  - تجاهل اختصارات اللعب العامة (`M`, `I`, `J`...) عندما يكون التركيز داخل حقول `INPUT` أو `TEXTAREA` أو `SELECT` (مع إبقاء `Escape` فعّالاً).
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 4 اختبارات حتمية جديدة (إجمالي **42/42 اختباراً ناجحاً**) تغطي رفض الأدلة المجهولة، وتنقية `evaluateLanternFlicker`، وحماية `applyCreatureDamage(NaN)`، وتعافي `stepWeatherState` من `duration: NaN`.

### أولويات الدورة 10 (الساعة القادمة)
- [ ] إضافة دالة `dispose()` صريحة على `PlayerRig` في `src/game/entities3d.ts` لتحرير المواد المملوكة للاعب (`leather` و`silverMat`) وربطها داخل `engine.ts`.
- [ ] تحصين `clampCameraAgainstWallBoxes` في `src/game/terrainMath.ts` لمنع تجاوز الهدف عند بدء الشعاع داخل صندوق جدار لمسافة أقصر من `0.22`.
- [ ] تحصين `AmanarSoundEngine.unlock()` في `src/game/soundEngine.ts` لإغلاق وتنظيف `AudioContext` الجزئي عند حدوث خطأ أثناء التهيئة.
- [ ] تحصين `buildCinematicSequence` في `src/game/cinematicDirector.ts` ضد إحداثيات الإرساء غير المنتهية (`NaN`/`Infinity`) مع اختبار وحدة.

---

## الدورة 10 — 2026-12-30 (23:47 UTC)

### القفزة التطويرية الطموحة المُنفّذة (9 ملفات كود واختبارات + سجل التطوير)
- **تحرير موارد شخصية أيور بالكامل (`src/game/entities3d.ts` + `src/game/engine.ts`):**
  - إضافة دالة `dispose()` على واجهة `PlayerRig` لتحرير جميع المواد والهندسات والخامات المملوكة للشخصية (`leather`، `silverMat`، `lanternHaloMat`، `beamMat`/`beamGeo`، `pulseMat`/`pulseGeo` و`glbModel`) وإيقاف `AnimationMixer`، وربط استدعائها داخل `AmanarEngine.dispose()`.
- **منع تجاوز الكاميرا للهدف في الأشعة القصيرة داخل الجدران (`src/game/terrainMath.ts`):**
  - تقييد `safeT` داخل `clampCameraAgainstWallBoxes` بحيث لا يتجاوز أبداً `bestT` حتى عندما يبدأ الشعاع داخل صندوق جدار لمسافة أقصر من `0.22`.
- **تنظيف تعاملي لمحرّك الصوتيات عند فشل التهيئة (`src/game/soundEngine.ts`):**
  - ترقية كتلة `catch` في `AmanarSoundEngine.unlock()` لإيقاف وفصل العقد وإغلاق `AudioContext` الجزئي وإعادة تصفير المراجع حتى لا تتسرب موارد صوتية.
- **تحصين الإخراج السينمائي والإضاءة الديناميكية وتدفق LOD ضد `NaN` (`src/game/cinematicDirector.ts` + `src/game/dynamicLighting.ts` + `src/game/streamingLod.ts`):**
  - تنقية إحداثيات الإرساء (`x`, `y`, `z`) في `CinematicDirector.start`.
  - تنقية `timeOfDay` و`indoorBlend` و`lightningFlash` و`pulseFlash` في `evaluateDynamicLighting`.
  - تنقية `lodMult` والمسافات في `evaluateStreamingLod` للعودة إلى `1.0` بدل إخفاء التفاصيل القريبة.
- **تجميع واستهلاك المكونات عبر الحزم المتعددة في التصنيع (`src/game/questSystem.ts`):**
  - ترقية `canCraftRecipe` و`craftRecipe` لجمع كميات المكونات المتكررة عبر عدة خانات في الحقيبة واستهلاكها تدريجياً بدقة.
- **إصلاح استيراد مكرر وتوسيع اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إزالة الاستيراد المكرر لـ `WORLD_CLUES` وإضافة 5 اختبارات حتمية جديدة (إجمالي **47/47 اختباراً ناجحاً**).

### أولويات الدورة 11 (الساعة القادمة)
- [ ] توسيع تحرير خامات `loadAyyurGlb` عند الرفض في `ayyurCharacter.ts` ليشمل `alphaMap` و`bumpMap` و`aoMap`.
- [ ] إضافة حصر تركيز لوحة المفاتيح (`Tab` focus trap) وإعادة التركيز عند إغلاق النوافذ المودالية في `src/App.tsx`.
- [ ] إضافة تباطؤ (Hysteresis) زمني أو هامشي لاستبعاد العناصر عند حافة مجال الرؤية في `StreamingLodController` لتقليل الوميض عند دوران الكاميرا السريع.
- [ ] إضافة مسار تحرير لمواد رؤوس الشخصيات (`scleraMat` و`lipMat`) ومواد نوافذ القصبات (`winGlowMat`) في `entities3d.ts` و`worldBuilder.ts`.

---

## الدورة 11 — 2026-12-31 (00:26 UTC)

### القفزة التطويرية الطموحة المُنفّذة (9 ملفات كود واختبارات + سجل التطوير)
- **تحرير شامل لخامات وموارد GPU (`src/game/ayyurCharacter.ts` + `src/game/entities3d.ts` + `src/game/worldBuilder.ts` + `src/game/engine.ts`):**
  - استخراج وتصدير دالة `disposeObject3DResources(root)` مع إزالة التكرار عبر `Set` لتحرير الهندسات والمواد وجميع قنوات الخامات (`map`، `normalMap`، `roughnessMap`، `metalnessMap`، `emissiveMap`، `alphaMap`، `bumpMap`، `aoMap`، `displacementMap`، `lightMap`) عند رفض تحميل GLB أو التنظيف النهائي.
  - إضافة مسارات `dispose()` صريحة على `NpcRig` (تحرير `scleraMat` و`lipMat` وهالة المصباح والهندسات)، وعلى `CreatureRig` (تحرير حلقة التحذير ومواد الوميض)، وعلى `BuiltWorld` (تحرير `landmarks` ومواد توهج نوافذ القصبات `winGlowMat`)، وربطها جميعاً داخل `AmanarEngine.dispose()`.
- **هامش تباطؤ حافة مجال الرؤية في تدفّق المستويات (`src/game/streamingLod.ts`):**
  - إضافة آلية `frustumGraceFrames` (4 إطارات سماح) داخل `evaluateStreamingLod` و`StreamingLodController` للاحتفاظ مؤقتاً بتفاصيل المعالم القريبة عند حافة مجال الرؤية أثناء الدوران السريع للكاميرا، مما يمنع وميض وقفزات LOD دون التضحية بكفاءة الاستبعاد خارج الرؤية.
- **حصر التركيز بلوحة المفاتيح وتوحيد حوارات RTL (`src/App.tsx` + `src/components/Overlays.tsx`):**
  - إضافة حصر تركيز (`Tab` / `Shift+Tab` focus trap) تلقائي داخل النافذة الحوارية النشطة مع نقل التركيز إليها عند الفتح واستعادة التركيز للعنصر السابق عند الإغلاق في `src/App.tsx`.
  - توحيد خصائص `dir="rtl"` و`role="dialog"` و`aria-modal="true"` و`aria-label` عربي عبر جميع النوافذ الست في `src/components/Overlays.tsx` (الحقيبة، المذكرة، الإعدادات، النهاية، الحوار، والألغاز).
- **تفعيل همسة الرعب الاتجاهية فور لحظة الإقفال (`src/game/engine.ts`) وتحصين الألغاز (`src/game/puzzleLogic.ts`):**
  - شمول حالة `detect` في فحص أقرب مخلوق منبّه داخل `engine.ts` حتى تنطلق همسة الرعب المكانية (`playThreatWhisper`) فور إقفال المخلوق على أيور.
  - تحصين دوال التحقق في `puzzleLogic.ts` (`checkMirrorsSolved`، `checkSluicesSolved`، `checkChimesSolved`، `checkTifinaghSolved`) ضد المدخلات غير المنتهية (`NaN`/`Infinity`) أو التالفة.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **52/52 اختباراً ناجحاً**) تغطي `disposeObject3DResources`، وتباطؤ حافة مجال الرؤية في `evaluateStreamingLod` و`StreamingLodController`، وانتقال `detect`/`search` في الذكاء الاصطناعي، وتحصين دوال الألغاز.

### أولويات الدورة 12 (الساعة القادمة)
- [ ] توسيع `BuiltWorld.dispose()` في `src/game/worldBuilder.ts` لتحرير هندسات العالم المملوكة (التضاريس، الجزيئات المحيطية، السماء، الشلال، والنهر) مع التحقق من عدم المساس بالمواد المشتركة في `WorldMaterialLibrary`.
- [ ] تطوير سلوك «التمويه الصوتي / الاستجابة للرمي أو النبضة» أو تحسين توزيع نقاط الدوريات للمخلوقات في `src/game/creatureAI.ts` مع حالة توتر صوتي متدرّج.
- [ ] إضافة مؤشر اتجاهي لطيف في البوصلة (`src/components/GameHud.tsx`) يُظهر المسافة واتجاه أقرب معبد سري أو دليل عند تشغيل كاشف الآثار (`detectorOn`).
- [ ] إضافة اختبارات وحدة جديدة تغطي سلوك `BuiltWorld` / `NpcRig` / `CreatureRig` وتحصين `terrainMath.ts` لحدود الخريطة والارتفاعات.

---

## الدورة 12 — 2026-12-31 (01:36 UTC)

### القفزة التطويرية الطموحة المُنفّذة (8 ملفات كود واختبارات + سجل التطوير)
- **كاشف الآثار الاتجاهي الحي للمزارات والأدلة والمخلوقات (`src/game/questSystem.ts` + `src/game/types.ts` + `src/game/engine.ts` + `src/components/GameHud.tsx`):**
  - بناء وتصدير دالة نقية `computeDetectorReading` تمسح المزارات السرية الثلاثة (`SECRET_SHRINES`) والأدلة السبعة (`WORLD_CLUES`) والمخلوقات النشطة ضمن نطاق `48م`، وتُرجع شدة الإشارة والزاوية النسبية (`relativeAngleRad`) والمسافة بالأمتار ونوع الهدف (`shrine` / `clue` / `creature`).
  - ربط القراءة الحية بـ `HudSnapshot` في `engine.ts` (استبدال `detectorTargetAngle: null` الثابت) وترقية شريط كاشف الآثار في `GameHud.tsx` بسهم بوصلة دوّار حي، ومسافة بالأمتار، وشريط قوة إشارة، وتصنيف عربي فوري للهدف مع سمات `role="status"` و`aria-live="polite"`.
- **حلقة الصدى الصوتي للنبضة الدفاعية (`src/game/creatureAI.ts`):**
  - ترقية `applyDefensivePulse` بإضافة حلقة صدى خارجية (`12.5م–26م`) بحيث تصعق النبضة `[F]` المخلوقات القريبة وتدفعها للخلف، بينما تسمع المخلوقات الأبعد في حلقة الصدى دويّ النبضة فتنتقل إلى حالة التحري (`investigate`) نحو مصدر الصوت—مما يعمّق التوتر والقرار التكتيكي في البقاء.
- **تحرير كامل لهندسات العالم في `BuiltWorld.dispose()` (`src/game/worldBuilder.ts`):**
  - ترقية `BuiltWorld.dispose()` لتكون آمنة التكرار (idempotent) وتحرّر جميع هندسات العالم المملوكة (`BufferGeometry`) عبر `Set` مع إبقاء المواد المشتركة في `WorldMaterialLibrary` محمية.
- **تحصين دالة ارتفاع التضاريس ضد `NaN` (`src/game/terrainMath.ts`):**
  - تنقية إحداثيات `groundHeightAt(rawX, rawZ)` ضد `NaN`/`Infinity` لمنع تسرّب قيم غير منتهية إلى الفيزياء أو تموضع المخلوقات.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **57/57 اختباراً ناجحاً**) تغطي كاشف الآثار الاتجاهي والزاوية يميناً ويساراً، وحلقة الصدى الصوتي في `applyDefensivePulse`، وتنقية `groundHeightAt(NaN, Infinity)`.

### أولويات الدورة 13 (الساعة القادمة)
- [ ] إضافة نظام «نبض القلب / ارتجاف بصري» تفاعلي أو تنبيه صوتي مميز عند اكتشاف مزار سري أو اقتراب كاشف الآثار لمسافة `< 8م` في `soundEngine.ts` و`engine.ts`.
- [ ] إضافة حالة «التعافي الحذر» أو تباطؤ حركة المخلوقات على المنحدرات الثلجية الحادة في `creatureAI.ts` وربطها بمعلومات التضاريس.
- [ ] إضافة عرض لعدد المزارات والمواقد والصناديق في شاشة النهاية (`GameOverModal` في `Overlays.tsx`) لتوثيق إنجازات الرحلة الكاملة باللغة العربية.
- [ ] إضافة اختبارات وحدة جديدة لتغطية تغييرات الدورة 13 والتحقق من سلامة جميع مسارات البقاء والذكاء الاصطناعي.

---

## الدورة 13 — 2026-12-31 (02:58 UTC)

### القفزة التطويرية الطموحة المُنفّذة (7 ملفات كود واختبارات + سجل التطوير)
- **رنين أوتار توافقي عند الاقتراب من المزارات والأدلة (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - إضافة دالة `playDetectorProximityChime(kind: 'shrine' | 'clue')` في `AmanarSoundEngine` تعزف ثنائية توافقية مميزة للأوتار (`587.33Hz -> 880Hz` للمزارات السرية، و`523.25Hz -> 659.25Hz` للشواهد الأثرية)، وربطها في `engine.ts` لتنطلق تلقائياً عند اقتراب كاشف الآثار لمسافة `<= 8م` من هدف غير مكتشف، مع تنقية `strength` في `playDetectorPing`.
- **فيزياء انحدار التضاريس لسرعة المخلوقات (`src/game/creatureAI.ts`):**
  - استخراج وتصدير دالة `computeCreatureSlopeSpeedScale(archetype, slopeTan)` وربطها بـ `getTerrainSlope(c.x, c.z)` داخل `stepCreatures`؛ تتباطأ المخلوقات العادية على المنحدرات الجبلية الحادة (حتى `0.68x`) بينما يحتفظ «مطارد الثلوج» (`snow_stalker`) بتماسك جبلي عالٍ (`>= 0.88x`)، مما يجعل التضاريس عنصراً تكتيكياً حقيقياً في المطاردة.
- **تقييم إتمام الرحلة ورتبة الاستكشاف العربية (`src/game/questSystem.ts` + `src/components/Overlays.tsx`):**
  - بناء وتصدير دالة `computeExpeditionCompletion(stats)` لحساب نسبة الإتمام الموزونة (`0–100%`) ورتبة الاستكشاف العربية (`حارس أمانار الأسطوري`، `خبير قمم الأطلس`، `مستكشف الجبال`، `عابر الضباب`).
  - ترقية شاشة النهاية `GameOverModal` في `Overlays.tsx` لإضافة بطاقة «الصناديق» (`chestsOpened/chestsTotal`) وبطاقة «رتبة الاستكشاف» مع النسبة المئوية الكاملة.
- **تحصين مؤثرات خطوات الأقدام (`src/game/footstepVfx.ts`):**
  - حماية `FootstepVfxSystem.emitStep` ضد الإحداثيات أو شدة الخطوة غير المنتهية (`NaN`/`Infinity`) لمنع تلوث مصفوفات `InstancedMesh`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **62/62 اختباراً ناجحاً**) تغطي `computeCreatureSlopeSpeedScale`، وحساب ورتب `computeExpeditionCompletion`، وحد القرب `<= 8م` في `computeDetectorReading`، واستقرار حركة المخلوقات على المنحدرات الثلجية.

### أولويات الدورة 14 (الساعة القادمة)
- [ ] إضافة نظام «نبض تحذيري بصري للبطارية المنخفضة» (`battery < 18%`) في `GameHud.tsx` مع تحذير صوتي خافت لمرة واحدة في `soundEngine.ts` و`engine.ts`.
- [ ] إضافة تدرّج ديناميكي لكثافة جزيئات الثلج والرماد والضباب في `worldBuilder.ts` / `engine.ts` حسب شدة الطقس الحالية (`weather.fogMultiplier`).
- [ ] تحصين `resolveWorldCollisions` و`computeSlopeMovement` في `terrainMath.ts` ضد مدخلات السرعة أو الإحداثيات غير المنتهية (`NaN`).
- [ ] إضافة اختبارات وحدة جديدة لتغطية تغييرات الدورة 14.

---

## الدورة 14 — 2026-12-31 (03:35 UTC)

### القفزة التطويرية الطموحة المُنفّذة (7 ملفات كود واختبارات + سجل التطوير)
- **نبض تحذيري بصري وصوتي لانخفاض البطارية (`src/game/survivalLogic.ts` + `src/game/soundEngine.ts` + `src/game/engine.ts` + `src/components/GameHud.tsx`):**
  - تصدير ثوابت `LOW_BATTERY_THRESHOLD (18%)` و`LOW_BATTERY_RESET_THRESHOLD (25%)` ودالة `isLowBatteryWarning` في `survivalLogic.ts`.
  - إضافة مؤثر صوتي خافت لمرة واحدة `playLowBatteryAlert()` في `soundEngine.ts` (نغمتان هابطتان `440Hz -> 329.63Hz`) مع إشعار عربي فوري في `engine.ts` وهستيريا إعادة تفعيل عند الشحن فوق `25%`.
  - ترقية عدّاد البطارية في `GameHud.tsx` بنقطة ونبض تحذيري كهرماني («منخفضة» تحت `18%`) أو قرمزي («حرجة» عند `<= 5%`) مع سمات `role="status"` و`aria-live="polite"`.
- **تدرّج ديناميكي لكثافة جزيئات الطقس (`src/game/dynamicLighting.ts` + `src/game/engine.ts`):**
  - بناء وتصدير دالة `computeWeatherParticleScale(fogMultiplier, snowIntensity, rainIntensity)` لحساب معاملات كثافة الجزيئات والشفافية والحجم ديناميكياً حسب شدة الضباب والعاصفة.
  - ربطها بـ `setDrawRange` لكل من جزيئات التساقط (`ambientParticles`) وجمر المواقد والرماد (`emberLeafParticles`) في `engine.ts` لتكثيف العواصف الثلجية والمطرية وتوفير موارد GPU في الصحو.
- **تحصين فيزياء المنحدرات والتصادم ضد `NaN` (`src/game/terrainMath.ts`):**
  - تنقية الإحداثيات والسرعات ونصف قطر الممثل في `computeSlopeMovement` و`resolveWorldCollisions` و`moveWithSubsteppedCollisions` لمنع أي قيم غير منتهية (`NaN`/`Infinity`) من تجميد خطوات التصادم أو إفساد موقع أيور والمخلوقات.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **67/67 اختباراً ناجحاً**) تغطي تحذير البطارية المنخفضة، وتدرّج جزيئات الطقس، وتحصين دوال المنحدرات والتصادم الفرعي.

### أولويات الدورة 15 (الساعة القادمة)
- [ ] إضافة نظام «نبض القلب الصوتي المتسارع» (`playHeartbeatPulse`) في `soundEngine.ts` وربطه بارتفاع التوتّر (`dread > 0.65`) أو انخفاض الصحة الحرج (`health < 25`) داخل `engine.ts`.
- [ ] تعزيز سلوك المخلوقات في `creatureAI.ts` بإضافة فترة «تراجع مؤقت عن الموقد» (`hearthRecoil`) عندما يقترب المخلوق المطارد من حدود منطقة آمنة مضاءة.
- [ ] إضافة عرض تفاعلي لمسافة أقرب موقد آمن في البوصلة أو شريط التبريد الحاد (`tempCrit`) داخل `GameHud.tsx` لتوجيه اللاعب أثناء العواصف الثلجية.
- [ ] إضافة اختبارات وحدة جديدة لتغطية تغييرات الدورة 15.

---

## الدورة 15 — 2026-12-31 (04:22 UTC)

### القفزة التطويرية الطموحة المُنفّذة (7 ملفات كود واختبارات + سجل التطوير)
- **نبض القلب الصوتي المتسارع تحت التوتّر والخطر الحرج (`src/game/survivalLogic.ts` + `src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - بناء وتصدير دالة `computeHeartbeatInterval(dread, health, inSafeZone)` لحساب إيقاع النبض المتسارع (`0.95s` حتى `0.48s`) عند ارتفاع الرهبة (`dread > 0.65`) أو هبوط الصحة الحرج (`health < 25`) خارج المناطق الآمنة.
  - إضافة مؤثر صوتي توليدي ثنائي النبضة `playHeartbeatPulse(intensity)` («دب-دب» بتردد `58Hz -> 36Hz` متبوعاً بـ `66Hz -> 40Hz`) في `soundEngine.ts` وربطه بـ `heartbeatTimer` داخل `engine.ts`.
- **تراجع المخلوقات الفيزيائي عن نار المواقد الآمنة (`src/game/creatureAI.ts`):**
  - استخراج وتصدير دالة `computeHearthRecoil(x, z, margin = 1.6)` وربطها داخل `stepCreatures` بحيث ترتد المخلوقات المطارِدة أو المتحرّية فعلياً بعيداً عن محيط نار المواقد الآمنة مع وميض ردع وإسقاط رخصة الهجوم والعودة إلى منطقتها.
- **مؤشر أقرب موقد آمن أثناء البرد الحاد (`src/game/terrainMath.ts` + `src/components/GameHud.tsx`):**
  - تصدير دالة `findNearestSafeHearth(x, z)` في `terrainMath.ts` وعرض شريط توجيه نابض باللغة العربية («أقرب موقد: ... · Xم») داخل لوحة الحيويات في `GameHud.tsx` فور هبوط الحرارة عن `32°م` خارج المناطق الآمنة.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **72/72 اختباراً ناجحاً**) تغطي `findNearestSafeHearth`، و`computeHearthRecoil`، وارتداد المخلوق المطارد من محيط الموقد، وتسارع `computeHeartbeatInterval` وتنقية قيم `NaN`.

### أولويات الدورة 16 (الساعة القادمة)
- [ ] إضافة نظام «إسكات الخطوات والتنفس التكتيكي» أو مؤثر بصري/صوتي للبرد القارس (ارتجاف الصقيع عند `temperature < 32°`) في `soundEngine.ts` و`postProcessing.ts` / `engine.ts`.
- [ ] ترقية `worldLandmarks.ts` أو `questSystem.ts` بإضافة دالة حساب المسافة والاتجاه لأقرب لغز غير محلول لتوجيه اللاعب عند فتح الدفتر (`Overlays.tsx`).
- [ ] تحصين `evaluateDynamicLighting` و`advanceTimeOfDay` في `dynamicLighting.ts` ضد مدخلات `dt` أو `timeOfDay` غير المنتهية (`NaN`/`Infinity`).
- [ ] إضافة اختبارات وحدة جديدة لتغطية تغييرات الدورة 16.

---

## الدورة 16 — 2026-12-31 (05:58 UTC)

### القفزة التطويرية الطموحة المُنفّذة (7 ملفات كود واختبارات + سجل التطوير)
- **ارتجاف الصقيع الصوتي والاهتزاز الخفيف عند البرد القارس (`src/game/survivalLogic.ts` + `src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - بناء وتصدير `computeFrostShiverIntensity(temperature, inSafeZone)` لحساب شدة الصقيع (`0..1`) تحت `32°م` خارج المواقد الآمنة.
  - إضافة مؤثر صوتي توليدي `playFrostShiver(intensity)` بمعدّل ارتجاف `13Hz` في `soundEngine.ts`، وربطه في `engine.ts` مع هزّة كاميرا دقيقة (`trauma`) تتسارع كلما اشتد البرد.
- **توجيه أقرب لغز غير محلول بالاتجاه العربي والمسافة (`src/game/questSystem.ts` + `src/components/Overlays.tsx`):**
  - تصدير `PUZZLE_LOCATIONS` و`getArabicCompassDirection(dx, dz)` (الاتجاهات الثمانية العربية) ودالة `findNearestUnsolvedPuzzle(x, z, puzzles)` مع احترام قفل بوابة المدينة العتيقة (`caveGateOpen`).
  - عرض بطاقة «أقرب لغز غير محلول» داخل مذكرة الاستكشاف (`JournalModal`) بالاتجاه والمسافة بالأمتار واسم الإقليم.
- **تحصين ساعة السماء والإضاءة الديناميكية ضد `NaN` (`src/game/dynamicLighting.ts`):**
  - تنقية المدخلات غير المنتهية (`NaN`/`Infinity`) في `advanceTimeOfDay` و`formatClockHours` و`getLightingPhaseLabel` لضمان استقرار دورة الليل والنهار دائماً.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **77/77 اختباراً ناجحاً**) تغطي شدة الصقيع، والبوصلة العربية الثمانية، وإيجاد أقرب لغز غير محلول، وتحصين `advanceTimeOfDay` و`evaluateDynamicLighting`.

### أولويات الدورة 17 (الساعة القادمة)
- [ ] إضافة نظام «نبضة التميمة الواقية» أو تخفيف تراكم الرهبة (`dread`) تلقائياً عند ارتداء تميمة أمانار (`amuletEquipped`) مع اختبار توازن واضح في `survivalLogic.ts`.
- [ ] إضافة ملخّص تقدم الألغاز السريعة (عدد الألغاز المحلولة/الإجمالي + قائمة حالة كل لغز) داخل تبويب المهام في `Overlays.tsx`.
- [ ] تحصين `evaluateStreamingLod` و`StreamingLodController` في `streamingLod.ts` ضد مسافات أو إحداثيات كاميرا غير منتهية (`NaN`).
- [ ] إضافة اختبارات وحدة جديدة لتغطية تغييرات الدورة 17.

---

## الدورة 17 — 2026-12-31 (06:32 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **هالة التميمة الواقية لتخفيف الرهبة (`src/game/survivalLogic.ts`):**
  - استخراج وتصدير `computeAmuletWardBonus(amuletEquipped)` كمصدر حقيقة واحد لتأثير تميمة أمانار (تخفيف تراكم الرهبة إلى `0.62x`، وتسريع تهدئة الرهبة بمقدار `+0.14/s`، وتخفيف ضرر المخلوقات إلى `0.65x`) وربطه بكل من `stepSurvival` و`applyCreatureDamage`.
- **ملخّص تقدّم الألغاز السبعة في مذكرة الاستكشاف (`src/game/questSystem.ts` + `src/components/Overlays.tsx`):**
  - بناء وتصدير `summarizePuzzleProgress(puzzles)` في `questSystem.ts` لعرض حالة كل لغز (`محلول` / `مقفل` / `متاح`) مع عدّاد الإجمالي (`X/7`).
  - عرض شبكة «تقدّم ألغاز الأطلس» أعلى تبويب المهام في `JournalModal` داخل `Overlays.tsx`.
- **تحصين `StreamingLodController` ضد إحداثيات الكاميرا غير المنتهية (`src/game/streamingLod.ts`):**
  - حماية `StreamingLodController.update` بفحص `camValid` وتنقية `boundingRadius` والمسافة ضد قيم `NaN`/`Infinity` لضمان عدم اختفاء أو تجمّد معالم العالم.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **82/82 اختباراً ناجحاً**) تغطي هالة التميمة الواقية، وملخّص تقدّم الألغاز، وتحصين `evaluateStreamingLod` و`StreamingLodController` و`applyCreatureDamage`.

### أولويات الدورة 18 (الساعة القادمة)
- [ ] إضافة شارة «هالة التميمة نشطة» الخفيفة في `GameHud.tsx` عند ارتداء التميمة أثناء ارتفاع الرهبة (`dread > 0.25`) لتوضيح أثر الحماية للاعب فورياً.
- [ ] تحصين `computeAyyurAnimationWeights` في `ayyurCharacter.ts` ضد السرعات أو قيم الميل غير المنتهية (`NaN`) وإضافة اختبارات وحدة لها.
- [ ] تحسين `evaluateWeather` / نظام الطقس في `weatherSystem.ts` (أو `questSystem.ts`) بضمان انتقالات طقس ناعمة محصّنة ضد `NaN` وتغطيتها باختبارات وحدة.
- [ ] إضافة اختبارات وحدة جديدة لتغطية تغييرات الدورة 18.

---

## الدورة 18 — 2026-12-31 (07:38 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **إصلاح تعافي الطقس وحساب الرؤية الجوية (`src/game/graphicsConfig.ts`):**
  - إصلاح خلل تعافي `duration` عند التفاف مؤقت الطقس في `stepWeatherState` (اعتماد `duration` المنقّاة بدل `prev.duration`) وتنقية جميع قنوات الطقس الخمس (`wetness`، `windStrength`، `fogMultiplier`، `snowIntensity`، `rainIntensity`) ضد قيم `NaN`/`Infinity`.
  - إضافة وتصدير دالة `computeWeatherVisibilityFactor(weather, biome)` لحساب معامل الرؤية الجوية (`0.35..1.0`) حسب الإقليم وكثافة الضباب والتساقط.
- **شارة «هالة التميمة» الحية على شريط الرهبة (`src/components/GameHud.tsx`):**
  - عرض شارة ذهبية واضحة «هالة التميمة» بجوار عدّاد «التوتّر والرهبة» عند ارتداء تميمة أمانار أثناء ارتفاع الرهبة (`dread > 0.25`) لتوضيح أثر الحماية للاعب فورياً.
- **تلميحات الألغاز العربية الموحّدة (`src/game/puzzleLogic.ts` + `src/components/Overlays.tsx`):**
  - تصدير دالة `getPuzzleClueHint(puzzleId)` التي تقدّم تلميحاً عربياً دقيقاً ومتوافقاً مع القصة لكل لغز من الألغاز السبعة، وربطها ببطاقات «تقدّم ألغاز الأطلس» داخل `JournalModal`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **87/87 اختباراً ناجحاً**) تغطي تعافي `stepWeatherState` من `NaN`، و`computeWeatherVisibilityFactor`، وتلميحات `getPuzzleClueHint`، وتحصين `computeAyyurAnimationWeights` و`CinematicDirector.step`.

### أولويات الدورة 19 (الساعة القادمة)
- [ ] ربط `computeWeatherVisibilityFactor` بمدى رؤية المخلوقات في `creatureAI.ts` و`engine.ts` بحيث تُقلّص العواصف الثلجية والضباب الكثيف مدى الرصد البصري للمخلوقات العادية وتعمّق التسلّل الجوي.
- [ ] عرض حالة الطقس ونسبة الرؤية الجوية باختصار في بطاقة الإقليم أعلى اليمين داخل `GameHud.tsx`.
- [ ] إضافة اختبارات وحدة جديدة تغطي تأثير الطقس والرؤية على مدى رصد المخلوقات في `src/game/logic.test.ts`.

---

## الدورة 19 — 2026-12-31 (08:45 UTC)

### القفزة التطويرية الطموحة المُنفّذة (6 ملفات كود واختبارات + سجل التطوير)
- **التسلّل الجوي وتكيّف المخلوقات مع الطقس والرياح (`src/game/creatureAI.ts` + `src/game/engine.ts`):**
  - إضافة وتصدير دالتي `computeCreatureWeatherSightScale(archetype, weatherVisibility)` و`computeWindHearingScale(windStrength)` مع تحصين كامل ضد قيم `NaN`/`Infinity`.
  - ربط معامل الرؤية الجوية وقوة الرياح داخل `stepCreatures` وتمريرهما من حلقة المحرك في `engine.ts`: تنخفض الرؤية البصرية للمخلوقات العادية (`forest_guardian` و`cave_dweller`) في الضباب والعواصف الثلجية، بينما يحتفظ `fog_shadow` بقدرة عالية على اختراق الضباب ويبدي `snow_stalker` و`ancient_mutant` مقاومة جزئية، كما تحجب الرياح العاتية صوت خطوات أيور حتى `0.68x`.
- **مؤشر الطقس والرؤية الجوية وشارة «ستار جوي» (`src/game/types.ts` + `src/App.tsx` + `src/components/GameHud.tsx`):**
  - إضافة حقل `weatherVisibility` إلى `HudSnapshot` وتغذيته حياً من `computeWeatherVisibilityFactor` في `engine.ts`.
  - عرض سطر حالة الطقس ونسبة الرؤية (`الرؤية XX%`) في بطاقة الإقليم أعلى اليمين داخل `GameHud.tsx`، مع شارة **«ستار جوي»** عند هبوط الرؤية إلى `<= 65%` لتنبيه اللاعب فورياً إلى ميزة التسلّل الجوي.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **92/92 اختباراً ناجحاً**) تغطي تباين رؤية المخلوقات في العواصف، وحجب السمع بالرياح العاتية، واختراق `fog_shadow` للضباب الكثيف، والتعافي الآمن من قيم `NaN`.

### أولويات الدورة 20 (الساعة القادمة)
- [ ] ربط `windStrength` وكثافة التساقط بتعديل صوت خطوات أيور وهسيس الرياح في `soundEngine.ts` لتطابق التغطية الصوتية الفعلية أثناء التسلّل في العواصف.
- [ ] إضافة تأثير وهج الفانوس المتفاعل مع الضباب والرطوبة في `dynamicLighting.ts` و`engine.ts` لزيادة عمق الإضاءة الحجمية ليلاً وفي إقليم الضباب.
- [ ] إضافة اختبارات وحدة جديدة في `src/game/logic.test.ts` تغطي تعديل الإضاءة/الصوتيات بالطقس والتوافق التام مع TypeScript.

---

## الدورة 20 — 2026-12-31 (09:48 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **التغطية الصوتية للطقس والرياح في الخطوات والبيئة (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - إضافة وتصدير الدالة الحتمية المحصّنة ضد `NaN`: `computeFootstepWeatherModulation(windStrength, wetness, snowIntensity)` لحساب تخميد وضوح الخطوات أثناء الرياح العاتية (`gainScale` حتى `0.65x` بما يطابق التغطية السمعية للمخلوقات في الدورة 19)، وتحديد قرمشة الثلج والرذاذ (`freqScale`)، ورفع كثافة وحدّة هسيس الرياح المحيطية (`windAmbienceGainMult` و`windAmbienceFreqMult`).
  - ربط التعديل الصوتي الجوي بكل من `playFootstep` و`updateAmbience` في `soundEngine.ts` وتمرير حالة الطقس الحية من `engine.ts`.
- **تشتّت وهج الفانوس الحجمي في الضباب والمطر (`src/game/dynamicLighting.ts` + `src/game/engine.ts`):**
  - إضافة وتصدير `evaluateLanternFogHalo(weatherVisibility, fogMultiplier, wetness, dread)` لحساب توسّع هالة الفانوس (`haloScaleMult`) وشفافية التشتّت (`haloOpacity`) ودفء التوهّج (`scatterWarmth`) ديناميكياً مع الضباب الكثيف والرطوبة وارتفاع الرهبة.
  - ربط `evaluateLanternFogHalo` مباشرةً بمقياس وشفافية `playerRig.lanternHalo` في `engine.ts` لإبراز عمق الإضاءة الحجمية ليلاً وفي إقليم الضباب.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **97/97 اختباراً ناجحاً**) تغطي التعديل الصوتي للخطوات والرياح، وهالة الفانوس في الضباب والرهبة، وسلامة تشغيل `AmanarSoundEngine` بدون سياق صوتي.

### أولويات الدورة 21 (الساعة القادمة)
- [ ] ربط تكيّف آثار الأقدام البصرية (`footstepVfx.ts`) مع الرطوبة والتساقط (`wetness` و`snowIntensity`) لتعزيز تطاير الرذاذ والثلج عند الجري والهبوط وتحصينها ضد `NaN`.
- [ ] إضافة مؤشر بصري خفيف للرياح العاتية/العاصفة على بوصلة الأطلس في `GameHud.tsx` لربط اتجاه العاصفة بالتسلّل الجوي.
- [ ] إضافة اختبارات وحدة جديدة في `src/game/logic.test.ts` تغطي ترقيات المؤثرات البصرية والطقس (هدف **100+ اختبار وحدة ناجح**).

---

## الدورة 21 — 2026-12-31 (10:45 UTC) — عتبة 100+ اختبار وحدة!

### القفزة التطويرية الطموحة المُنفّذة (6 ملفات كود واختبارات + سجل التطوير)
- **آثار أقدام بصرية متفاعلة مع الرطوبة والثلج والرياح (`src/game/footstepVfx.ts` + `src/game/engine.ts`):**
  - إضافة وتصدير دالة `computeFootstepVfxWeatherProfile(surface, wetness, snowIntensity, windStrength)` لحساب تكثيف رذاذ المطر وغبار الثلج (`extraPuffs` و`scaleMult` و`opacityMult`)، وانجراف الجسيمات مع الرياح (`windDriftX` و`windDriftZ`)، وتأثير الطقس على بقاء آثار الأحذية (`printDurationMult`: طمس أسرع تحت الثلج الكثيف وبقاء أطول في الطين الرطب).
  - تحصين `FootstepVfxSystem` ضد `dt` غير المنتهي أو السالب وضد إحداثيات ومتجهات `NaN`، مع دعم تهيئة آمنة في بيئة الاختبارات بدون DOM، وربط بيانات الطقس الحية بكل من `emitStep` و`emitLanding` في `engine.ts`.
- **مؤشر «رياح عاتية» على بوصلة الأطلس (`src/game/types.ts` + `src/App.tsx` + `src/components/GameHud.tsx`):**
  - تمرير `windStrength` في `HudSnapshot` وإبراز حلقة متقطّعة فيروزية مع شارة **«رياح عاتية»** على بوصلة جبال الأطلس عند اشتداد الرياح (`>= 1.0`) لربط الطقس العاصف بصرياً بميزة التسلّل الصوتي.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة لتجاوز عتبة المئة اختبار (إجمالي **102/102 اختباراً ناجحاً**) تغطي `computeFootstepVfxWeatherProfile` و`FootstepVfxSystem` وحالات `NaN`.

### أولويات الدورة 22 (الساعة القادمة)
- [ ] ربط انزلاق أيور الخفيف واحتكاك الحركة على المنحدرات الثلجية والمبتلّة في `terrainMath.ts` و`engine.ts` مع تحصين كامل ضد `NaN`.
- [ ] تحسين شاشة الإيقاف المؤقت / ملخص البقاء في `Overlays.tsx` بعرض حالة الطقس والرؤية والتميمة والأختام المنجزة بوضوح.
- [ ] إضافة اختبارات وحدة جديدة في `src/game/logic.test.ts` لتغطية فيزياء احتكاك المنحدرات الرطبة والثلجية.

---

## الدورة 22 — 2026-12-31 (12:00 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **فيزياء احتكاك المنحدرات الثلجية والمبتلّة (`src/game/terrainMath.ts` + `src/game/engine.ts`):**
  - إضافة وتصدير دالة `computeSurfaceTraction(wetness, snowIntensity, slopeAngleDeg)` المحصّنة ضد `NaN`/`Infinity` لحساب التماسك (`traction` حتى `0.62`)، وتخميد التسارع الأرضي (`accelScale` حتى `0.58`)، وخفض عتبة الانزلاق على الصخور المنحدرة (`slideThresholdDeg` من `44°` حتى `37°`)، وزيادة جهد الصعود (`uphillPenaltyMult` حتى `1.18x`).
  - ربط `computeSurfaceTraction` داخل `computeSlopeMovement` وداخل حلقة حركة أيور في `engine.ts` مع الحفاظ على ثبات الأسطح المشيّدة (`onManmadeDeck`).
- **ملخّص الرحلة والطقس في قائمة الإيقاف المؤقت (`src/components/Overlays.tsx` + `src/App.tsx`):**
  - تمرير لقطة `hud` إلى `PauseSettingsModal` عند الإيقاف المؤقت وعرض بطاقة **ملخّص الرحلة والطقس** أعلى الإعدادات تتضمن الإقليم الحالي، والأختام المنجزة، وحالة الطقس ونسبة الرؤية، ودرجة الحرارة، وشارة **«هالة التميمة»** عند تفعيلها.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **107/107 اختباراً ناجحاً**) تغطي `computeSurfaceTraction`، وتأثير الثلج والرطوبة على الصعود في `computeSlopeMovement`، وثبات الأسطح المشيّدة، والتعافي من `NaN`.

### أولويات الدورة 23 (الساعة القادمة)
- [ ] إضافة نظام تعديل استهلاك طاقة المصباح والكاشف مع البرد القارس (`temperature < 32°C`) في `survivalLogic.ts` وتنبيه اللاعب بسلاسة دون إجحاف.
- [ ] تحصين `postProcessing.ts` ضد قيم `NaN` في `exposure` و`bloomStrength` وإضافة اختبارات وحدة لتكوين ما بعد المعالجة.
- [ ] إضافة اختبارات وحدة جديدة في `src/game/logic.test.ts` (هدف **112/112 اختبار وحدة ناجح**).

---

## الدورة 23 — 2026-12-31 (12:55 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **تأثير البرد القارس على بطارية المصباح والكاشف (`src/game/survivalLogic.ts` + `src/components/GameHud.tsx`):**
  - إضافة وتصدير الدالة الحتمية المحصّنة ضد `NaN`: `computeColdBatteryDrainScale(temperature)` التي ترفع استهلاك البطارية تدريجياً عند انخفاض الحرارة دون `33°م` حتى `1.42x` عند `<= 29°م`، وربطها داخل `stepBattery` و`stepSurvival` خارج المواقد الآمنة.
  - إضافة تنبيه بصري جليدي خفيف (`برد`) مع تلميح عربي واضح على عدّاد البطارية في `GameHud.tsx` أثناء تشغيل المصباح أو الكاشف في البرد القارس.
- **تحصين خط ما بعد المعالجة البصرية ضد `NaN` (`src/game/postProcessing.ts`):**
  - تصدير دالتي `sanitizePostDynamicParams` و`sanitizeBloomStrength` وربطهما داخل `createPostProcessingPipeline` (`bloomPass.strength`، `applyPreset`، `resize`، `updateDynamic`) لمنع تسرب أي قيم غير منتهية إلى مظلّلات بطاقة الرسوميات.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **112/112 اختباراً ناجحاً**) تغطي `computeColdBatteryDrainScale`، وتأثير البرد في `stepBattery` و`stepSurvival`، وتنقية `sanitizePostDynamicParams` و`sanitizeBloomStrength`.

### أولويات الدورة 24 (الساعة القادمة)
- [ ] إضافة نظام تكيّف لمعان/توهّج شواهد الألغاز والمزارات عن بُعد (`worldLandmarks.ts` / `engine.ts`) مع تحصين حسابات المسافة والارتفاع.
- [ ] تحسين شاشة النهاية (`GameOverModal` في `Overlays.tsx`) بعرض إحصائيات تفصيلية للرحلة (الأختام، المزارات، المواقد، الأقاليم المكتشفة، والرتبة).
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **117/117 اختبار ناجح**).

---

## الدورة 24 — 2026-12-31 (13:52 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **توهّج استدلالي تفاعلي للمزارات الأمازيغية عن بُعد (`src/game/worldLandmarks.ts` + `src/game/engine.ts`):**
  - إضافة إحداثيات `x` و`z` إلى `ShrineVisual` وتصدير الدالة الحتمية المحصّنة ضد `NaN`: `computeLandmarkBeaconGlow(distance, weatherVisibility, nightFactor, activated)` التي ترفع شدّة التوهّج (`emissiveIntensity`) وحجم وشفافية الهالة (`haloScale` و`haloOpacity`) وسرعة النبض (`pulseSpeed`) تلقائياً مع بُعد المسافة وكثافة الضباب وظلمة الليل لتوجيه اللاعب طبيعياً نحو المزارات المخفية، مع تمييز بصري واضح بين المزار الخامل والموقَظ.
- **رفرفة أعلام الأطلس الأمازيغية المتفاعلة مع العواصف (`src/game/worldLandmarks.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeWindBannerFlutter(windStrength, elapsed, phase)` المحصّنة ضد `NaN` لحساب تموّج الأعلام المنسوجة بتردّد وسعة وتمدّد هبّات رياح (`gustScale`) تتصاعد عضوياً عند اشتداد الرياح الجبلية، وربطها مباشرةً بحلقة تحريك المعالم في `engine.ts`.
- **تدقيق شاشة النهاية (`src/components/Overlays.tsx`):**
  - التحقّق من اكتمال بطاقة إحصائيات الرحلة والرتبة (`computeExpeditionCompletion` والشبكة الثلاثية للوقت والأختام والمزارات والمواقد والأقاليم والصناديق) في `GameOverModal` دون الحاجة لتكرار غير مبرّر.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **117/117 اختباراً ناجحاً**) تغطي `computeLandmarkBeaconGlow` (المسافة والضباب والليل وحالة التفعيل وتنقية `NaN`) و`computeWindBannerFlutter` (العواصف مقابل السكون وتنقية `NaN`).

### أولويات الدورة 25 (الساعة القادمة)
- [ ] ربط انخفاض الرؤية والطقس العاصف بتوهّج وتردّد نبض كاشف الشذوذ (`computeDetectorReading` في `questSystem.ts` / `engine.ts`) مع تحصين ضد `NaN`.
- [ ] إضافة مؤثّر بصري ديناميكي لاحتراق مواقد المسار (`braziers` في `worldLandmarks.ts` / `engine.ts`) يتأثر بشدّة الرياح والمطر دون انطفاء المواقد المشتعلة.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **122/122 اختبار ناجح**).

---

## الدورة 25 — 2026-12-31 (14:32 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **تكيّف كاشف الشذوذ الأمازيغي مع الضباب والعواصف (`src/game/questSystem.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeDetectorWeatherModulation(weatherVisibility, stormIntensity)` المحصّنة ضد `NaN` التي توسّع مدى الرنين حتى `1.18x` وسط الضباب الكثيف ليصبح الكاشف شريان استكشاف حقيقياً عند انعدام الرؤية، وتُسرّع وتيرة النبض الصوتي (`pingIntervalScale` حتى `0.76x`) مع تشويش جوي طفيف (`signalJitter`) أثناء العواصف.
  - إضافة معامل اختياري `weatherMod` إلى `computeDetectorReading` مع الحفاظ على التوافق الكامل للخلف، وربط بيانات الرؤية والعاصفة الحية بكلٍّ من قراءة الكاشف ومؤقّت النبضات في `engine.ts`.
- **ديناميكيات لهب مواقد المسار تحت الرياح والمطر (`src/game/worldLandmarks.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeBrazierFlameDynamics(windStrength, rainIntensity, elapsed, phase)` المحصّنة ضد `NaN` لحساب ميلان اللهب بفعل الرياح (`leanX` و`leanZ`) وتسارع ارتعاشه وتقلّصه الطفيف تحت المطر مع ضمان بقاء المواقد المشتعلة دافئة وآمنة (`scaleY >= 0.68` و`emberIntensity >= 0.72`)، وربطها بحلقة `braziers` في `engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **122/122 اختباراً ناجحاً**) تغطي `computeDetectorWeatherModulation`، وتوسيع مدى `computeDetectorReading` في الضباب، و`computeBrazierFlameDynamics` وحالات `NaN`.

### أولويات الدورة 26 (الساعة القادمة)
- [ ] ربط مستوى الرعب (`dread`) والبرد القارس (`temperature`) بتواتر اهتزاز اليد/التصويب وإضاءة المصباح المتقطعة في `dynamicLighting.ts` و`engine.ts`.
- [ ] تحسين نظام تقييم الإكمال والرتب في `questSystem.ts` بإضافة شارات إنجاز استكشافية عربية (مثل «حارس المواقد» و«كاشف المزارات») وعرضها في `Overlays.tsx`.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **127/127 اختبار ناجح**).

---

## الدورة 26 — 2026-12-31 (15:56 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **ارتجاف وتقطّع المصباح اليدوي تحت الرعب والبرد وانخفاض البطارية (`src/game/dynamicLighting.ts` + `src/game/engine.ts`):**
  - تصدير دالة `evaluateFlashlightStress(elapsed, dread, temperature, battery)` المحصّنة ضد `NaN` لحساب ارتجاف يد أيور (`tremorYaw` و`tremorPitch`) عند ارتفاع الرعب أو انخفاض الحرارة دون `32.5°م`، مع هبوط عضوي متقطّع في شدّة الضوء وشفافية الحزمة الحجمية (`intensityMult` و`beamOpacityMult`) عند انخفاض البطارية دون `20%` أو بلوغ الرعب ذروته.
  - ربط `evaluateFlashlightStress` مباشرةً بتوجيه المصباح وشدّة `flashlightLight` وحزمة `flashlightBeam` في `engine.ts`.
- **شارات الإنجاز الاستكشافية العربية في شاشة النهاية (`src/game/questSystem.ts` + `src/components/Overlays.tsx`):**
  - توسيع `ExpeditionCompletionSummary` بحقل `badges: string[]` يمنح حتى 5 شارات استكشافية عربية عند استكمال المعالم (`فاتح الأختام`، `كاشف المزارات`، `حارس المواقد`، `حافظ الحكايا`، `رحّالة الأطلس`)، وعرضها بوضوح في `GameOverModal` أسفل بطاقة الرتبة.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **127/127 اختباراً ناجحاً**) تغطي `evaluateFlashlightStress` (السكون، الرعب والبرد وانخفاض البطارية، وتنقية `NaN`) وشارات `computeExpeditionCompletion`.

### أولويات الدورة 27 (الساعة القادمة)
- [ ] ربط انخفاض الصحة الحرج (`health < 30`) وإرهاق التحمّل (`stamina < 15`) بتنفّس أيور الثقيل وتعتيم حواف الرؤية في `survivalLogic.ts` و`postProcessing.ts` و`engine.ts`.
- [ ] تحسين عرض شارات الإنجاز المكتسبة أو الجارية داخل سجل المهام (`JournalModal` في `Overlays.tsx`) لتتبّع التقدّم أثناء الرحلة.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **132/132 اختبار ناجح**).

---

## الدورة 27 — 2026-12-31 (16:06 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **إجهاد الصحة الحرجة وإرهاق التحمّل في ما بعد المعالجة (`src/game/survivalLogic.ts` + `src/game/engine.ts`):**
  - تصدير الدالة المحصّنة ضد `NaN`: `computePhysicalExhaustionState(health, stamina, inSafeZone)` التي تحسب شدّة حرج الصحة (`health < 30`) وإرهاق التحمّل (`stamina < 15`) وزيادة تعتيم الحواف (`vignetteBoost` حتى `0.65`) وإيقاع التنفّس الثقيل (`breathIntervalSec` من `1.65ث` حتى `0.75ث`)، مع تخفيف فوري وإيقاف اللهث داخل المواقد الآمنة.
  - دمج `vignetteBoost` مع `threatLevel` في `postProcessing.updateDynamic` داخل `engine.ts` لإظهار ضغط الإرهاق والجروح الحرجة بصرياً على حواف الشاشة بسلاسة.
- **تتبّع حيّ لرتبة الاستكشاف والشارات داخل دفتر أيور (`src/components/Overlays.tsx`):**
  - إضافة بطاقة **رتبة الاستكشاف والشارات** داخل تبويب المهام في `JournalModal` تعرض الرتبة الحالية ونسبة الإكمال وجميع الشارات العربية الخمس (`فاتح الأختام`، `كاشف المزارات`، `حارس المواقد`، `حافظ الحكايا`، `رحّالة الأطلس`) بتمييز واضح بين المكتسب (`✦`) وقيد التقدّم (`○`).
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **132/132 اختباراً ناجحاً**) تغطي `computePhysicalExhaustionState` عبر حالات السكون، حرج الصحة، إرهاق التحمّل، المواقد الآمنة، وتنقية `NaN`/القيم السالبة.

### أولويات الدورة 28 (الساعة القادمة)
- [ ] ربط `breathIntervalSec` من `computePhysicalExhaustionState` بمؤثّر صوتي هادئ للتنفّس/اللهاث في `soundEngine.ts` و`engine.ts` عند الإجهاد أو الجروح الحرجة.
- [ ] تحسين `streamingLod.ts` بتصدير وتطبيق دالة تكيّف مسافة التفاصيل مع الرؤية الجوية (`weatherVisibility`) لتقليل حمل الرسم تلقائياً وسط الضباب الكثيف دون أي أثر بصري سلبي.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **137/137 اختبار ناجح**).

---

## الدورة 28 — 2026-12-31 (17:25 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **تكيّف مسافات التفاصيل (LOD) مع الضباب الكثيف (`src/game/streamingLod.ts` + `src/game/engine.ts`):**
  - تصدير الدالة المحصّنة ضد `NaN`: `computeWeatherLodScale(weatherVisibility)` التي تقلّص مسافات التفاصيل تلقائياً حتى `0.68x` وسط الضباب الكثيف والعواصف الثلجية لتخفيف حمل بطاقة الرسوميات دون أي تقطّع بصري، مع الحفاظ على `LOD0` الكامل داخل المباني التي يوجد فيها أيور.
  - إضافة معامل اختياري `weatherVisibility = 1.0` إلى `StreamingLodController.update` وربطه بقيمة الرؤية الحية في `engine.ts`.
- **توحيد صوت التنفّس الثقيل مع الجروح الحرجة وإرهاق التحمّل (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - ربط `breathTimer` في `engine.ts` مباشرةً بنتائج `computePhysicalExhaustionState` (`breathIntervalSec`، `healthCritical`، `staminaExhaustion`) بحيث يلهث أيور بوتيرة متسارعة سواء عند استنزاف التحمّل أو عند انخفاض الصحة الحرج دون `30`، مع تحصين `playExhaustedBreath` في `soundEngine.ts` ضد الإيقاف المؤقت (`paused`) وقيم `NaN`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **137/137 اختباراً ناجحاً**) تغطي `computeWeatherLodScale` وسلوك `StreamingLodController.update` تحت الضباب الكثيف، وثبات الدواخل المأهولة، والتعافي من `NaN`.

### أولويات الدورة 29 (الساعة القادمة)
- [ ] تطوير استجابة سرعة حركة المخلوقات وتشتّتها عند التعرّض لضوء المصباح اليدوي المباشر (`isFlashlightAimedAtCreature` في `creatureAI.ts` و`engine.ts`) لرفع عمق المواجهة التكتيكية.
- [ ] إضافة مؤشّر بصري لطيف لحالة «إجهاد/جروح حرجة» في شريط الصحة والتحمّل بـ `GameHud.tsx` يتكامل مع وتيرة التنفّس وتعتيم الحواف.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **142/142 اختبار ناجح**).

---

## الدورة 29 — 2026-12-31 (18:37 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **إبهار وإبطاء المخلوقات التكتيكي بالمصباح اليدوي (`src/game/creatureAI.ts`):**
  - تصدير دالة `computeFlashlightDazzleFactor(archetype, flashlightHit, distance)` المحصّنة ضد `NaN` والتي تبطئ سرعة المخلوقات وتُضعف وتيرة هجومها عند توجيه شعاع كشّاف الإشارة مباشرةً نحوها من مسافة قريبة (تأثير قوي على `fog_shadow` و`cave_dweller` حتى `0.52x–0.58x`، ومتوسّط على مطاردي الغابة والثلوج، ومقاومة عالية للمتحوّل العتيق)، مع تحصين `isFlashlightAimedAtCreature` ضد `NaN`/`Infinity` وربط التأثير مباشرةً بحالة المطاردة في `stepCreatures`.
- **شارات الحالة الحرجة على شريطي الصحة والتحمّل (`src/components/GameHud.tsx`):**
  - ربط `computePhysicalExhaustionState` بشريطَي الصحة والتحمّل لعرض شارة نابضة **«جروح حرجة»** عند انخفاض الصحة دون `30` وشارة **«إرهاق»** عند هبوط التحمّل دون `15` خارج المواقد الآمنة، بتناسق كامل مع صوت اللهاث وتعتيم حواف الرؤية.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **142/142 اختباراً ناجحاً**) تغطي `computeFlashlightDazzleFactor`، وتباطؤ `cave_dweller` فعلياً داخل `stepCreatures` تحت شعاع المصباح، وتحصين `isFlashlightAimedAtCreature` ضد `NaN`.

### أولويات الدورة 30 (الساعة القادمة)
- [ ] إضافة نظام تكيّف صوت الخطوات والمحيط في الكهوف والمدينة الجوفية (صدى جوفي ديناميكي `caveEcho` في `soundEngine.ts` و`engine.ts`).
- [ ] إضافة ملخّص تكتيكي لعدد المخلوقات المشتّتة/المُبعدة وحالة الرؤية الجوية في شاشة الإيقاف المؤقت أو دفتر أيور، مع تحسينات استقرار شاملة لمعلم الدورة الثلاثين.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **147/147 اختبار ناجح**).

---

## الدورة 30 (معلم التطوير الثلاثين) — 2026-12-31 (19:23 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **نظام الصدى الجوفي وانعكاس الجدران الديناميكي (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeSubterraneanAcousticProfile(biome, indoorBlend)` المحصّنة ضد `NaN` لتوليد صدى حجري متعدّد النبضات (`3` نبضات بعمق وتأخير أوسع في `ancient_city` مقارنةً بتجاويف `underground_caves`، وانعكاس غرفي دافئ من نبضة واحدة داخل منازل القصبة عند `indoorBlend > 0.4`، وصفر صدى في العراء).
  - ربط ملف الصدى الديناميكي بكلٍّ من هبوط القفز وخطوات المشي/الركض في `engine.ts` عبر معامل اختياري في `playFootstep`.
- **سطر الحالة التكتيكية والتمويه الجوي في قائمة الإيقاف المؤقت (`src/components/Overlays.tsx`):**
  - توسيع بطاقة ملخّص الرحلة في `PauseSettingsModal` بعرض حالة المحيط الحية (`موقد آمن` / `تهديد نشط` مع اسم المخلوق / `هادئ`) وشارات التمويه الجوي الفعّالة (`ستار ضبابي` و`تمويه الرياح`).
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **147/147 اختباراً ناجحاً**) تغطي `computeSubterraneanAcousticProfile` في المدينة الجوفية، والكهوف، والدواخل الحجرية، والعراء، وتنقية `NaN`.

### أولويات الدورة 31 (الساعة القادمة)
- [ ] تطوير تفاعل `cinematicDirector.ts` مع الطقس وحالة التهديد لضبط نعومة زوايا الكاميرا السينمائية وتأمينها ضد `NaN` عند الانتقال المفاجئ.
- [ ] إضافة نظام تكيّف لمعان شواهد القصة (`clueMeshes` في `engine.ts` / `puzzleLogic.ts`) مع البُعد وكثافة الضباب لتسهيل العثور عليها دون كسر أجواء الاستكشاف.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **152/152 اختبار ناجح — تخطّي حاجز 150 اختباراً!**).

---

## الدورة 31 (تخطّي حاجز 150 اختبار وحدة) — 2026-12-31 (20:06 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **انزياح الكاميرا السينمائية المتكيّف مع الرياح والتهديد (`src/game/cinematicDirector.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeCinematicCameraDrift(elapsed, windStrength, threatLevel)` المحصّنة ضد `NaN` لتوليد حركة كاميرا يدوية طبيعية ومحدودة (`<= 0.18م`) تتأثر بقوة الرياح ومستوى التهديد المحيط خلال المشاهد السينمائية، وربطها مباشرةً بدالة `CinematicDirector.step(dt, env)` مع تحصين `curr.duration` ضد القيم الصفرية أو غير المحدودة.
- **وميض شواهد القصة المتكيّف مع الضباب والقرب (`src/game/puzzleLogic.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeClueBeaconShimmer(distance, weatherVisibility, elapsed)` المحصّنة ضد `NaN` لتعزيز نبض وتوهّج الشواهد والرسائل غير المكتشفة تدريجياً عند الاقتراب (`< 22م`) أو وسط الضباب الكثيف، وربطها في `updateAmbientWorld` داخل `engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة لتخطّي حاجز 150 اختباراً بإجمالي **152/152 اختباراً ناجحاً** (`0` فشل)، تغطي `computeCinematicCameraDrift`، و`CinematicDirector.step` مع `NaN`، و`computeClueBeaconShimmer`.

### أولويات الدورة 32 (الساعة القادمة)
- [ ] تحسين `ayyurCharacter.ts` بدالة محصّنة لتكيّف سرعة حركة التنفّس وارتجاف الكتفين عند الإرهاق أو البرد القارس وربطها بحلقة تحريك أيور في `engine.ts`.
- [ ] تحسين `graphicsConfig.ts` بدالة تقييم جودة تلقائية (`recommendGraphicsQuality`) استناداً إلى متوسط زمن الإطار (`avgFrameMs`) لعرض اقتراح ذكي في قائمة الإعدادات عند انخفاض الأداء.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **157/157 اختبار ناجح**).

---

## الدورة 32 — 2026-12-31 (21:41 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **وضعية الجسد الحيوية والتنفّس وارتجاف البرد لشخصية أيور (`src/game/ayyurCharacter.ts` + `src/game/entities3d.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeAyyurVitalPosture(stamina, temperature, health, elapsed)` المحصّنة ضد `NaN` لحساب تسارع التنفّس (`breathRateHz` من `0.32Hz` حتى `0.95Hz`)، وارتفاع الصدر الدقيق (`breathHeaveY`)، وانحناء الإرهاق/الجروح (`fatigueHunchX`)، وارتجاف الكتفين عند انخفاض الحرارة دون `32.5°م` (`shoulderShiverZ`).
  - ربط الوضعية الحيوية مباشرةً بدالة `animatePlayerRig` في `entities3d.ts` وتمرير `stamina` و`temperature` و`health` الحية من `engine.ts`.
- **توصية جودة الرسوميات التلقائية (`src/game/graphicsConfig.ts`):**
  - تصدير دالة `recommendGraphicsQuality(avgFrameMs, currentQuality)` المحصّنة ضد `NaN` لاقتراح خفض الجودة تلقائياً عند تجاوز زمن الإطار `28ms` (`< 35 FPS`) أو رفعها عند السلاسة العالية (`< 14.5ms` / `> 69 FPS`) مع احترام حدود `low` و`ultra`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **157/157 اختباراً ناجحاً**) تغطي `computeAyyurVitalPosture` و`recommendGraphicsQuality` وحالات `NaN`.

### أولويات الدورة 33 (الساعة القادمة)
- [ ] ربط `recommendGraphicsQuality` بقائمة الإعدادات (`PauseSettingsModal` في `Overlays.tsx`) لعرض اقتراح جودة تلقائي قابل للتطبيق بنقرة واحدة مع عرض معدل الإطارات التقريبي.
- [ ] تطوير `footstepVfx.ts` بإضافة دالة محصّنة لتكيّف كثافة وشفافية غبار/رذاذ الخطوات حسب التضاريس وسرعة الجري وحالة البلل، وتغطيتها باختبارات وحدة.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **162/162 اختبار ناجح**).

---

## الدورة 33 — 2026-12-31 (22:11 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **توصية جودة الرسوميات التلقائية بنقرة واحدة في قائمة الإعدادات (`src/game/types.ts` + `src/game/engine.ts` + `src/components/Overlays.tsx`):**
  - تمرير `avgFrameMs` الحي ضمن `HudSnapshot` من `engine.ts` إلى `PauseSettingsModal` في `Overlays.tsx`.
  - عرض شريط أداء عربي مباشر داخل نافذة الإعدادات يُظهر معدّل الإطارات التقريبي (`~FPS`) وحالة التوازن أو زر «تطبيق التوصية» لتبديل الجودة فوراً عبر `recommendGraphicsQuality`.
- **ملف المؤثرات الحركية لخطوات القدم (`src/game/footstepVfx.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeFootstepKineticProfile(surface, rawIntensity, wetness, isSprinting)` المحصّنة ضد `NaN` لتكييف كثافة جزيئات الغبار/الثلج/الرذاذ (`densityCount`) وشفافيتها (`opacity`) ومدى انتشارها (`spreadRadius`) وارتفاعها (`loftBoost`) وفق نوع السطح وسرعة الركض ودرجة البلل، وربطها مباشرةً بـ `emitStep` و`emitLanding` في `engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **162/162 اختباراً ناجحاً**) تغطي `computeFootstepKineticProfile`، و`FootstepVfxSystem.emitStep` مع حالة الركض و`NaN`، وسلسلة التوصية التلقائية لجودة الرسوميات.

### أولويات الدورة 34 (الساعة القادمة)
- [ ] تطوير نظام استعادة القدرة وتبديد الذعر قرب المواقد المشتعلة (`survivalLogic.ts` + `worldLandmarks.ts`) بدالة محصّنة تحسب نصف قطر الدفء الإضافي وشدّة التهدئة النفسية حسب عدد المواقد المشتعلة وقرب اللاعب.
- [ ] إضافة مؤشر بصري عربي مدمج في `GameHud.tsx` يُبرز حالة «ملاذ دافئ» أو «قشعريرة البرد» بجانب درجة الحرارة لوضوح فوري أثناء الاستكشاف.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **167/167 اختبار ناجح**).

---

## الدورة 34 — 2026-12-31 (23:04 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **نظام استعادة الملاذ الدافئ وتوسّع شبكة المواقد (`src/game/survivalLogic.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeSanctuaryRecoveryBonus(inSafeZone, litBrazierCount, distanceToFire)` المحصّنة ضد `NaN` لتوسيع نصف قطر الدفء للمواقد المشتعلة تدريجياً (`5.8م` حتى `7.9م`) مع إشعال مواقد الدرب، وتعزيز استعادة التحمّل والصحة وتبديد الذعر عند الاقتراب من النار.
  - ربط نصف القطر المتوسّع ومسافة أقرب موقد مشتعل مباشرةً بحلقة البقاء `stepSurvival` في `engine.ts`.
- **شارات الحالة الحرارية العربية في الواجهة (`src/components/GameHud.tsx`):**
  - إضافة شارة «ملاذ دافئ» بجانب مؤشر الحرارة داخل المناطق الآمنة الدافئة، وشارة «قشعريرة البرد» عند هبوط حرارة الجسم دون `34°م` في العراء.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **167/167 اختباراً ناجحاً**) تغطي `computeSanctuaryRecoveryBonus`، وتوسّع نصف القطر، وحالات `NaN`، والتكامل مع `stepSurvival` والتوافق العكسي.

### أولويات الدورة 35 (الساعة القادمة)
- [ ] تطوير `dynamicLighting.ts` بدالة محصّنة (`computeHearthWarmthGlow`) تعزّز دفء الضوء المحيطي وهالة النار الدافئة عند دخول ملاذ الموقد المشتعل، وربطها بحلقة الإضاءة في `engine.ts`.
- [ ] تحسين `creatureAI.ts` بدالة محصّنة (`computeSanctuaryRepelFactor`) تُبطئ تقدّم المخلوقات وتُضعف رصدها قرب المواقد المشتعلة لتعزيز الإحساس بالأمان التكتيكي حول النار.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **172/172 اختبار ناجح**).

---

## الدورة 35 — 2027-01-01 (00:22 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **وهج دفء المواقد الديناميكي (`src/game/dynamicLighting.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeHearthWarmthGlow(inSafeZone, distanceToFire, warmthRadius, elapsed)` المحصّنة ضد `NaN` لحساب دفء الإضاءة المحيطية وهالة الجمر النابضة (`emberPulse` ضمن `0.92–1.08`) وتعزيز إضاءة الفانوس الدافئة عند الاحتماء قرب الموقد أو مواقد الدرب المشتعلة، وربطها بحلقة الإضاءة في `engine.ts`.
- **ردع المخلوقات حول هالة النار (`src/game/creatureAI.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeSanctuaryRepelFactor(distanceToFire, warmthRadius, archetype)` المحصّنة ضد `NaN` لتقليص مدى رصد المخلوقات وتبطيء تقدّمها في المحيط الخارجي للمواقد المشتعلة (`2.1x` من نصف قطر الدفء)، مع نفور أشدّ لدى `fog_shadow` و`snow_stalker` مقارنةً بـ `ancient_mutant`، وربطها في `stepCreatures` و`engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **172/172 اختباراً ناجحاً**) تغطي `computeHearthWarmthGlow`، و`computeSanctuaryRepelFactor`، وتنقية `NaN`/`Infinity`، والتكامل مع `stepCreatures`.

### أولويات الدورة 36 (الساعة القادمة)
- [ ] تطوير `postProcessing.ts` بدالة محصّنة (`computeThermalVignetteTint`) تمزج هالة دافئة ناعمة عند دخول ملاذ الموقد مقابل زرقة الصقيع في العراء البارد، وربطها في `engine.ts`.
- [ ] إضافة ملخّص شبكة المواقد المشتعلة ونصف قطر الدفء الحالي في `JournalModal` (`src/components/Overlays.tsx`) ليرى اللاعب أثر إشعال مواقد الدرب على أمانه.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **177/177 اختبار ناجح**).

---

## الدورة 36 — 2027-01-01 (01:56 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **تدرّج المعالجة البصرية الحرارية (`src/game/postProcessing.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeThermalVignetteTint(temperature, inSafeZone, lanternOn, hearthWarmthBlend)` المحصّنة ضد `NaN` لمزج وهج دافئ ناعم عند دخول ملاذ الموقد المشتعل مقابل برودة الصقيع عند هبوط حرارة الجسم دون `34°م` في العراء، وربطها مباشرةً بتحديث `postProcessing.updateDynamic` في `engine.ts`.
- **ملخّص شبكة مواقد الدرب في دفتر الاستكشاف (`src/components/Overlays.tsx`):**
  - إضافة سطر مباشر داخل بطاقة رتبة الاستكشاف في `JournalModal` يعرض عدد المواقد المشتعلة، ونصف قطر الملاذ الدافئ النشط بالمتر، ونسبة تسريع استعادة التحمّل عبر `computeSanctuaryRecoveryBonus`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **177/177 اختباراً ناجحاً**) تغطي `computeThermalVignetteTint` في الملاذ الدافئ والصقيع والظلام، وتنقية `NaN`/`Infinity`، والتكامل مع `sanitizePostDynamicParams`.

### أولويات الدورة 37 (الساعة القادمة)
- [ ] تطوير `terrainMath.ts` بدالة محصّنة (`computeSlopeMovementProfile`) تحسب معامل إبطاء الصعود وتسارع الانحدار واستهلاك التحمّل على منحدرات الأطلس الحادة، وربطها بحركة أيّور في `engine.ts`.
- [ ] تطوير `soundEngine.ts` بدالة محصّنة (`computeWindAltitudePitch`) تكيّف نبرة عصف الرياح وكثافتها مع الارتفاع فوق سطح البحر (`altitudeMeters`) في قمم الثلج والوادي.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **182/182 اختبار ناجح**).

---

## الدورة 37 — 2027-01-01 (02:24 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **فيزياء حركة المنحدرات الجبلية (`src/game/terrainMath.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeSlopeMovementProfile(slope, moveDirX, moveDirZ)` المحصّنة ضد `NaN` لحساب إبطاء الصعود التدريجي (`speedMult` حتى `0.72`) وزيادة جهد التحمّل (`staminaCostMult` حتى `1.35`) على منحدرات الأطلس الحادة مقابل زخم انحدار لطيف (`1.08`) عند النزول، وربطها مباشرةً بحركة أيّور في `engine.ts`.
- **تكيّف نبرة الرياح مع الارتفاع الجبلي (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeWindAltitudePitch(altitudeMeters, windStrength, isSubterranean)` المحصّنة ضد `NaN` لرفع حدّة وشدّة عصف الرياح فوق قمم الأطلس العالية (`> 1750م`) وكتمها داخل الكهوف والمدينة الجوفية، وتمرير `getAltitudeMeters(this.playerY)` إلى `sound.updateAmbience` في `engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **182/182 اختباراً ناجحاً**) تغطي `computeSlopeMovementProfile` في الصعود والنزول والسطح المستوي وحالات `NaN`، و`computeWindAltitudePitch` في الوادي والقمم والكهوف.

### أولويات الدورة 38 (الساعة القادمة)
- [ ] ربط معامل جهد الصعود `staminaCostMult` من `computeSlopeMovementProfile` بدالة `stepSurvival` (`survivalLogic.ts` + `engine.ts`) ليعكس استهلاك التحمّل الحقيقي أثناء الركض صعوداً على قمم الأطلس.
- [ ] تطوير `worldLandmarks.ts` بدالة محصّنة (`computeShrineResonancePulse`) لتنسيق توهّج المزارات السرية ونبض هالتها مع قرب أيّور وكاشف الآثار.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **187/187 اختبار ناجح**).

---

## الدورة 38 — 2027-01-01 (03:29 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **استهلاك التحمّل الحقيقي على منحدرات الأطلس (`src/game/survivalLogic.ts` + `src/game/engine.ts`):**
  - تمرير معامل جهد الصعود `slopeStaminaMult` من `computeSlopeMovementProfile` إلى `stepSurvival` مع تحصينه ضد `NaN` (`0.85–1.45`)، بحيث يستهلك الركض صعوداً على قمم الأطلس تحمّلاً أكبر مقابل سلاسة طفيفة عند النزول مع توافق عكسي كامل.
- **نبض رنين المزارات السرية (`src/game/worldLandmarks.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeShrineResonancePulse(distance, discovered, detectorOn, elapsed)` المحصّنة ضد `NaN` لتعزيز توهّج بلورة المزار، واتساع هالته، ومدى ارتفاعه وسرعة دورانه عند اقتراب أيّور أو تفعيل كاشف الآثار (`32م` مقابل `18م`)، وربطها مباشرةً بحلقة تحريك المزارات في `engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **187/187 اختباراً ناجحاً**) تغطي جهد الصعود والنزول في `stepSurvival`، ونبض رنين المزارات السرية مع كاشف الآثار، وتنقية `NaN`/`Infinity`.

### أولويات الدورة 39 (الساعة القادمة)
- [ ] تطوير `questSystem.ts` بدالة محصّنة (`computeNextExpeditionMilestone`) تحدد أقرب هدف استكشافي ملموس (ختم، مزار، موقد درب، أو شاهد) مع مسافة واتجاه بوصلة عربي، وربطها بملخّص المهام في `JournalModal` (`src/components/Overlays.tsx`).
- [ ] تحسين `streamingLod.ts` بدالة محصّنة (`computeSprintLodBias`) تكيّف أولوية بثّ تفاصيل المعالم القريبة عند الركض السريع لتقليل التقطيع أثناء التنقّل بين الأقاليم.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **192/192 اختبار ناجح**).

---

## الدورة 39 — 2027-01-01 (04:05 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **ملاّح أقرب هدف استكشافي (`src/game/questSystem.ts` + `src/components/Overlays.tsx`):**
  - تصدير دالة `computeNextExpeditionMilestone(x, z, story, puzzles)` المحصّنة ضد `NaN` لتحديد أقرب معلم متبقٍ قابل للوصول (لغز وختم، مزار سري، موقد درب، أو شاهد أثري) مع المسافة المقرّبة واتجاه البوصلة العربي، وعرضه في شريط إرشادي حي أعلى تبويب المهام في `JournalModal`.
- **تكيّف بثّ التفاصيل أثناء الركض السريع (`src/game/streamingLod.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeSprintLodBias(speed, isSprinting, avgFrameMs)` المحصّنة ضد `NaN` لرفع مدى تحميل المعالم الأمامية (`حتى 1.12x`) وإطارات التسامح (`5`) أثناء الركض السلس لتقليل الظهور المفاجئ، وخفض المدى (`حتى 0.78x`) وإطارات التسامح (`2–3`) تلقائياً تحت ضغط الإطارات (`> 26ms`) لحماية سلاسة الأداء، وربطها مباشرةً بـ `StreamingLodController.update` في `engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **192/192 اختباراً ناجحاً**) تغطي `computeNextExpeditionMilestone` وحالة الاكتمال الكامل، و`computeSprintLodBias` في الركض السلس وضغط الإطارات وحالات `NaN`/`Infinity`.

### أولويات الدورة 40 (الساعة القادمة)
- [ ] تطوير `soundEngine.ts` بدالة محصّنة (`computeThreatHeartbeatProfile`) لتوليد إيقاع نبض قلب متصاعد ومتناغم مع قرب المخلوقات وتوتر الرعب، وربطها بحلقة الصوتيات الحية في `engine.ts`.
- [ ] إضافة شارة جهد الصعود على المنحدرات (`computeSlopeEffortBadge` أو مؤشّر بصري حي في `GameHud.tsx`) تنبّه اللاعب بالعربية عند استنزاف التحمّل صعوداً فوق القمم الحادة.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **197/197 اختبار ناجح**).

---

## الدورة 40 — 2027-01-01 (05:35 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **إيقاع نبض قلب الرعب الديناميكي (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeThreatHeartbeatProfile(threatLevel, dreadLevel, inSafeZone)` المحصّنة ضد `NaN` لتصعيد نبض القلب تدريجياً (`74–146 نبضة/دقيقة`، بفاصل `0.81–0.41 ثانية` وشدة `0.03–0.20`) مع قرب المخلوقات وتصاعد الرهبة، وتهدئته تماماً عند دخول أيّور إلى ملاذ موقد دافئ، مع ربطها مباشرةً بـ `sound.updateAmbience` في المحرك.
- **شارة جهد الصعود على منحدرات الأطلس (`src/game/types.ts` + `src/game/engine.ts` + `src/components/GameHud.tsx`):**
  - تمرير `slopeStaminaMult` ضمن `HudSnapshot` وعرض شارة عربية فورية («صعود شاق») بجانب شريط التحمّل عندما يتجاوز معامل الصعود `1.15` خارج الملاذات الآمنة.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة (إجمالي **197/197 اختباراً ناجحاً**) تغطي تصعيد نبض القلب مع التهديد، والتهدئة داخل الملاذ الآمن، وتوافق مقياسي الرهبة (`0..1` و`0..100`)، وتنقية `NaN`/`Infinity`.

### أولويات الدورة 41 (الساعة القادمة)
- [ ] تطوير `cinematicDirector.ts` بدالة محصّنة (`computeCinematicLetterboxProgress`) لتنعيم دخول وخروج الأشرطة السينمائية وتكبير عدسة الكاميرا أثناء مشاهد اكتشاف المعالم والأختام، وربطها بالمحرك.
- [ ] تطوير `creatureAI.ts` بدالة محصّنة (`computePackAlertSpread`) لنشر حالة الاستنفار المحدود بين مخلوقات نفس الإقليم عند إطلاق النبضة الدفاعية أو الصدام القريب.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **202/202 اختبار ناجح**).

---

## الدورة 41 — 2027-01-01 (06:50 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **منحنى التأطير السينمائي وتكبير العدسة (`src/game/cinematicDirector.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeCinematicLetterboxProgress(elapsed, duration, fadeWindow)` المحصّنة ضد `NaN` لحساب تدرّج ناعم لدخول وخروج الأشرطة السينمائية (`letterboxAlpha: 0..1`) وتضييق عدسة الكاميرا السينمائية (`fovZoomDelta: 0..-6.5°`) أثناء مشاهد اكتشاف المعالم والأختام، وتطبيق تكبير العدسة السلس داخل حلقة المشاهد في `engine.ts`.
- **انتشار الاستنفار الصوتي المتدرّج للمخلوقات (`src/game/creatureAI.ts`):**
  - تصدير دالة `computePackAlertSpread(distance, maxRadius, sourceIntensity)` المحصّنة ضد `NaN` لتدرّج مستوى الاستنفار (`alertBoost`) ونطاق التحقيق بحسب المسافة عن مصدر النبضة الدفاعية، ودمجها مباشرةً في حلقة صدى `applyDefensivePulse` بدلاً من القيمة الثابتة.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **202/202 اختباراً ناجحاً** (تغطي منحنى التأطير السينمائي، تدرّج الاستنفار الصوتي للمخلوقات، تكامل `applyDefensivePulse`، وتنقية `NaN`/`Infinity`).

### أولويات الدورة 42 (الساعة القادمة)
- [ ] تطوير `ayyurCharacter.ts` بدالة محصّنة (`computeAyyurSlopeLeanAngle`) لإمالة جذع أيّور طبيعياً للأمام عند صعود المنحدرات الجبلية الحادة وللخلف قليلاً عند النزول، وربطها بحلقة تحريك الشخصية في `engine.ts`.
- [ ] تطوير `dynamicLighting.ts` بدالة محصّنة (`computeMoonbeamMistGlint`) لإضافة لمعان قمري لطيف على الضباب والثلوج في الليالي الصافية فوق قمم الأطلس.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **207/207 اختبار ناجح**).

---

## الدورة 42 — 2027-01-01 (07:50 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **انحناء جذع أيّور على منحدرات الأطلس (`src/game/ayyurCharacter.ts` + `src/game/entities3d.ts`):**
  - تصدير دالة `computeAyyurSlopeLeanAngle(uphillGrade, horizontalSpeed, isGrounded, isClimbing, isCrouching)` المحصّنة ضد `NaN` لإمالة جذع أيّور طبيعياً للأمام عند صعود القمم الحادة (`حتى +0.28 راديان` أثناء الركض) وللخلف قليلاً عند النزول (`حتى -0.16 راديان`) مع تخفيف الانحناء أثناء التسلّل وتصفيره عند التوقف أو التسلّق، وربطها مباشرةً بـ `animatePlayerRig`.
- **لمعان ضوء القمر على الضباب والثلوج (`src/game/dynamicLighting.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeMoonbeamMistGlint(timeOfDay, weatherVisibility, snowIntensity, elapsed)` المحصّنة ضد `NaN` لإضفاء بريق فضي-أزرق لطيف على سحب الضباب الأرضي في ليالي الأطلس الصافية (`20:00–05:12`) مع تعزيز انعكاس الثلوج، وربطها مباشرةً بكثافة الضباب الأرضي في المحرك.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **207/207 اختباراً ناجحاً** (تغطي انحناء الجذع صعوداً ونزولاً وتسلّلاً، ولمعان القمر الليلي مقابل النهار والضباب الكثيف، وتنقية `NaN`/`Infinity`).

### أولويات الدورة 43 (الساعة القادمة)
- [ ] تطوير `footstepVfx.ts` بدالة محصّنة (`computeFootstepDustTint`) لتنسيق لون وحجم غبار أو رذاذ الخطوات ديناميكياً مع رطوبة المطر والثلج وإضاءة الليل والنهار، وربطها بالمحرك.
- [ ] تطوير `puzzleLogic.ts` بدالة محصّنة (`computePuzzleProgressPercent`) لحساب نسبة التقدّم الدقيق للألغاز السبعة وحالة فتح بوابة الكهف، وربطها بملخّص الألغاز في `Overlays.tsx`.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **212/212 اختبار ناجح**).

---

## الدورة 43 — 2027-01-01 (08:36 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **تلوين جزيئات خطوات أيّور وفق الطقس والليل (`src/game/footstepVfx.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeFootstepDustTint(surface, wetness, nightFactor)` المحصّنة ضد `NaN` لتعتيم غبار التراب والصخر عند البلل بالمطر، وتبريد بريق الثلج والماء في الليل مع ضبط الشفافية (`0.72–1.12`)، وتمرير معامل الليل مباشرةً من المحرك إلى `footstepVfx.emitStep`.
- **ملخّص نسبة تقدّم ألغاز الأطلس (`src/game/puzzleLogic.ts` + `src/components/Overlays.tsx`):**
  - تصدير دالة `computePuzzleProgressPercent(puzzles)` لحساب النسبة المئوية الدقيقة للألغاز المحلولة وحالة فتح بوابة الكهف مع رسالة عربية حيّة، وعرضها مباشرةً في رأس بطاقة «تقدّم ألغاز الأطلس» داخل `JournalModal`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **212/212 اختباراً ناجحاً** (تغطي تلوين غبار الخطوات في المطر والليل وتنقية `NaN`، وحساب نسبة الألغاز وحالة بوابة الكهف والاكتمال الكامل).

### أولويات الدورة 44 (الساعة القادمة)
- [ ] تطوير `postProcessing.ts` بدالة محصّنة (`computePulseChromaticAberration`) لتوليد تموّج لوني قصير ومشوق حول الحواف عند إطلاق النبضة الدفاعية `[F]` أو تلقّي الضرر، وربطها بالمحرك.
- [ ] تطوير `terrainMath.ts` بدالة محصّنة (`computeBiomeTransitionBlend`) لحساب تدرّج الانتقال السلس بين الأقاليم السبعة عند الحدود لتنعيم تغيّر الضباب والأجواء.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **217/217 اختبار ناجح**).

---

## الدورة 44 — 2027-01-01 (09:46 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **تموّج الانحراف اللوني للنبضة والضرر (`src/game/postProcessing.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computePulseChromaticAberration(pulseTimer, damageFlash, dreadLevel)` المحصّنة ضد `NaN` لتوليد نبضة بصرية خاطفة حول حواف الشاشة عند إطلاق النبضة الدفاعية `[F]` أو تلقّي الضرر أو بلوغ ذروة الرهبة، وربطها مباشرةً بخط المعالجة اللاحقة `postProcessing.updateDynamic` في المحرك.
- **تدرّج الانتقال السلس بين الأقاليم السبعة (`src/game/terrainMath.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeBiomeTransitionBlend(x, z, sampleOffset)` المحصّنة ضد `NaN` لفحص حدود الأقاليم المتجاورة وحساب معامل مزج سلس (`0..0.5`)، ودمجها في حساب كثافة الضباب داخل المحرك لمنع القفزات المفاجئة عند عبور حدود الأقاليم.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **217/217 اختباراً ناجحاً** (تغطي تموّج الانحراف اللوني وتدرّج حدود الأقاليم وتنقية `NaN`/`Infinity`).

### أولويات الدورة 45 (الساعة القادمة)
- [ ] تطوير `materials.ts` بدالة محصّنة (`computeWetSurfaceRoughness`) لتقليل خشونة الصخور والخشب والأرضيات الجبلية واقعياً أثناء المطر وذوبان الثلج لمنحها لمعاناً رطباً حياً.
- [ ] تطوير `worldLandmarks.ts` بدالة محصّنة (`computeAuroraNightIntensity`) لتعزيز توهّج الشفق القطبي النادر فوق قمم الأطلس في الليالي الصافية عند إضاءة مواقد الدرب.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **222/222 اختبار ناجح**).

---

## الدورة 45 — 2027-01-01 (11:02 UTC)

### القفزة التطويرية الطموحة المُنفّذة (6 ملفات كود واختبارات + سجل التطوير)
- **تقليص المضلعات الديناميكي للنباتات والصخور للحاسوب والهاتف (`src/game/graphicsConfig.ts` + `src/game/worldBuilder.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeDynamicInstancedCount(maxCount, quality, avgFrameMs)` المحصّنة ضد `NaN` لتعديل كثافة العشب والشجيرات والحصى والصخور والزنابق (`10 InstancedMesh`) ديناميكيًا وفق إعداد الجودة (`36%` على `low` حتى `100%` على `ultra`) وضغط الإطارات (`avgFrameMs > 32ms`) دون إعادة بناء أي مخازن GPU.
  - ربطها مباشرةً بتهيئة العالم وبـ `applyGraphicsPreset` في المحرك لخفض استهلاك المثلثات فورًا على الحواسيب الضعيفة والبطاقات المدمجة.
- **خشونة الأسطح الرطبة في المطر وذوبان الثلج (`src/game/materials.ts`):**
  - تصدير دالة `computeWetSurfaceRoughness(baseRoughness, wetness, surfaceKind)` المحصّنة ضد `NaN` لتقليل خشونة الصخور والحجارة والخشب واقعياً مع الرطوبة لمنحها لمعاناً طبيعياً تحت المطر والثلج، وربطها بدورة تحديث الطقس.
- **توهّج الشفق الليلي فوق قمم الأطلس (`src/game/worldLandmarks.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeAuroraNightIntensity(timeOfDay, weatherVisibility, litBraziers, elapsed)` المحصّنة ضد `NaN` لإظهار شفق ليلي نادر في الساعات الصافية (`20:00–05:00`) يتعزّز كلما أضاء أيّور مواقد الدرب، وربطه بقبة السماء في المحرك.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 6 اختبارات حتمية جديدة ترفع المجموع إلى **223/223 اختباراً ناجحاً** (تغطي خشونة الأسطح الرطبة، وتوهّج الشفق الليلي، وتقليص كثافة `InstancedMesh` حسب الجودة وضغط الإطارات وتنقية `NaN`).

### أولويات الدورة 46 (الساعة القادمة)
- [ ] تطوير `soundEngine.ts` بدالة محصّنة (`computeEchoReverbWetness`) لضبط عمق الصدى الصوتي ديناميكياً بين الكهوف الجوفية والمدينة العتيقة والوديان الجبلية المفتوحة، وربطها بالمحرك.
- [ ] تطوير `creatureAI.ts` بدالة محصّنة (`computePackAlertPropagation`) لنقل حالة التنبيه بين مخلوقات الظل القريبة عند إطلاق النبضة الدفاعية أو الركض، وربطها بالمحرك.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **228/228 اختبار ناجح**).

---

## الدورة 46 — 2027-01-01 (11:28 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **عمق الصدى الصوتي الديناميكي بين الكهوف والقصبة والوديان (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeEchoReverbWetness(biome, indoorBlend, wallProximity)` المحصّنة ضد `NaN` لحساب مزيج الصدى (`wetness`) وطول التردّد (`decaySeconds`) وتصفية التردّدات (`lowpassHz`) ديناميكياً بين الكهوف الجوفية والمدينة العتيقة والغرف الحجرية والغابات المفتوحة، وربطها بتحديث الصوت المحيطي في المحرك.
- **تنسيق تنبيه القطيع بين مخلوقات الظل (`src/game/creatureAI.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computePackAlertPropagation(sourceAlertness, distanceBetween, nightFactor, pulseTriggered)` المحصّنة ضد `NaN` لنقل حالة الاستنفار والتحقيق بين المخلوقات القريبة مع اتساع مدى السمع ليلاً وعند إطلاق النبضة الدفاعية `[F]`، وربطها مباشرةً بحلقة تنبيه المخلوقات في المحرك.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **228/228 اختباراً ناجحاً** (تغطي ملف الصدى الصوتي عبر الأقاليم والداخل، وانتقال تنبيه القطيع مع المسافة والليل والنبضة، وتنقية `NaN`/`Infinity`).

### أولويات الدورة 47 (الساعة القادمة)
- [ ] تطوير `survivalLogic.ts` بدالة محصّنة (`computeAltitudeHypothermiaRisk`) لحساب تسارع فقدان الدفء في القمم الثلجية العالية فوق 2,100م مع تخفيفه قرب المواقد أو عند ارتداء التميمة، وربطها بالمحرك.
- [ ] تطوير `questSystem.ts` بدالة محصّنة (`computeRegionalCompletionBadge`) لإصدار شارة استكشاف عربية مخصّصة لكل إقليم من أقاليم الأطلس السبعة عند اكتمال معالمه وألغازه، وربطها بالدفتر.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **233/233 اختبار ناجح**).


---

## الدورة 47 — 2027-01-01 (12:32 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود وواجهة واختبارات + سجل التطوير)
- **خطر انخفاض الحرارة على قمم الأطلس المرتفعة (`src/game/survivalLogic.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeAltitudeHypothermiaRisk(altitudeMeters, biome, inSafeZone, amuletEquipped, lanternOn)` المحصّنة ضد `NaN` لحساب تسارع فقدان حرارة الجسم وانخفاض الحرارة المستهدفة فوق ارتفاع 2,100م، مع تضاعف البرودة في القمم الثلجية (`snow_mountains`) وتخفيفها تلقائياً عند ارتداء التميمة الأمازيغية أو إشعال الفانوس وإلغائها بالكامل قرب المواقد الآمنة.
  - ربطها مباشرةً بدالة `stepSurvival` وتمرير `altitudeMeters: getAltitudeMeters(this.playerY)` من المحرك في كل إطار.
- **شارات استكشاف أقاليم الأطلس السبعة في الدفتر (`src/game/questSystem.ts` + `src/components/Overlays.tsx`):**
  - تصدير دالة `computeRegionalCompletionBadge(biome, story, puzzles)` لتتبع استكشاف كل إقليم من الأقاليم السبعة (الزيارة، اللغز الإقليمي، المزارات السرية، مواقد الدرب) وإصدار شارة استكشاف عربية فريدة عند بلوغ 100% (`حارس قصبة الأطلس`، `رائد غابة الأرز`، `شاهد وادي الشلال`، `قاهر قمم الثلج`، `كاشف وادي الضباب`، `سالك أعماق الكهف`، `أمين مدينة أمانار`).
  - عرض بطاقات الشارات السبع ونسب الإنجاز مباشرةً داخل تبويب الدفتر العربي في `Overlays.tsx`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **233/233 اختباراً ناجحاً** (تغطي انخفاض الحرارة بالارتفاع، التخفيف بالتميمة والفانوس، الدمج مع `stepSurvival`، تنقية `NaN`، وشارات الأقاليم السبعة).

### أولويات الدورة 48 (الساعة القادمة)
- [ ] تطوير `ayyurCharacter.ts` بدالة محصّنة (`computeWindCloakSway`) لتحريك عباءة ووشاح أيّور واقعياً وفق شدة الرياح الجبلية وسرعة الركض، وربطها بالهيكل الثلاثي الأبعاد.
- [ ] تطوير `dynamicLighting.ts` بدالة محصّنة (`computeAlpenglowRimTint`) لإضفاء توهّج شفق الغسق والفجر الوردي-الذهبي على قمم الأطلس الثلجية، وربطها بإضاءة المحرك.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **238/238 اختبار ناجح**).


---

## الدورة 48 — 2027-01-01 (13:12 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **فيزياء تمايل عباءة ووشاح أيّور بالرياح والركض (`src/game/ayyurCharacter.ts` + `src/game/entities3d.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeWindCloakSway(windStrength, horizontalSpeed, isSprinting, elapsed)` المحصّنة ضد `NaN` لحساب زاوية تراجع العباءة (`swayPitchX`) ورفرفتها الجانبية (`swayRollZ`) وتردّد الرفرفة (`flutterHz`) وفق شدة الرياح الجبلية وسرعة الركض.
  - ربطها بحلقة تحريك شخصية أيّور (`animatePlayerRig`) وتمرير `windStrength` و`isSprinting` من المحرك لتحريك التميمة والفانوس وعظمة العباءة/الوشاح واقعياً.
- **توهّج شفق الغسق والفجر الوردي-الذهبي على القمم (`src/game/dynamicLighting.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeAlpenglowRimTint(timeOfDay, altitudeMeters, weatherVisibility, biome)` المحصّنة ضد `NaN` لتوليد إضاءة حواف وردية-ذهبية خلال نافذتي الفجر (`05:24–07:36`) والغسق (`17:24–19:36`) تتعزّز مع الارتفاع وعلى القمم الثلجية وتنعدم داخل الكهوف والمدينة الجوفية أو الضباب الكثيف.
  - دمجها مباشرةً في لون وشدة `rimLight` داخل المحرك.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **238/238 اختباراً ناجحاً** (تغطي تمايل العباءة بالرياح والركض، وشفق الغسق والفجر عبر الأقاليم والطقس، وتنقية `NaN`/`Infinity`).

### أولويات الدورة 49 (الساعة القادمة)
- [ ] تطوير `cinematicDirector.ts` بدالة محصّنة (`computeCinematicDollyEase`) لحساب سلاسة تقريب الكاميرا وإمالتها الدرامية عند اكتشاف المزارات السرية وبوابات الألغاز، وربطها بالمحرك.
- [ ] تطوير `puzzleLogic.ts` بدالة محصّنة (`computeTifinaghResonanceHint`) لتوليد تلميح صوتي وبصري متدرّج لقرب اللاعب من ترتيب حروف تيفيناغ الصحيح دون حرق الحل، وربطها بواجهة الألغاز.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **243/243 اختبار ناجح**).


---

## الدورة 49 — 2027-01-01 (14:49 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود وواجهة واختبارات + سجل التطوير)
- **سلاسة تقريب الكاميرا السينمائية (`src/game/cinematicDirector.ts`):**
  - تصدير دالة `computeCinematicDollyEase(localT, isFinalSegment, dramaWeight)` المحصّنة ضد `NaN` باعتماد منحنى `smootherstep` من الدرجة الخامسة لإلغاء التغيّرات المفاجئة في سرعة الكاميرا عند كشف المزارات وبوابات الألغاز، مع إمالة درامية لطيفة تتجاوب مع مستوى التوتر، وربطها مباشرةً بدورة `CinematicDirector.update`.
- **رنين تلميح قفل التيفيناغ العتيق (`src/game/puzzleLogic.ts` + `src/components/Overlays.tsx`):**
  - تصدير دالة `computeTifinaghResonanceHint(slots)` المحصّنة ضد `NaN` لحساب مدى تناغم الأقراص الحجرية الأربعة مع ترتيب حروف تيفيناغ (`ⴰ ⵎ ⵏ ⵔ`) وتوليد تردّد رنين صوتي متصاعد (`220Hz–528Hz`) وتلميح عربي متدرّج دون حرق الحل.
  - إضافة شريط رنين تفاعلي عربي مباشر أسفل أقراص قفل التيفيناغ في `Overlays.tsx`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **243/243 اختباراً ناجحاً** (تغطي منحنى التقريب السينمائي وإمالته، ورنين قفل التيفيناغ بجميع حالاته، وتنقية `NaN`).

### أولويات الدورة 50 — محطة اليوبيل الخمسيني (الساعة القادمة)
- [ ] تطوير `streamingLod.ts` بدالة محصّنة (`computeMemoryBudgetLodBias`) لتقليص مدى التحميل التفصيلي تلقائياً عند ارتفاع استهلاك الذاكرة أو كثافة الكيانات لحماية استقرار الإطارات على الحاسوب والهاتف، وربطها بالمحرك.
- [ ] تطوير `terrainMath.ts` بدالة محصّنة (`computeNearestSanctuaryBearing`) لحساب اتجاه ومسافة أقرب موقد آمن مُضاء لمساعدة اللاعب أثناء العواصف الثلجية والرهبة الشديدة، وربطها بـ `GameHud.tsx`.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **248/248 اختبار ناجح**).


---

## الدورة 50 — محطة اليوبيل الخمسيني — 2027-01-01 (15:08 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود وواجهة واختبارات + سجل التطوير)
- **موازنة مدى التحميل التفصيلي حسب ميزانية الذاكرة والإطارات (`src/game/streamingLod.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeMemoryBudgetLodBias(activeNodeCount, avgFrameMs, quality)` المحصّنة ضد `NaN` لتقليص مدى التحميل التفصيلي بسلاسة (حتى `0.55x`) عند ارتفاع كثافة الكيانات أو زمن الإطار (`avgFrameMs > 26ms`) مع سقف مخصّص لكل إعداد جودة، وربطها مباشرةً بـ `streamingLod.update` في المحرك لحماية استقرار الإطارات على الحاسوب والهاتف.
- **بوصلة أقرب ملاذ آمن في العواصف والرهبة (`src/game/terrainMath.ts` + `src/components/GameHud.tsx`):**
  - تصدير دالة `computeNearestSanctuaryBearing(x, z, extraSanctuaries)` المحصّنة ضد `NaN` لحساب المسافة وزاوية البوصلة (`0..359°`) والاتجاه العربي الدقيق (`شمال`، `شمال شرق`، ...) لأقرب موقد آمن أو موقد درب مُضاء.
  - تحديث شريط التحذير في `GameHud.tsx` لإرشاد اللاعب تلقائياً باسم واتجاه ومسافة أقرب ملاذ دافئ عند البرد الحاد أو بلوغ الرهبة ذروتها (`dread >= 0.62`).
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **248/248 اختباراً ناجحاً** (تغطي موازنة LOD للذاكرة والإطارات، وبوصلة أقرب ملاذ بالاتجاهات الثمانية، وتنقية `NaN`).

### أولويات الدورة 51 (الساعة القادمة)
- [ ] تطوير `footstepVfx.ts` بدالة محصّنة (`computeStreamSplashProfile`) لتوليد رذاذ وموجات ماء واقعية عند الخوض في جداول الشلال ومياه الوادي الضحلة، وربطها بنظام أثر الخطوات.
- [ ] تطوير `materials.ts` بدالة محصّنة (`computeMossCoverageBlend`) لإضفاء تدرّج طحالب خضراء رطبة على الصخور والقصبات القديمة قرب غابة الأرز والشلال، وربطها بمواد العالم.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **253/253 اختبار ناجح**).


---

## الدورة 51 — 2027-01-01 (16:19 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **رذاذ وموجات الخوض في الجداول والشلال (`src/game/footstepVfx.ts`):**
  - تصدير دالة `computeStreamSplashProfile(waterDepth, stepIntensity, isSprinting, wetness)` المحصّنة ضد `NaN` لحساب عدد قطرات الرذاذ (`2..7`) وسرعة اندفاعها للأعلى (`upwardVelocity`) واتساع موجات الماء (`rippleRadius`) وكثافة الزبد (`foamOpacity`) وفق عمق الماء وسرعة الركض، وربطها مباشرةً بدالة `emitStep` عند السير في المياه.
- **تدرّج الطحالب الرطبة على صخور وقصبات الأطلس (`src/game/materials.ts`):**
  - تصدير دالة `computeMossCoverageBlend(biome, moisture, elevationY)` المحصّنة ضد `NaN` لحساب كثافة الطحالب الخضراء (`0..0.85`) ودرجة تلوينها وخشونتها المخملية وفق الإقليم والرطوبة والارتفاع، بحيث تزدهر قرب الشلال وغابة الأرز وتنعدم فوق خط الثلج والقمم المتجمدة.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **253/253 اختباراً ناجحاً** (تغطي رذاذ الجداول والركض في الماء، وتدرّج الطحالب حسب الإقليم والارتفاع، وتنقية `NaN`).

### أولويات الدورة 52 (الساعة القادمة)
- [ ] تطوير `worldLandmarks.ts` بدالة محصّنة (`computeInscriptionGlow`) لإبراز وهج نقوش التيفيناغ على المسلات والآثار عند اقتراب أيّور بالفانوس أو التميمة، وربطها بالمعالم.
- [ ] تطوير `soundEngine.ts` بدالة محصّنة (`computeWindChimeHarmony`) لتوليد تناغم نغمات أجراس الرياح الجبلية في القمم الثلجية وفق شدة الرياح واقتراب الحل.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **258/258 اختبار ناجح**).


---

## الدورة 52 — 2027-01-01 (17:48 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **وهج نقوش التيفيناغ على المسلات والآثار (`src/game/worldLandmarks.ts`):**
  - تصدير دالة `computeInscriptionGlow(distanceToPlayer, lanternOn, amuletEquipped, nightFactor, elapsed)` المحصّنة ضد `NaN` لإيقاظ وهج النقوش الحجرية الدافئ عند اقتراب أيّور (`14م` وتتسع إلى `20م` عند ارتداء التميمة الأمازيغية) مع تضاعف التوهّج ليلاً وعند إشعال الفانوس.
- **تناغم نغمات أجراس الرياح الجبلية (`src/game/soundEngine.ts`):**
  - تصدير دالة `computeWindChimeHarmony(windStrength, solvedRatio, chimeIndex)` المحصّنة ضد `NaN` لتوليد سلم خماسي أطلسي أصيل (`392Hz, 440Hz, 523.25Hz, 587.33Hz`) مع تدرّج الرنين وطول الصدى وشدة الصوت وفق الرياح الجبلية واقتراب حل اللغز.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **258/258 اختباراً ناجحاً** (تغطي وهج النقوش مع التميمة والفانوس والليل، وتناغم أجراس الرياح الخماسية، وتنقية `NaN`).

### أولويات الدورة 53 (الساعة القادمة)
- [ ] تطوير `creatureAI.ts` بدالة محصّنة (`computeLanternAvoidanceVector`) لجعل مخلوقات الظل تلتفّ بحذر حول مخروط ضوء الفانوس والمواقد المضاءة بدلاً من التوقف الجامد، وربطها بحلقة الحركة.
- [ ] تطوير `postProcessing.ts` بدالة محصّنة (`computeSubterraneanFocusProfile`) لتعزيز عمق العتمة والتركيز البصري داخل الكهوف الجوفية والمدينة العتيقة، وربطها بالمحرك.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **263/263 اختبار ناجح**).


---

## الدورة 53 — 2027-01-01 (18:06 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **التفاف مخلوقات الظل حول ضوء الفانوس والمواقد (`src/game/creatureAI.ts`):**
  - تصدير دالة `computeLanternAvoidanceVector(creatureX, creatureZ, lightX, lightZ, lightRadius, lightActive)` المحصّنة ضد `NaN` لدمج الدفع الشعاعي مع حركة التفاف جانبية سلسة تجعل مخلوقات الظل تتحاشى مخروط الفانوس والمواقد المضاءة بحذر وتطوّقها بدلاً من التوقف الجامد.
- **عمق العتمة والتركيز البصري تحت الأرض (`src/game/postProcessing.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeSubterraneanFocusProfile(biome, indoorBlend, lanternOn)` المحصّنة ضد `NaN` لتعزيز التعتيم الطرفي وتباين الصخور وتهدئة التوهّج داخل الكهوف الجوفية والمدينة العتيقة وداخل القصبات، مع تخفيف العتمة طبيعياً عند إشعال الفانوس، وربطها مباشرةً بخط المعالجة اللاحقة `postProcessing.updateDynamic` في المحرك.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **263/263 اختباراً ناجحاً** (تغطي متجه الالتفاف حول الفانوس، وملف التركيز البصري تحت الأرض وداخل القصبات، وتنقية `NaN`).

### أولويات الدورة 54 (الساعة القادمة)
- [ ] تطوير `graphicsConfig.ts` بدالة محصّنة (`computeAdaptiveShadowProfile`) لضبط دقة ومسافة الظلال ديناميكياً حسب معدل الإطارات وإعداد الجودة دون تقطّع، وربطها بالمحرك.
- [ ] تطوير `survivalLogic.ts` بدالة محصّنة (`computeRemedySynergyBonus`) لتعزيز أثر الأعشاب والضمادات الطبية عند استخدامها قرب موقد دافئ أو داخل ملاذ آمن.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **268/268 اختبار ناجح**).


---

## الدورة 54 — 2027-01-01 (19:03 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **تحسين مدى وتواتر الظلال التكيّفي (`src/game/graphicsConfig.ts`):**
  - تصدير دالة `computeAdaptiveShadowProfile(quality, avgFrameMs, weatherVisibility)` المحصّنة ضد `NaN` لتعديل نطاق إسقاط الظلال (`18–68م`) وتقليل وتيرة تحديث خريطة الظلال (`updateEveryNFrames: 1..3`) تلقائياً عند اشتداد الضباب أو ارتفاع زمن الإطار (`> 28ms`) حفاظاً على سلاسة الرسوميات على الحاسوب والهاتف.
- **تآزر الأعشاب والشاي الدافئ قرب المواقد الآمنة (`src/game/survivalLogic.ts`):**
  - تصدير دالة `computeRemedySynergyBonus(inSafeZone, temperature, dread)` المحصّنة ضد `NaN` لمضاعفة أثر مرهم زعتر الأطلس والشاي الدافئ في استعادة الصحة والدفء وتهدئة الرهبة النفسية عند استعمالهما داخل الملاذ الآمن قرب الموقد، وربطها مباشرةً بدالة `useInventoryConsumable`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **268/268 اختباراً ناجحاً** (تغطي ملف الظلال التكيّفي، وتآزر الأعشاب قرب المواقد، والدمج مع `useInventoryConsumable`، وتنقية `NaN`).

### أولويات الدورة 55 (الساعة القادمة)
- [ ] تطوير `questSystem.ts` بدالة محصّنة (`computeStoryClueCompletionRate`) لحساب نسبة استكشاف القصة الخفية والشواهد الأثرية وفتح ملخص ختامي مخصّص لكل مسار نهاية.
- [ ] تطوير `terrainMath.ts` بدالة محصّنة (`computeSnowDriftDepth`) لحساب عمق انجراف الثلج على الممرات الجبلية العالية لتعديل مقاومة المشي وأثر الخطوات، وربطها بالفيزياء.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **273/273 اختبار ناجح**).


---

## الدورة 55 — 2027-01-01 (20:48 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **تقييم إتمام الشواهد الأثرية والملخص الختامي (`src/game/questSystem.ts`):**
  - تصدير دالة `computeStoryClueCompletionRate(story)` التي تنقّي التكرارات والمعرّفات غير الصالحة وتحسب نسبة اكتشاف الشواهد الأثرية العشرة مع رتبة ختامية عربية مخصّصة (`باحث مبتدئ` → `مؤرّخ الدرب` → `حافظ أسرار الأطلس` → `أمين حقيقة أمانار الكاملة`) وخاتمة روائية لكل مستوى.
- **عمق انجراف الثلج ومقاومة المشي في القمم (`src/game/terrainMath.ts`):**
  - تصدير دالة `computeSnowDriftDepth(x, z, snowIntensity, windStrength)` المحصّنة ضد `NaN` لحساب عمق كثبان الثلج (`0.05–0.65م`) ومعامل تباطؤ المشي (`0.72–1.0`) وانغراس الخطوات على ممرات `snow_mountains` المرتفعة مع إبقاء القرية والغابة سالكة دون عوائق.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **273/273 اختباراً ناجحاً** (تغطي تقييم الشواهد الأثرية والرتب الختامية، وعمق انجراف الثلج وتأثير العواصف، وتنقية `NaN`).

### أولويات الدورة 56 (الساعة القادمة)
- [ ] تطوير `ayyurCharacter.ts` بدالة محصّنة (`computeFootprintSinkOffset`) لحساب انغراس حذاء أيّور في الثلج العميق والطين الرطب بتكامل مباشر مع عمق الانجراف.
- [ ] تطوير `dynamicLighting.ts` بدالة محصّنة (`computeBrazierFlickerColor`) لتوليد تدرّج لوني حيّ بين الجمر البرتقالي واللهب الذهبي لمواقد الدرب والقصبة.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **278/278 اختبار ناجح**).


---

## الدورة 56 — 2027-01-01 (21:48 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **انغراس حذاء أيّور في الثلج العميق والطين الرطب (`src/game/ayyurCharacter.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeFootprintSinkOffset(snowDriftDepth, wetness, biome, isGrounded, horizontalSpeed, indoorBlend)` المحصّنة ضد `NaN` لحساب إزاحة الانغراس الرأسية (`0–0.18م` في ثلج `snow_mountains` و`0–0.065م` في طين المطر بالقرية والغابة والوادي والضباب) ومعامل مقاومة الخطوة (`0.78–1.0`) مع العودة الفورية للأرضية الصلبة عند القفز أو التسلق أو دخول القصبة والكهوف، وربطها مباشرةً مع `computeSnowDriftDepth` وموضع هيكل أيور ثلاثي الأبعاد في `engine.ts`.
- **تدرّج ألوان وميض مواقد الدرب والقصبة (`src/game/dynamicLighting.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeBrazierFlickerColor(elapsed, windStrength, phaseSeed)` المحصّنة ضد `NaN` لتوليد تدرّج لوني حي متعدّد التوافقيات بين الجمر البرتقالي العميق واللهب الذهبي الدافئ المتأثر بهبات الرياح، وربطها مباشرةً بحوض أضواء المواقد (`worldLightPool`) في `engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **278/278 اختباراً ناجحاً** (تغطي انغراس القدم في الثلج والطين والكهوف وداخل القصبة، وتذبذب ألوان وميض المواقد، وتنقية `NaN`).

### أولويات الدورة 57 (الساعة القادمة)
- [ ] تطوير `cinematicDirector.ts` بدالة محصّنة (`computeCameraShakeEnvelope`) لحساب اهتزاز الكاميرا المخمّد بالصدمات (البرق، زئير المخلوقات، نبضة أمانار الدفاعية) وربطها بالمحرك.
- [ ] تطوير `puzzleLogic.ts` بدالة محصّنة (`computeMirrorBeamAlignmentScore`) لحساب دقة اصطفاف المرايا العتيقة الثلاث وتقديم تلميح عربي فوري ووهج بلوري تفاعلي.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **283/283 اختبار ناجح**).


---

## الدورة 57 — 2027-01-01 (23:02 UTC)

### القفزة التطويرية الطموحة المُنفّذة (5 ملفات كود واختبارات + سجل التطوير)
- **اهتزاز الكاميرا المخمّد بالصدمات متعددة التوافقيات (`src/game/cinematicDirector.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeCameraShakeEnvelope(trauma, elapsed, maxOffsetMeters)` المحصّنة ضد `NaN` لاستبدال الارتجاج العشوائي الخام بمغلف اهتزازي حتمي تربيعي التخميد (`trauma²`) متعدّد التوافقيات مع إزاحات `offsetX / offsetY` وميل `rollRad` لصدمات البرق والوحوش ونبضة أمانار الدفاعية، وربطها مباشرةً بكاميرا المنظور الثالث في `engine.ts`.
- **تقييم اصطفاف شعاع المرايا العتيقة والتوهج البلوري (`src/game/puzzleLogic.ts` + `src/components/Overlays.tsx`):**
  - تصدير دالة `computeMirrorBeamAlignmentScore(mirrors)` المحصّنة ضد `NaN` لتقييم دقة توجيه المرايا البرونزية الثلاث (التطابق التام وتقارب 90 درجة دائرياً) وحساب نسبة الاصطفاف (`0–100%`) وشدة توهج الموشور (`0.18–1.0`) مع إرشاد عربي فوري، وعرض شريط حالة تفاعلي مباشر داخل نافذة لغز «عواكس الضوء في غابة الأرز» في `Overlays.tsx`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **283/283 اختباراً ناجحاً** (تغطي مغلف اهتزاز الكاميرا، وتقييم اصطفاف المرايا العتيقة، والتفاف الزوايا وتنقية `NaN`).

### أولويات الدورة 58 (الساعة القادمة)
- [ ] تطوير `soundEngine.ts` بدالة محصّنة (`computeCreatureHeartbeatMix`) لمزج تسارع نبض قلب أيور وهمس الخطر المكاني تدريجياً مع اقتراب المخلوقات ومستوى الرهبة.
- [ ] تطوير `worldLandmarks.ts` بدالة محصّنة (`computeWaterfallMistDensity`) لحساب كثافة رذاذ شلال الوادي وتوهجه الضوئي حسب الرياح والوقت لربطها بالمعالم والمؤثرات.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **288/288 اختبار ناجح**).


---

## الدورة 58 — 2027-01-01 (23:31 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **مزج نبض قلب أيّور وهمس الخطر المكاني (`src/game/soundEngine.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeCreatureHeartbeatMix(nearestCreatureDist, dread, inSafeZone)` المحصّنة ضد `NaN` لحساب تسارع نبض القلب (`62–148 BPM`) وشدة النبضة ونسبة همس الخطر المكاني مع اقتراب المخلوقات ضمن `24م` مع صمت فوري داخل الملاذات الآمنة، وربطها مباشرةً بحلقة الصوت الحي في `engine.ts`.
- **كثافة وتوهّج رذاذ شلال الوادي (`src/game/worldLandmarks.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeWaterfallMistDensity(windStrength, rainIntensity, timeOfDay)` المحصّنة ضد `NaN` لحساب كثافة رذاذ حوض الشلال وانتشاره وسرعة تصاعده ولمعانه الشمسي/القمري حسب الرياح والمطر ووقت السماء، وربطها مباشرةً بسحابة رذاذ الشلال `waterfallSpraySprites` في `engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **288/288 اختباراً ناجحاً** (تغطي مزج نبض القلب والهمس، وكثافة رذاذ الشلال وتوهّجه النهاري/الليلي، وتنقية `NaN`).

### أولويات الدورة 59 (الساعة القادمة)
- [ ] تطوير `materials.ts` بدالة محصّنة (`computeCaveBioluminescence`) لتوليد توهج فطري وبلوري خافت داخل الكهوف الجوفية والمدينة العتيقة يتفاعل مع المسافة والنبضة الدفاعية.
- [ ] تطوير `footstepVfx.ts` بدالة محصّنة (`computeSnowFootprintDecay`) لحساب مدة بقاء آثار خطوات أيّور في الثلج والطين وسرعة انمحائها تحت تساقط الثلج والرياح.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **293/293 اختبار ناجح**).


---

## الدورة 59 — 2027-01-02 (00:53 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **التوهّج الحيوي الفطري والبلوري في الكهوف (`src/game/materials.ts`):**
  - تصدير دالة `computeCaveBioluminescence(biome, distanceToPlayer, pulseFlash, elapsed)` المحصّنة ضد `NaN` لتوليد توهج فطري وبلوري خافت نابض داخل `underground_caves` و`ancient_city` يشتدّ مع اقتراب أيّور ويتحوّل إلى وميض فيروزي مشرق (`0x6ef3d6`) عند إطلاق نبضة أمانار الدفاعية، مع خمود تام في الأقاليم السطحية.
- **فيزياء بقاء وانمحاء آثار الأقدام في الثلج والطين (`src/game/footstepVfx.ts`):**
  - تصدير دالة `computeSnowFootprintDecay(surface, snowIntensity, windStrength, wetness)` المحصّنة ضد `NaN` لحساب زمن بقاء آثار خطوات أيّور (`3.6–15.0ث` في الثلج) وسرعة انمحائها تحت العواصف الثلجية والرياح مع تثبيت أوضح لآثار الطين الرطب، وربطها مباشرةً بدالة توليد الآثار في `FootstepVfxSystem`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **293/293 اختباراً ناجحاً** (تغطي التوهج الحيوي تحت الأرض وتفاعل النبضة الدفاعية، وتلاشي آثار الثلج والطين، وتنقية `NaN`).

### أولويات الدورة 60 — معلم التطوير الـ 60 (الساعة القادمة)
- [ ] تطوير `creatureAI.ts` بدالة محصّنة (`computeAmbushStalkPace`) لتنظيم تباطؤ مطاردة المخلوقات الشبحية قبل الانقضاض المفاجئ خلف الضباب والصخور.
- [ ] تطوير `streamingLod.ts` بدالة محصّنة (`computeBiomeTransitionPreloadRadius`) لتوسيع نطاق التحميل المسبق الذكي عند اقتراب أيّور من حدود الأقاليم السبع لمنع أي تقطّع بصري.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **298/298 اختبار ناجح**).


---

## الدورة 60 (معلم التطوير الـ 60) — 2027-01-02 (01:15 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **إيقاع كمين المخلوقات الشبحية وانقضاضها (`src/game/creatureAI.ts`):**
  - تصدير دالة `computeAmbushStalkPace(distToPlayer, fogVisibility, playerHasLineOfSight, archetype)` المحصّنة ضد `NaN` لتنظيم تباطؤ تسلل مخلوقات الظل والكهف (`creep`: `0.38–0.76x`) خلف الضباب أو الصخور ضمن نطاق `7.5–22م` مع رفع ضغط الهمس المرعب، ثم الانفجار في انقضاض مفاجئ (`pounce`: `1.14–1.32x`) فور الاقتراب لأقل من `7.5م`.
- **التحميل المسبق الذكي على حدود الأقاليم السبع (`src/game/streamingLod.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeBiomeTransitionPreloadRadius(transitionBlend, horizontalSpeed, avgFrameMs)` المحصّنة ضد `NaN` لتوسيع نطاق التحميل المسبق (`1.0–1.28x`) وإطارات السماح (`0–3`) تلقائياً عند اقتراب أيّور من حدود الأقاليم السبع مع التراجع الآمن عند ارتفاع زمن الإطار (`> 36ms`)، وربطها مباشرةً بخط `streamingLod.update` داخل `engine.ts`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **298/298 اختباراً ناجحاً** (تغطي مراحل الكمين والانقضاض، وتوسيع التحميل المسبق على الحدود والتراجع تحت ضغط الإطارات، وتنقية `NaN`).

### أولويات الدورة 61 (الساعة القادمة — عبور حاجز الـ 300 اختبار!)
- [ ] تطوير `postProcessing.ts` بدالة محصّنة (`computeLightningAfterimageGrade`) لتوليد أثر بصري ومضي عابر ومضبوط التعرّض بعد وميض البرق في العواصف الجبلية.
- [ ] تطوير `GameHud.tsx` و`questSystem.ts` بدالة محصّنة (`computeExpeditionReadinessBanner`) لعرض تقييم عربي سريع لجاهزية أيّور قبل دخول الكهوف الجوفية (البطارية، الدفء، الأختام، التميمة).
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` لعبور حاجز الـ 300 اختبار (هدف **303/303 اختبار ناجح**).


---

## الدورة 61 (عبور حاجز الـ 300 اختبار!) — 2027-01-02 (02:19 UTC)

### القفزة التطويرية الطموحة المُنفّذة (4 ملفات كود واختبارات + سجل التطوير)
- **أثر وميض البرق البصري المضبوط (`src/game/postProcessing.ts` + `src/game/engine.ts`):**
  - تصدير دالة `computeLightningAfterimageGrade(lightningFlash, indoorBlend, biome)` المحصّنة ضد `NaN` لتوليد رفع تعرّض عابر وتباين أزرق-أبيض حادّ وتوهّج ومضي بعد وميض برق العواصف في الأقاليم المكشوفة، مع تخميد تلقائي داخل القصبة وخمود كامل تحت الأرض، وربطها مباشرةً بخط `postProcessing.updateDynamic` في `engine.ts`.
- **تقييم جاهزية بعثة الكهوف بالعربية (`src/game/questSystem.ts`):**
  - تصدير دالة `computeExpeditionReadinessBanner({ batteryRaw, temperatureRaw, outerSealsCountRaw, amuletEquipped })` المحصّنة ضد `NaN` لتقييم جاهزية أيّور قبل الهبوط إلى «إفري ن تيلاس» بدرجة `0–100` ومستوى واضح (`low / caution / ready`) وتوجيه عربي فوري لأول عنصر ناقص (الأختام، البطارية، الدفء، أو التميمة).
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة تعبر حاجز الـ 300 اختبار وترفع المجموع إلى **303/303 اختباراً ناجحاً** (تغطي أثر وميض البرق البصري، وتقييم جاهزية الكهوف، وتنقية `NaN`).

### أولويات الدورة 62 (الساعة القادمة)
- [ ] تطوير `survivalLogic.ts` بدالة محصّنة (`computeWindChillFactor`) لحساب عامل برودة الرياح الفعلي في القمم الثلجية وضبط فقدان حرارة أيّور بدقة عند اشتداد العواصف.
- [ ] تطوير `graphicsConfig.ts` بدالة محصّنة (`computeDynamicResolutionScale`) لضبط دقة التصيير التكيفية (`0.72–1.0x`) بسلاسة عند تقلّب زمن الإطار على الأجهزة المحمولة والحواسيب.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **308/308 اختبار ناجح**).

---

## الدورة 62 — 2027-01-02 (03:08 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **عامل برودة الرياح الجبلية في أعالي الأطلس (`src/game/survivalLogic.ts`):**
  - تصدير دالة `computeWindChillFactor(biome, windStrength, snowIntensity, inSafeZone, indoorBlend)` المحصّنة ضد `NaN` لحساب مضاعف فقدان الحرارة (`1.0–1.85x`) وانخفاض الحرارة المحسوسة (`0–8.5°C`) وتصنيفها بالعربية (`نسيم جبلي بارد` / `رياح قارسة` / `زمهرير عاصف`) مع ثبات تام داخل الملاذات الدافئة والقصبات والكهوف.
- **مقياس دقة التصيير التكيفية DRS (`src/game/graphicsConfig.ts`):**
  - تصدير دالة `computeDynamicResolutionScale(currentScale, avgFrameMs, quality, isMobile)` المحصّنة ضد `NaN` لضبط دقة التصيير بسلاسة بين `0.72x` و`1.0x` مع عتبة تباطؤ (hysteresis `>= 0.035`) لمنع إعادة تهيئة أهداف التصيير المتكررة ودعم أهداف الإطارات الخاصة بالحاسوب والهاتف.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **308/308 اختباراً ناجحاً** (تغطي برودة الرياح الثلجية، ومقياس الدقة التكيفية على الحاسوب والهاتف، وتنقية `NaN`).

### أولويات الدورة 63 (الساعة القادمة)
- [ ] تطوير `terrainMath.ts` بدالة محصّنة (`computeCliffEdgeWarning`) لاكتشاف اقتراب أيّور من الحواف الجبلية الشاهقة وإرسال تحذير بصري وحسي مبكر قبل السقوط.
- [ ] تطوير `ayyurCharacter.ts` بدالة محصّنة (`computeLanternArmStabilization`) لتثبيت ذراع الفانوس تعويضياً أثناء الركض والقفز وصعود المنحدرات الجبلية.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **313/313 اختبار ناجح**).

---

## الدورة 63 — 2027-01-02 (04:49 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **كاشف الحواف والمنحدرات الشاهقة (`src/game/terrainMath.ts`):**
  - تصدير دالة `computeCliffEdgeWarning(x, z, dirX, dirZ, probeDist)` المحصّنة ضد `NaN` لاستشعار الهبوط الحاد في التضاريس أمام اتجاه حركة أيّور عبر نقطتي فحص استباقيّتين، مع حساب مسافة الهبوط (`dropMeters`) وشدة الخطر (`0–1`) وتصنيفها بالعربية (`منحدر حاد أمامك` / `حافة هاوية خطرة!`).
- **تثبيت ذراع الفانوس التعويضي (`src/game/ayyurCharacter.ts`):**
  - تصدير دالة `computeLanternArmStabilization(horizontalSpeed, verticalVel, slopeDeg, lanternActive, timeSec)` المحصّنة ضد `NaN` لموازنة ميلان ذراع الفانوس تعويضياً أثناء الصعود والهبوط والقفز وتخميد الاهتزاز أثناء الركض (`bobDampFactor: 0.42–0.92`) للحفاظ على وضوح الإضاءة الجبلية.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **313/313 اختباراً ناجحاً** (تغطي كشف الحواف الجبلية، وتثبيت ذراع الفانوس في الصعود والهبوط والقفز، وتنقية `NaN`).

### أولويات الدورة 64 (الساعة القادمة)
- [ ] تطوير `creatureAI.ts` بدالة محصّنة (`computeSoundDecoyDistraction`) لحساب مدة تشتيت انتباه المخلوق ونصف قطر التحقيق عند رمي حجر أو إحداث ضوضاء تكتيكية.
- [ ] تطوير `soundEngine.ts` بدالة محصّنة (`computeCaveReverbMix`) لضبط مزيج الصدى العميق وزمن التلاشي داخل الكهوف الجوفية والمدينة الأثرية حسب العمق.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **318/318 اختبار ناجح**).

---

## الدورة 64 — 2027-01-02 (05:10 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **تشتيت انتباه المخلوقات بالضوضاء التكتيكية (`src/game/creatureAI.ts`):**
  - تصدير دالة `computeSoundDecoyDistraction(distToDecoy, decoyLoudness, currentAlert, archetype)` المحصّنة ضد `NaN` لتقييم استجابة المخلوقات للتمويه الصوتي (رمي الحجارة أو الضوضاء) حسب حساسية السمع لكل فئة ومستوى التأهب، مع حساب مدة التشتيت (`3.5–11.5 ث`) ونصف قطر التحقيق (`10–34 م`).
- **مزيج الصدى العميق داخل الكهوف (`src/game/soundEngine.ts`):**
  - تصدير دالة `computeCaveReverbMix(biome, depthMeters, chamberOpenness, indoorBlend)` المحصّنة ضد `NaN` لضبط نسبة الصدى (`0.08–0.78`) وزمن التلاشي (`0.6–4.8 ث`) وتخميد الترددات العالية (`1800–6500 Hz`) ديناميكياً حسب عمق الكهف أو المدينة الأثرية أو المساحات المغلقة.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **318/318 اختباراً ناجحاً** (تغطي التمويه الصوتي ضد المخلوقات، وصدى الكهوف العميقة، وتنقية `NaN`).

### أولويات الدورة 65 (الساعة القادمة)
- [ ] تطوير `dynamicLighting.ts` بدالة محصّنة (`computeMoonlightShadowShift`) لحساب زاوية ولون ضوء القمر الليلي فوق قمم الأطلس وتعديل طول الظلال الليلية بسلاسة.
- [ ] تطوير `worldLandmarks.ts` بدالة محصّنة (`computeShrineResonancePulse`) لتوليد نبض طاقة توافقي للأضرحة الأمازيغية القديمة يتصاعد مع عدد الأختام المفعّلة واقتراب أيّور.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **323/323 اختبار ناجح**).

---

## الدورة 65 — 2027-01-02 (06:45 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **إزاحة ظلال القمر الليلي فوق قمم الأطلس (`src/game/dynamicLighting.ts`):**
  - تصدير دالة `computeMoonlightShadowShift(timeOfDay, cloudCover)` المحصّنة ضد `NaN` لحساب زاوية ارتفاع القمر الليلي (`8°–68°`) وامتداد الظلال (`1.0–2.6x`) ودرجة الصبغة الفضية المزرقة (`tintR/G/B`) مع خفوت سلس تحت الغيوم الكثيفة والنهار.
- **ذرات الغبار المضيئة داخل الأطلال والقصبات (`src/game/worldLandmarks.ts`):**
  - تصدير دالة `computeRuinsDustMoteDrift(lightIntensity, draftWind, elapsedSec, isIndoorOrRuins)` المحصّنة ضد `NaN` (بدل التكرار بعد التحقق من وجود `computeShrineResonancePulse` مسبقاً) لضبط سرعة انجراف ذرات الغبار ولمعانها (`0.12–0.92`) وطفوها العمودي داخل الأطلال الأمازيغية والقصبات المضاءة بحزم الشمس أو فانوس أيّور.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **323/323 اختباراً ناجحاً** (تغطي قوس القمر الليلي وامتداد الظلال، وانجراف ذرات الغبار المضيئة، وتنقية `NaN`).

### أولويات الدورة 66 (الساعة القادمة)
- [ ] تطوير `cinematicDirector.ts` بدالة محصّنة (`computeBossIntroFraming`) لحساب زاوية الكاميرا الدرامية وبعدها البؤري وميلانها السلس عند الظهور الأول للوحش الرئيسي في أعماق المدينة الأثرية.
- [ ] تطوير `puzzleLogic.ts` بدالة محصّنة (`computeAncientDialHarmonic`) لتقييم تقارب حلقات القرص الأمازيغي الأثري وإرسال إشارات سمعية وبصرية تدريجية عند الاقتراب من التطابق الصحيح.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **328/328 اختبار ناجح**).

---

## الدورة 66 — 2027-01-02 (07:17 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **تأطير الكاميرا السينمائي لظهور الوحش الرئيسي (`src/game/cinematicDirector.ts`):**
  - تصدير دالة `computeBossIntroFraming(progress, bossHeightMeters, dread)` المحصّنة ضد `NaN` لضبط مسافة الكاميرا (`4.2–11.5 م`) وزاوية الميل التصاعدي (`4°–24°`) وتضييق المجال البصري (`46°–64°`) وميل التوتر (`dutchRollDeg`) وتعتيم الحواف بسلاسة عند الكشف الأول عن الوحش في أعماق المدينة الأثرية.
- **رنين القرص الأمازيغي الأثري (`src/game/puzzleLogic.ts`):**
  - تصدير دالة `computeAncientDialHarmonic(currentAnglesDeg, targetAnglesDeg, toleranceDeg)` المحصّنة ضد `NaN` لقياس التقارب الزاوي الدائري (مع معالجة التفاف `360°`) وإرسال إشارات سمعية وبصرية تدريجية (`harmonicGain` و`ringGlow`) وتلميحات عربية دقيقة عند الاقتراب من فتح الختم.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **328/328 اختباراً ناجحاً** (تغطي تأطير ظهور الوحش، ورنين القرص الدائري، وتنقية `NaN`).

### أولويات الدورة 67 (الساعة القادمة)
- [ ] تطوير `materials.ts` بدالة محصّنة (`computeFrostRimRoughness`) لمزج لمعان الصقيع وخشونة الصخور المبللة وجذوع الأرز أثناء العواصف الجليدية.
- [ ] تطوير `footstepVfx.ts` بدالة محصّنة (`computeSplashRippleProfile`) لضبط حلقات تناثر المياه ورذاذ الخطوات عند الشلال والبرك الجبلية حسب سرعة الهبوط وبلل السطح.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **333/333 اختبار ناجح**).

---

## الدورة 67 — 2027-01-02 (08:40 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **لمعان الصقيع وخشونة الصخور الجليدية (`src/game/materials.ts`):**
  - تصدير دالة `computeFrostRimRoughness(baseRoughness, snowIntensity, temperatureC, wetness)` المحصّنة ضد `NaN` لمزج بريق بلورات الصقيع (`frostSheen: 0–0.85`) وتنعيم خشونة الحجر وجذوع الأرز المبللة أثناء العواصف الجليدية تحت `2°C` مع الحفاظ على خشونة السطح الجاف في الأجواء الدافئة.
- **حلقات ورذاذ تناثر خطوات المياه (`src/game/footstepVfx.ts`):**
  - تصدير دالة `computeSplashRippleProfile(landingSpeed, wetness, isShallowWater)` المحصّنة ضد `NaN` لضبط نصف قطر تموجات المياه (`0.28–1.35 م`) وعدد قطرات الرذاذ (`2–12`) ومدة التموج عند الشلال والبرك الجبلية حسب سرعة الهبوط وبلل السطح.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **333/333 اختباراً ناجحاً** (تغطي بريق الصقيع، وتموجات ورذاذ الخطوات المائية، وتنقية `NaN`).

### أولويات الدورة 68 (الساعة القادمة)
- [ ] تطوير `streamingLod.ts` بدالة محصّنة (`computePropCullDistance`) لضبط مسافة إخفاء الأشجار والصخور ديناميكياً حسب كثافة الضباب والبيئة ومستوى الجودة الرسومية.
- [ ] تطوير `postProcessing.ts` بدالة محصّنة (`computeFrostVignetteOverlay`) لتوليد طبقة تجمّد تدريجية على حواف الشاشة عند انخفاض حرارة جسم أيّور بشكل حرج في العواصف الثلجية.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **338/338 اختبار ناجح**).

---

## الدورة 68 — 2027-01-02 (09:07 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **تكييف مسافة إخفاء العناصر حسب الضباب والجودة (`src/game/streamingLod.ts`):**
  - تصدير دالة `computePropCullDistance(fogDensity, quality, biome, avgFrameMs)` المحصّنة ضد `NaN` لتقليص مسافة رسم الأشجار (`26–125 م`) والصخور (`34–150 م`) وتلاشي الظلال (`18–85 م`) عند اشتداد الضباب الجبلي أو دخول الكهوف، مما يوفر أداءً ثابتاً دون اختفاء مفاجئ ملحوظ.
- **طبقة تجمّد حواف الشاشة عند انخفاض الحرارة (`src/game/postProcessing.ts`):**
  - تصدير دالة `computeFrostVignetteOverlay(bodyWarmth, snowIntensity, inSafeZone)` المحصّنة ضد `NaN` لتوليد تجمّد بصري متصاعد على حواف الشاشة (`frostIntensity: 0–0.85` و`crystalEdgeSpread: 0–0.62`) عند هبوط حرارة أيّور تحت `45%` في العواصف الثلجية، مع زواله التام داخل الملاذات الدافئة.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **338/338 اختباراً ناجحاً** (تغطي إخفاء العناصر التكيفي، وتجمّد حواف الشاشة في العواصف، وتنقية `NaN`).

### أولويات الدورة 69 (الساعة القادمة)
- [ ] تطوير `questSystem.ts` بدالة محصّنة (`computeObjectiveCompassBearing`) لحساب الزاوية النسبية للهدف النشط (`-180°..180°`) والمسافة والتوجيه العربي الدقيق (`أمامك مباشرة` / `إلى يمينك` / `إلى يسارك` / `خلفك`).
- [ ] تطوير `survivalLogic.ts` بدالة محصّنة (`computeCampfireWarmthRecovery`) لحساب معدل استعادة حرارة الجسم والتحمل تدريجياً عند الاقتراب من المواقد والمشاعل المشتعلة.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **343/343 اختبار ناجح**).

---

## الدورة 69 — 2027-01-02 (10:18 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **بوصلة توجيه الهدف النشط بالعربية (`src/game/questSystem.ts`):**
  - تصدير دالة `computeObjectiveCompassBearing(playerX, playerZ, playerYawRad, targetX, targetZ)` المحصّنة ضد `NaN` لحساب المسافة والزاوية النسبية (`-180°..180°`) انطلاقاً من اتجاه نظر أيّور، مع توجيه عربي فوري (`أمامك مباشرة` / `إلى يمينك` / `إلى يسارك` / `خلفك` / `وصلت إلى الموقع`).
- **استعادة الدفء والتحمل قرب المواقد والمشاعل (`src/game/survivalLogic.ts`):**
  - تصدير دالة `computeCampfireWarmthRecovery(distToFire, fireLit, blizzardIntensity)` المحصّنة ضد `NaN` لحساب معدل استعادة حرارة الجسم (`0.4–8.5/ث`) ومكافأة التحمل (`0.5–6.0/ث`) ضمن نطاق `9 م` من المواقد المشتعلة، مع مراعاة تيارات العواصف الثلجية.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **343/343 اختباراً ناجحاً** (تغطي بوصلة الأهداف، واستعادة دفء المواقد، وتنقية `NaN`).

### أولويات الدورة 70 (محطة الـ 70 دورة — الساعة القادمة)
- [ ] تطوير `terrainMath.ts` بدالة محصّنة (`computeAvalancheZoneRisk`) لتقييم خطر الانهيارات الثلجية على المنحدرات الشديدة عند الركض أو إطلاق نبضة أمانار الدفاعية.
- [ ] تطوير `worldLandmarks.ts` بدالة محصّنة (`computeKasbahTorchSync`) لتنسيق إشعال مشاعل قصبة القرية تدريجياً بتأخير متدرج عند حلول الغسق.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **348/348 اختبار ناجح**).

---

## الدورة 70 (محطة الـ 70 دورة) — 2027-01-02 (11:19 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **مقيّم خطر الانهيارات الثلجية على المنحدرات (`src/game/terrainMath.ts`):**
  - تصدير دالة `computeAvalancheZoneRisk(biome, slopeDeg, snowDepth, noiseImpulse)` المحصّنة ضد `NaN` لرصد عدم استقرار الثلوج فوق منحدرات `snow_mountains` الشديدة (`>= 24°`) عند تراكم الثلج وتأثير الركض أو نبضة أمانار الدفاعية، مع شدة هدير (`rumbleIntensity`) وتحذيرات عربية متدرجة (`ثلوج غير مستقرة — تحرّك بهدوء` / `انهيار ثلجي وشيك!`).
- **تنسيق موجة إشعال مشاعل القصبة عند الغسق (`src/game/worldLandmarks.ts`):**
  - تصدير دالة `computeKasbahTorchSync(timeOfDay, torchIndex, totalTorches)` المحصّنة ضد `NaN` لإشعال مشاعل قصبة القرية بتدرج زمني سينمائي يبدأ عند `17:45` ويدوم طوال الليل حتى خفوت الفجر التدريجي عند `05:45`.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **348/348 اختباراً ناجحاً** (تغطي خطر الانهيارات الثلجية، وتزامن مشاعل القصبة، وتنقية `NaN`).

### أولويات الدورة 71 (تجاوز حاجز 350 اختباراً — الساعة القادمة)
- [ ] تطوير `soundEngine.ts` بدالة محصّنة (`computeBlizzardHowlPitch`) لضبط التردد الأساسي لعواء الرياح الثلجية ورنين المرشح حسب الارتفاع وسرعة الريح والاحتماء الداخلي.
- [ ] تطوير `graphicsConfig.ts` بدالة محصّنة (`computeParticleBudgetScale`) لضبط ميزانية جسيمات الثلج والمطر والشرر ديناميكياً حسب مستوى الجودة الرسومية وزمن الإطار الحي.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **353/353 اختبار ناجح — محطة +350 اختباراً**).

---

## الدورة 71 (محطة +350 اختباراً) — 2027-01-02 (12:08 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **نبرة عواء الرياح الثلجية حسب الارتفاع والاحتماء (`src/game/soundEngine.ts`):**
  - تصدير دالة `computeBlizzardHowlPitch(windStrength, altitudeMeters, indoorBlend)` المحصّنة ضد `NaN` لضبط التردد الأساسي لعواء العاصفة (`140–520 Hz`) ورنين المرشح (`filterQ: 1.6–8.5`) ومستوى الصوت (`0–0.85`) على القمم العالية، مع خفت صوتي واقعي خلف جدران القصبة أو داخل الكهوف.
- **مقيّس ميزانية جسيمات الطقس والشرر (`src/game/graphicsConfig.ts`):**
  - تصدير دالة `computeParticleBudgetScale(quality, avgFrameMs, isMobile)` المحصّنة ضد `NaN` لتكييف حدود جسيمات الثلج (`120–900`) والمطر (`140–1000`) والشرر (`24–160`) بسلاسة حسب مستوى الجودة الرسومية، والأجهزة المحمولة، وزمن الإطار الحي.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة تتجاوز حاجز الـ 350 اختباراً لتصل إلى **353/353 اختباراً ناجحاً** (تغطي عواء العاصفة الثلجية، وميزانية الجسيمات التكيفية، وتنقية `NaN`).

### أولويات الدورة 72 (الساعة القادمة)
- [ ] تطوير `creatureAI.ts` بدالة محصّنة (`computeTerritoryPatrolSpeed`) لضبط وتيرة دورية المخلوقات حسب ظلمة البيئة وقرب التوتر والتعافي بعد نبضة أمانار الدفاعية.
- [ ] تطوير `ayyurCharacter.ts` بدالة محصّنة (`computeBreathVaporProfile`) لتوليد بخار أنفاس أيّور المرئي في الأجواء الباردة حسب الحرارة ومجهود الركض والدفء الداخلي.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **358/358 اختبار ناجح**).

---

## الدورة 72 — 2027-01-02 (13:08 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **تكييف سرعة دورية المخلوقات (`src/game/creatureAI.ts`):**
  - تصدير دالة `computeTerritoryPatrolSpeed(darkness, dread, stunRecoverySec)` المحصّنة ضد `NaN` لتبطيء المخلوقات أثناء التعافي من صدمة نبضة أمانار (`recovering: 0.45–0.85x`) وتسريع دورياتها وتأهبها (`aggressive_patrol: حتى 1.35x`) في الظلام العميق وارتفاع توتر اللاعب.
- **بخار أنفاس أيّور في الأجواء الباردة (`src/game/ayyurCharacter.ts`):**
  - تصدير دالة `computeBreathVaporProfile(ambientTempC, staminaRatio, indoorBlend)` المحصّنة ضد `NaN` لإظهار نفثات بخار الأنفاس عند هبوط الحرارة تحت `6°C` في العراء، مع تسريع إيقاع التنفس (`1.05–3.2 ث`) وتكبير سحابة البخار عند إجهاد الركض واختفائها داخل الملاذات الدافئة.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **358/358 اختباراً ناجحاً** (تغطي وتيرة دوريات المخلوقات، وبخار أنفاس أيّور البارد، وتنقية `NaN`).

### أولويات الدورة 73 (الساعة القادمة)
- [ ] تطوير `dynamicLighting.ts` بدالة محصّنة (`computeCampfireBounceFill`) لحساب شدة إضاءة الارتداد الدافئة والصبغة الكهرمانية حول مواقد القرية ومشاعل الكهوف.
- [ ] تطوير `puzzleLogic.ts` بدالة محصّنة (`computeRuneSequenceHintProgress`) لتتبع تتابع رموز تيفيناغ الصحيحة وإطلاق إشارات رنين تدريجية لأبواب الأختام الأثرية.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **363/363 اختبار ناجح**).

---

## الدورة 73 — 2027-01-02 (14:24 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **إضاءة الارتداد الدافئة حول المواقد والمشاعل (`src/game/dynamicLighting.ts`):**
  - تصدير دالة `computeCampfireBounceFill(distToFire, fireIntensity, elapsedSec)` المحصّنة ضد `NaN` لحساب شدة إضاءة الارتداد الدافئة (`0–1.15`) والصبغة الكهرمانية (`tintR/G/B`) المتذبذبة حول مواقد القرية ومشاعل الكهوف ضمن نطاق `14 م`.
- **تتبع تقدم تتابع رموز تيفيناغ (`src/game/puzzleLogic.ts`):**
  - تصدير دالة `computeRuneSequenceHintProgress(enteredRunes, targetRunes)` المحصّنة ضد المدخلات الفارغة لتقييم التطابق التدريجي لرموز تيفيناغ، ورفع نغمة الرنين (`260–620 Hz`) مع كل رمز صحيح، وإطلاق تلميحات عربية فورية عند التوافق أو الخطأ أو اكتمال فتح الباب.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **363/363 اختباراً ناجحاً** (تغطي إضاءة ارتداد المواقد، وتتابع رموز تيفيناغ، وتنقية القيم الشاذة).

### أولويات الدورة 74 (الساعة القادمة)
- [ ] تطوير `materials.ts` بدالة محصّنة (`computeWetMossEmissiveTint`) لتعميق تشبّع الطحالب الرطبة ولمعانها حول صخور الشلال وجذوع الأرز المبللة.
- [ ] تطوير `cinematicDirector.ts` بدالة محصّنة (`computeSanctuaryArrivalPan`) لتأطير حركة الكاميرا الواسعة الهادئة عند اكتشاف ملاذ أو معلم جديد في جبال الأطلس.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **368/368 اختبار ناجح**).

---

## الدورة 74 — 2027-01-02 (15:41 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **تعميق تشبّع الطحالب الرطبة ولمعانها (`src/game/materials.ts`):**
  - تصدير دالة `computeWetMossEmissiveTint(wetness, mossCoverage, nightFactor)` المحصّنة ضد `NaN` لتعميق تشبّع الطحالب الزمردية (`saturationBoost: 0–0.45`) وتنعيم لمعانها الرطب (`sheenRoughness: 0.34–0.92`) وإضافة توهج ندي ليلي خفيف (`emissiveStrength: 0–0.28`) حول صخور الشلال وجذوع الأرز المبللة.
- **لقطة الاستكشاف السينمائية للملاذات (`src/game/cinematicDirector.ts`):**
  - تصدير دالة `computeSanctuaryArrivalPan(elapsedSec, durationSec)` المحصّنة ضد `NaN` لتأطير حركة بانوراما هادئة بزاوية عريضة (`yawSweepDeg: -14°..+14°`, `fovBoostDeg: 0–6.5°`, `elevationLiftM: 0–1.35 م`, `letterboxAlpha: 0–0.72`) عند وصول أيّور إلى ملاذ أو معلم جديد.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **368/368 اختباراً ناجحاً** (تغطي لمعان الطحالب الرطبة، وحركة كاميرا اكتشاف الملاذات، وتنقية `NaN`).

### أولويات الدورة 75 (محطة الـ 75 دورة — الساعة القادمة)
- [ ] تطوير `entities3d.ts` بدالة محصّنة (`computeCreatureEyeGlowPulse`) لتحريك نبض لمعان عيون المخلوقات الليلية ولون التحذير عند مطاردة أيّور في الضباب أو الكهوف.
- [ ] تطوير `footstepVfx.ts` بدالة محصّنة (`computeMudSplatDragProfile`) لحساب تناثر الوحل اللزج ومقاومة الخطوات على مسارات غابة الأرز الممطرة وضفاف الوادي.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **373/373 اختبار ناجح**).

---

## الدورة 75 (محطة الـ 75 دورة) — 2027-01-02 (16:45 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **نبض لمعان عيون المخلوقات الليلية (`src/game/entities3d.ts`):**
  - تصدير دالة `computeCreatureEyeGlowPulse(alertness, distanceToPlayer, elapsedSec, isChasing)` المحصّنة ضد `NaN` لتحريك بريق عيون المخلوقات (`emissiveIntensity: 0.25–2.4` و`pulseHz: 0.8–4.2`) مع انتقال بصري واضح من الوميض الشاحب البعيد (`0x6ee7d8`) إلى الكهرماني عند التربّص (`0xffaa2b`) فالقرمزي النابض أثناء المطاردة (`0xff3b2f`).
- **تناثر الوحل ومقاومة الخطوات الممطرة (`src/game/footstepVfx.ts`):**
  - تصدير دالة `computeMudSplatDragProfile(wetness, isMuddyTerrain, speedMetersPerSec)` المحصّنة ضد `NaN` لتوليد رذاذ الوحل (`2–10` قطرات وحجم `0.35–1.35`) ومقاومة حركة ملموسة (`speedDragMult: 0.76–0.96`) على مسارات غابة الأرز المبتلة وضفاف الوادي.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **373/373 اختباراً ناجحاً** (تغطي لمعان عيون المخلوقات، وتناثر ومقاومة الوحل، وتنقية `NaN`).

### أولويات الدورة 76 (الساعة القادمة)
- [ ] تطوير `streamingLod.ts` بدالة محصّنة (`computeShadowCascadeBudget`) لضبط عدد شرائح الظلال ودقتها ديناميكياً حسب مستوى الجودة الرسومية وزمن الإطار الحي.
- [ ] تطوير `postProcessing.ts` بدالة محصّنة (`computeDreadHeartbeatVignette`) لتوليد نبض تعتيم قرمزي متزامن مع تسارع نبضات قلب أيّور عند مطاردة المخلوقات.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **378/378 اختبار ناجح**).

---

## الدورة 76 — 2027-01-02 (17:15 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **ميزانية شرائح الظلال ودقتها (`src/game/streamingLod.ts`):**
  - تصدير دالة `computeShadowCascadeBudget(quality, avgFrameMs, isMobile)` المحصّنة ضد `NaN` لضبط عدد شرائح الظلال (`1 | 2 | 3`) ودقتها (`512 | 1024 | 2048`) وانحيازها (`shadowBias`) ديناميكياً عند ارتفاع زمن الإطار أو على الأجهزة المحمولة للحفاظ على ثبات الأداء.
- **تعتيم نبضات القلب القرمزي عند التوتر (`src/game/postProcessing.ts`):**
  - تصدير دالة `computeDreadHeartbeatVignette(dreadLevel, elapsedSec, inSafeZone)` المحصّنة ضد `NaN` لتوليد نبض تعتيم قرمزي مزدوج الإيقاع (`lub-dub`) متزامن مع تسارع نبضات قلب أيّور (`72–148 BPM`) أثناء مواجهات مخلوقات الأطلس، مع اختفائه الفوري داخل الملاذات الآمنة.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **378/378 اختباراً ناجحاً** (تغطي ميزانية شرائح الظلال، ونبض التعتيم القرمزي، وتنقية `NaN`).

### أولويات الدورة 77 (الساعة القادمة)
- [ ] تطوير `soundEngine.ts` بدالة محصّنة (`computeWaterfallRoarAttenuation`) لحساب توهين هدير الشلال وتصفية الترددات العالية عند الاقتراب منه أو المرور خلف ستاره المائي.
- [ ] تطوير `questSystem.ts` بدالة محصّنة (`computeBiomeDiscoveryReward`) لمنح مكافأة الاستكشاف وملخص التقدم ولافتة عربية عند دخول كل بيئة من بيئات أمانار السبع لأول مرة.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **383/383 اختبار ناجح**).

---

## الدورة 77 — 2027-01-02 (18:04 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **توهين هدير الشلال وكتم الصوت خلف الستار المائي (`src/game/soundEngine.ts`):**
  - تصدير دالة `computeWaterfallRoarAttenuation(distanceMeters, behindCurtain, maxHearingRange)` المحصّنة ضد `NaN` لحساب انحدار صوت الشلال (`roarGain: 0–0.92`) وهدير الترددات المنخفضة (`rumbleGain: 0–0.75`)، مع خفض حاد لمرشح الترددات العالية (`380–950 Hz`) عند الوقوف داخل المغارة خلف الستار المائي.
- **مكافآت اكتشاف بيئات الأطلس السبع (`src/game/questSystem.ts`):**
  - تصدير دالة `computeBiomeDiscoveryReward(biomeId, discoveredBiomes)` المحصّنة ضد التكرار والمعرّفات المجهولة لمنح نقاط خبرة استكشاف (`+150` للأقاليم الخارجية و`+250` للأعماق ومكافأة إتمام `+300` عند `7/7`) ولافتة اكتشاف عربية فورية.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **383/383 اختباراً ناجحاً** (تغطي توهين هدير الشلال، ومكافآت اكتشاف البيئات السبع، وتنقية القيم الشاذة).

### أولويات الدورة 78 (الساعة القادمة)
- [ ] تطوير `survivalLogic.ts` بدالة محصّنة (`computeStaminaExhaustionRecovery`) لضبط زمن تأخير استعادة التحمل وتنفس أيّور بعد استنفاد الركض أو الخوض في الثلج العميق أو الراحة قرب الموقد.
- [ ] تطوير `terrainMath.ts` بدالة محصّنة (`computeStreamCrossingDepth`) لحساب عمق الخوض في الجداول الجبلية وقوة دفع التيار وخطر انزلاق الصخور المبللة.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **388/388 اختبار ناجح**).

---

## الدورة 78 — 2027-01-02 (19:56 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **تأخير وتعافي إرهاق التحمل (`src/game/survivalLogic.ts`):**
  - تصدير دالة `computeStaminaExhaustionRecovery(staminaPct, nearHearth, inDeepSnow)` المحصّنة ضد `NaN` لضبط سرعة استعادة التحمل (`6.5–28.0 / ث`) وزمن تأخير التنفس (`0.4–2.6 ث`) مع رسائل حالة عربية فورية عند الإرهاق الكامل أو الخوض في الثلج أو الاستراحة قرب الموقد.
- **عمق وقوة تيار الجداول الجبلية (`src/game/terrainMath.ts`):**
  - تصدير دالة `computeStreamCrossingDepth(distFromChannelCenter, channelHalfWidth, stormFlowFactor)` المحصّنة ضد `NaN` لحساب عمق الخوض (`0–1.35 م`)، وقوة دفع التيار (`0–42 N`)، وإبطاء الحركة (`0.52–1.0x`)، وخطر الانزلاق على الصخور المبللة (`0–0.85`) مع تضاعف التدفق أثناء العواصف المطرية.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **388/388 اختباراً ناجحاً** (تغطي تعافي إرهاق التحمل، وعمق وتيار الجداول الجبلية، وتنقية `NaN`).

### أولويات الدورة 79 (الساعة القادمة)
- [ ] تطوير `worldLandmarks.ts` بدالة محصّنة (`computeLanternPostBeaconRange`) لحساب مدى رؤية مصابيح درب القصبة وهالتها المخترقة للضباب في الليل والغيم.
- [ ] تطوير `creatureAI.ts` بدالة محصّنة (`computeStalkerLineOfSightMemory`) لإسقاط ثقة المخلوق المتربّص تدريجياً عند انقطاع خط الرؤية خلف الصخور أو جذوع الأرز أو أسوار القصبة.
- [ ] إضافة 5 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` (هدف **393/393 اختبار ناجح**).

---

## الدورة 79 — 2027-01-02 (20:03 UTC)

### القفزة التطويرية الطموحة المُنفّذة (3 ملفات كود واختبارات + سجل التطوير)
- **مدى رؤية مصابيح درب القصبة في الضباب (`src/game/worldLandmarks.ts`):**
  - تصدير دالة `computeLanternPostBeaconRange(fogDensity, darkness, isLit)` المحصّنة ضد `NaN` لحساب مدى رؤية المصابيح (`18–85 م`) وتوسيع هالة التشتت الدافئة في الضباب الكثيف (`haloRadiusMeters: 1.6–6.2 م`) مع شدة توهج ليلية واقعية (`0.25–1.25`).
- **تلاشي ذاكرة خط الرؤية للمخلوق المتربّص (`src/game/creatureAI.ts`):**
  - تصدير دالة `computeStalkerLineOfSightMemory(secondsOutOfSight, hasDirectSight, playerStealthFactor)` المحصّنة ضد `NaN` لإسقاط ثقة المخلوق تدريجياً من `locked` إلى `searching` ثم `lost` عند انقطاع خط الرؤية خلف الصخور أو الأشجار، مع تسارع التلاشي عند تسلل أيّور.
- **اختبارات الوحدة (`src/game/logic.test.ts`):**
  - إضافة 5 اختبارات حتمية جديدة ترفع المجموع إلى **393/393 اختباراً ناجحاً** (تغطي هالة مصابيح القصبة في الضباب، وذاكرة خط الرؤية للمخلوقات، وتنقية `NaN`).

### أولويات الدورة 80 (محطة الـ 80 دورة و+400 اختبار — الساعة القادمة)
- [ ] تطوير `worldBuilder.ts` بدالة محصّنة (`computeCedarCanopyWindSway`) لحساب تمايل أغصان أرز الأطلس وتساقط الإبر تحت هبات الرياح الجبلية.
- [ ] تطوير `engine.ts` بدالة محصّنة (`computeSafeZoneSanctuaryPulse`) لحساب هالة الأمان الدافئة وتهدئة التوتر عند عودة أيّور إلى موقد القصبة.
- [ ] إضافة 7 اختبارات وحدة حتمية جديدة في `src/game/logic.test.ts` لبلوغ **400/400 اختبار ناجح** في محطة الـ 80 دورة!
