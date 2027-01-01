import React, { useState } from 'react';
import { recommendGraphicsQuality } from '../game/graphicsConfig';
import { ASSET_REGISTER } from '../game/materials';
import {
  CHIME_SOLUTION,
  MIRROR_SOLUTION,
  SLUICE_SOLUTION,
  TIFINAGH_GLYPHS,
  computeMirrorBeamAlignmentScore,
  computeTifinaghResonanceHint,
  computePuzzleProgressPercent,
  getPuzzleClueHint,
  WORLD_CLUES,
} from '../game/puzzleLogic';
import {
  canCraftRecipe,
  computeExpeditionCompletion,
  computeNextExpeditionMilestone,
  computeRegionalCompletionBadge,
  CRAFT_RECIPES,
  evaluateQuests,
  findNearestUnsolvedPuzzle,
  summarizePuzzleProgress,
  SECRET_SHRINES,
  TRAIL_BRAZIERS,
} from '../game/questSystem';
import { computeSanctuaryRecoveryBonus } from '../game/survivalLogic';
import { BIOME_CATALOG, SAFE_HEARTHS } from '../game/terrainMath';
import {
  DialogueNode,
  EQUIPMENT_CATALOG,
  GameOutcome,
  GameSettings,
  HudSnapshot,
  InventoryItem,
  PuzzleId,
  PuzzleProgress,
  StoryFlags,
} from '../game/types';

/* -------------------------------------------------------------------------- */
/* DIALOGUE MODAL (تسليت، أكسل، إدير، الحارس العتيق)                           */
/* -------------------------------------------------------------------------- */
export const DialogueModal: React.FC<{
  node: DialogueNode;
  onChoose: (choiceIdx: number) => void;
  onClose: () => void;
}> = ({ node, onChoose, onClose }) => (
  <div dir="rtl" role="dialog" aria-modal="true" aria-label={node.speaker} className="fixed inset-0 z-30 flex items-end justify-center p-6 md:p-10 bg-black/45">
    <div className="w-full max-w-2xl bg-[#13161b] border border-[#c9954c]/55 p-6 shadow-2xl text-right">
      <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#f4ecdf]">{node.speaker}</h2>
          <p className="text-xs text-[#c9954c] mt-0.5">{node.role}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-[#a59b8b] hover:text-white px-2 py-1 cursor-pointer"
        >
          إغلاق [Esc]
        </button>
      </div>

      <p className="mt-4 text-sm md:text-base text-[#e6dfd2] leading-relaxed">{node.text}</p>

      {node.culturalNote && (
        <p className="mt-3 text-[11px] text-[#958d81]">{node.culturalNote}</p>
      )}

      <div className="mt-5 flex flex-col gap-2">
        {node.choices.map((ch, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onChoose(idx)}
            className="w-full text-right px-4 py-2.5 bg-[#1b2028] hover:bg-[#272e39] border border-[#c9954c]/30 hover:border-[#e3a857] text-sm text-[#f4ecdf] transition-colors cursor-pointer"
          >
            {ch.label}
          </button>
        ))}
      </div>
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/* PUZZLE MODAL (جميع ألغاز العالم المتّصل)                                     */
/* -------------------------------------------------------------------------- */
export const PuzzleModal: React.FC<{
  puzzleId: PuzzleId;
  puzzles: PuzzleProgress;
  onUpdateMirrors: (idx: number) => void;
  onUpdateSluices: (idx: number) => void;
  onPressChime: (noteIdx: number) => void;
  onListenWind: () => void;
  onCycleTifinagh: (slotIdx: number) => void;
  onSolveVillageDoor: () => void;
  onActivateFinalSeal: () => void;
  onClose: () => void;
}> = ({
  puzzleId,
  puzzles,
  onUpdateMirrors,
  onUpdateSluices,
  onPressChime,
  onListenWind,
  onCycleTifinagh,
  onSolveVillageDoor,
  onActivateFinalSeal,
  onClose,
}) => {
  const dirLabels = ['الشمال', 'الشرق', 'الجنوب', 'الغرب'];
  const flowLabels = ['مغلق', 'خفيف', 'متوسّط', 'غزير'];
  const solved = puzzles.solved[puzzleId];

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="نافذة اللغز"
      className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-black/60"
    >
      <div className="w-full max-w-xl bg-[#13161b] border border-[#c9954c]/60 p-6 shadow-2xl text-right">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f4ecdf]">
              {puzzleId === 'cave_tifinagh_lock' && 'قفل بوابة التيفيناغ العتيق'}
              {puzzleId === 'forest_light_mirrors' && 'عواكس الضوء في غابة الأرز'}
              {puzzleId === 'valley_water_sluices' && 'بوابات قنوات الشلال'}
              {puzzleId === 'snow_sound_chimes' && 'أجراس الرياح الجبلية'}
              {puzzleId === 'village_hidden_door' && 'مزلاج باب المخزن الخفي'}
              {puzzleId === 'city_amanar_seal' && 'ختم إسطرلاب أمانار'}
            </h2>
            <p className="text-xs text-[#b5aa99] mt-0.5">
              {solved ? 'تمّ فتح الآلية بنجاح' : 'استعن بالأدلة المنتشرة في العالم أو جرّب ضبط الآلية.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-[#a59b8b] hover:text-white px-2 py-1 cursor-pointer"
          >
            إغلاق [Esc]
          </button>
        </div>

        {/* 1. قفل رموز التيفيناغ */}
        {puzzleId === 'cave_tifinagh_lock' && (
          <div className="mt-5">
            <p className="text-sm text-[#d8d0c2] mb-4 leading-relaxed">
              أدِر الأقراص الحجرية الأربعة لتشكيل الاسم الوارد في رسالة عائلة أيور بحروف التيفيناغ
              الأصلية (<span className="text-[#e3a857]">ⴰ · ⵎ · ⵏ · ⵔ</span>).
            </p>
            <div className="grid grid-cols-4 gap-3" dir="ltr">
              {puzzles.tifinaghSlots.map((glyphIdx, slot) => {
                const g = TIFINAGH_GLYPHS[glyphIdx];
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => onCycleTifinagh(slot)}
                    className="py-5 bg-[#1b2028] hover:bg-[#262d38] border border-[#c9954c]/50 flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <span className="text-4xl text-[#f0bc68]">{g.char}</span>
                    <span className="text-[11px] text-[#b4aa9a]">{g.name}</span>
                  </button>
                );
              })}
            </div>
            {(() => {
              const res = computeTifinaghResonanceHint(puzzles.tifinaghSlots);
              return (
                <div className="mt-4 px-3 py-2 bg-[#181c23] border border-[#c9954c]/30 text-xs">
                  <div className="flex items-center justify-between text-[#e6ae57] font-medium">
                    <span>رنين القفل الحجري: {res.hintText}</span>
                    <span>{res.matchedSlots}/{res.totalSlots}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 bg-[#0e1116] overflow-hidden">
                    <div
                      className="h-full bg-[#e6ae57] transition-all duration-300"
                      style={{ width: `${Math.round(res.resonanceRatio * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* 2. عواكس الضوء والظل */}
        {puzzleId === 'forest_light_mirrors' && (
          <div className="mt-5">
            <p className="text-sm text-[#d8d0c2] mb-4 leading-relaxed">
              أدِر كلّ قاعدة عاكس برونزي لتركيز ضوء الغسق نحو الموشور المركزي. (الدليل: الشرق، الجنوب،
              الشمال — التوجيه المطلوب:{' '}
              {MIRROR_SOLUTION.map((d) => dirLabels[d]).join(' · ')}).
            </p>
            <div className="grid grid-cols-3 gap-3">
              {puzzles.mirrors.map((dir, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onUpdateMirrors(i)}
                  className="p-4 bg-[#1b2028] hover:bg-[#262d38] border border-[#c9954c]/45 text-center cursor-pointer"
                >
                  <div className="text-xs text-[#a59b8b]">المرآة {i + 1}</div>
                  <div className="font-display text-lg font-bold text-[#f0bc68] mt-1">{dirLabels[dir]}</div>
                  <div className="text-[11px] text-[#9e9688] mt-1">انقر للتدوير</div>
                </button>
              ))}
            </div>
            {(() => {
              const align = computeMirrorBeamAlignmentScore(puzzles.mirrors);
              return (
                <div className="mt-3 px-3.5 py-2.5 bg-[#12161d]/80 border border-[#c9954c]/30 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[#e8decb]">{align.statusLabel}</span>
                  <span className="font-bold text-[#f0bc68] shrink-0">
                    {align.scorePercent}% · ({align.alignedCount}/{align.totalMirrors})
                  </span>
                </div>
              );
            })()}
          </div>
        )}

        {/* 3. قنوات تدفّق المياه */}
        {puzzleId === 'valley_water_sluices' && (
          <div className="mt-5">
            <p className="text-sm text-[#d8d0c2] mb-4 leading-relaxed">
              وازِن صمّامات القناة الحجرية الثلاثة القادمة من صهريج الشلال لرفع ثقل الكهف الموازن.
              (لوح البنّاء: الغربية متوسّط، الوسطى غزير، الشرقية خفيف).
            </p>
            <div className="grid grid-cols-3 gap-3">
              {puzzles.sluices.map((lvl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onUpdateSluices(i)}
                  className="p-4 bg-[#1b2028] hover:bg-[#262d38] border border-[#5ba3bc]/50 text-center cursor-pointer"
                >
                  <div className="text-xs text-[#9cb8c4]">
                    {i === 0 ? 'البوابة الغربية' : i === 1 ? 'البوابة الوسطى' : 'البوابة الشرقية'}
                  </div>
                  <div className="text-base font-semibold text-[#8ed8f0] mt-1">
                    {flowLabels[lvl]}
                  </div>
                  <div className="mt-2 h-2 bg-[#0e141a] overflow-hidden">
                    <div
                      className="h-full bg-[#4da8c9]"
                      style={{ width: `${(lvl / 3) * 100}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-3 text-xs text-[#99a3ad]">
              ضغط التدفّق المطلوب: {SLUICE_SOLUTION.map((s) => flowLabels[s]).join(' / ')}
            </div>
          </div>
        )}

        {/* 4. أجراس الرياح الصوتية */}
        {puzzleId === 'snow_sound_chimes' && (
          <div className="mt-5">
            <p className="text-sm text-[#d8d0c2] mb-3 leading-relaxed">
              اطرق أحجار البرونز الجبلية الأربعة بالتتابع الذي تحمله رياح القمم (3 — 1 — 4 — 2).
            </p>
            <button
              type="button"
              onClick={onListenWind}
              className="mb-4 px-3 py-1.5 text-xs bg-[#1e242d] hover:bg-[#2a3340] border border-[#c9954c]/40 text-[#e8c689] cursor-pointer"
            >
              الاستماع إلى نغمة الرياح
            </button>
            <div className="grid grid-cols-4 gap-3">
              {['الحجر المنخفض (1)', 'الحجر المتوسّط (2)', 'الحجر العالي (3)', 'حجر القمّة (4)'].map(
                (label, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onPressChime(idx)}
                    className="py-4 px-2 bg-[#1b2028] hover:bg-[#28313d] border border-[#c9954c]/45 text-xs font-medium text-[#f2eadc] cursor-pointer"
                  >
                    {label}
                  </button>
                )
              )}
            </div>
            <div className="mt-3 text-xs text-[#b5aa99]">
              الطرقات الأخيرة:{' '}
              <span className="font-mono-num" dir="ltr">
                {puzzles.chimeInput.slice(-CHIME_SOLUTION.length).map((n) => n + 1).join(' - ') ||
                  'لا يوجد'}
              </span>
            </div>
          </div>
        )}

        {/* 5. باب المخزن الخفي */}
        {puzzleId === 'village_hidden_door' && (
          <div className="mt-5">
            <p className="text-sm text-[#d8d0c2] mb-4 leading-relaxed">
              باب مخزن مؤطّر بخشب الأرز ومُوصَد بذراع ثقل نحاسية. حرّر المزلاج للوصول إلى مؤن
              الطوارئ المحفوظة بالداخل.
            </p>
            <button
              type="button"
              onClick={onSolveVillageDoor}
              className="px-5 py-2.5 bg-[#d7a154] hover:bg-[#e4b36b] text-[#110f0c] text-sm font-bold cursor-pointer"
            >
              تحرير مزلاج الثقل الموازن
            </button>
          </div>
        )}

        {/* 6. ختم إسطرلاب أمانار النهائي */}
        {puzzleId === 'city_amanar_seal' && (
          <div className="mt-5">
            <p className="text-sm text-[#d8d0c2] mb-3 leading-relaxed">
              يدمدم الإسطرلاب الجوفي العملاق بطاقة صدع الجبل. القنوات النشطة:{' '}
              <span className="font-mono-num text-[#f0bc68]" dir="ltr">
                {puzzles.cityConduits.filter(Boolean).length} / 3
              </span>
            </p>
            {puzzles.cityConduits.every(Boolean) ? (
              <button
                type="button"
                onClick={onActivateFinalSeal}
                className="px-5 py-3 bg-[#d7a154] hover:bg-[#e7b56e] text-[#110f0c] text-sm font-bold cursor-pointer"
              >
                توجيه التميمة وإحكام ختم أمانار
              </button>
            ) : (
              <p className="text-xs text-[#c7865e] leading-relaxed">
                نشّط قنوات الختم الجوفية الثلاث المحيطة برواق إغرم ن زيك أولاً. استعمل النبضة الدفاعية
                [F] لشلّ المتحوّل العتيق إذا اقترب منك.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* INVENTORY, EQUIPMENT & FIELD CRAFTING PANEL (I)                            */
/* -------------------------------------------------------------------------- */
export const InventoryModal: React.FC<{
  inventory: InventoryItem[];
  onUseItem: (id: string) => void;
  onCraft: (recipeId: string) => void;
  onClose: () => void;
}> = ({ inventory, onUseItem, onCraft, onClose }) => {
  const [tab, setTab] = useState<'supplies' | 'crafting'>('supplies');

  const getQty = (itemId: string) => inventory.find((i) => i.id === itemId)?.quantity ?? 0;

  return (
    <div dir="rtl" role="dialog" aria-modal="true" aria-label="حقيبة الإمدادات والتصنيع الميداني" className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-black/65">
      <div className="w-full max-w-3xl max-h-[84vh] bg-[#13161b] border border-[#c9954c]/55 p-6 flex flex-col shadow-2xl text-right">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f4ecdf]">حقيبة الرحلة والتصنيع الميداني</h2>
            <p className="text-xs text-[#a59b8b]">مؤن البقاء، الأدوات الجبلية، وتحضير العلاجات والبطاريات</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-[#c5baaa] hover:text-white px-3 py-1.5 bg-[#1e232c] cursor-pointer"
          >
            إغلاق [I / Esc]
          </button>
        </div>

        {/* Clean Tab Bar */}
        <div className="mt-3 flex items-center gap-2 border-b border-white/10 pb-2">
          <button
            type="button"
            onClick={() => setTab('supplies')}
            className={`px-4 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              tab === 'supplies'
                ? 'bg-[#251f17] border-[#d7a154] text-[#f5e7cb]'
                : 'bg-[#181c23] border-white/10 text-[#b0a696] hover:text-[#f2ece0]'
            }`}
          >
            المؤن والأدوات ({inventory.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('crafting')}
            className={`px-4 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              tab === 'crafting'
                ? 'bg-[#251f17] border-[#d7a154] text-[#f5e7cb]'
                : 'bg-[#181c23] border-white/10 text-[#b0a696] hover:text-[#f2ece0]'
            }`}
          >
            التصنيع الميداني ({CRAFT_RECIPES.length})
          </button>
        </div>

        {tab === 'supplies' ? (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto amanar-scroll pl-1">
            <div>
              <h3 className="text-xs font-bold text-[#d6a051] mb-3">المؤن والمواد الخام</h3>
              <div className="space-y-2.5">
                {inventory.map((item) => {
                  const usable = item.category === 'resource' && Boolean(item.effectText);
                  return (
                    <div
                      key={item.id}
                      className="p-3 bg-[#191d24] border border-white/10 flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#f2ece0]">{item.name}</span>
                        <span className="font-mono-num text-xs text-[#d6a051]" dir="ltr">×{item.quantity}</span>
                      </div>
                      <p className="text-xs text-[#b3a99a] leading-relaxed">{item.description}</p>
                      {usable ? (
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[11px] text-[#8dc2a8]">{item.effectText}</span>
                          <button
                            type="button"
                            onClick={() => onUseItem(item.id)}
                            className="px-3 py-1 bg-[#d7a154] hover:bg-[#e5b36a] text-[#110f0c] text-xs font-bold cursor-pointer"
                          >
                            استعمال
                          </button>
                        </div>
                      ) : item.category === 'resource' ? (
                        <div className="text-[11px] text-[#c7aa78] pt-0.5">
                          مكوّن خام — يُستخدم في تبويب «التصنيع الميداني»
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#d6a051] mb-3">الأدوات الميدانية (المفاتيح 1–6)</h3>
              <div className="space-y-2.5">
                {EQUIPMENT_CATALOG.map((eq) => (
                  <div key={eq.id} className="p-3 bg-[#191d24] border border-white/10">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#f2ece0]">{eq.name}</span>
                      <span className="font-mono-num text-[11px] text-[#c9954c]">مفتاح {eq.keyHint}</span>
                    </div>
                    <div className="text-[11px] text-[#d6a051] mt-0.5">{eq.shortRole}</div>
                    <p className="text-xs text-[#ada496] mt-1 leading-relaxed">{eq.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3 overflow-y-auto amanar-scroll pl-1">
            <p className="text-xs text-[#b5aa99]">
              اجمع «زعتر الأطلس البري» و«راتنج الأرز العتيق» و«شظايا المرو» من صناديق البعثة في الجبال لتحضير مؤن البقاء أثناء الاستكشاف.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {CRAFT_RECIPES.map((recipe) => {
                const craftable = canCraftRecipe(inventory, recipe.id);
                return (
                  <div
                    key={recipe.id}
                    className={`p-4 border flex flex-col justify-between gap-3 ${
                      craftable
                        ? 'bg-[#1a1f26] border-[#c9954c]/55'
                        : 'bg-[#161a20] border-white/10'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-[#f4ecdf]">{recipe.name}</div>
                      <div className="text-[11px] text-[#8dc2a8] mt-0.5">{recipe.output.effectText}</div>
                      <p className="text-xs text-[#b2a898] mt-2 leading-relaxed">{recipe.description}</p>

                      <div className="mt-3 pt-2.5 border-t border-white/10 space-y-1">
                        <div className="text-[10px] font-semibold text-[#d6a051]">المكوّنات المطلوبة:</div>
                        {recipe.ingredients.map((ing) => {
                          const held = getQty(ing.itemId);
                          const enough = held >= ing.count;
                          return (
                            <div
                              key={ing.itemId}
                              className="flex items-center justify-between text-xs"
                            >
                              <span className={enough ? 'text-[#e5ddcf]' : 'text-[#8e8579]'}>
                                {ing.label}
                              </span>
                              <span
                                className={`font-mono-num ${enough ? 'text-[#8ec9a3]' : 'text-[#cf6c5d]'}`}
                                dir="ltr"
                              >
                                {held}/{ing.count}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!craftable}
                      onClick={() => onCraft(recipe.id)}
                      className={`w-full py-2 text-xs font-bold transition-colors ${
                        craftable
                          ? 'bg-[#d7a154] hover:bg-[#e5b36a] text-[#110f0c] cursor-pointer'
                          : 'bg-[#20242c] text-[#6d675d] cursor-not-allowed'
                      }`}
                    >
                      {craftable ? `تصنيع ${recipe.name}` : 'المكوّنات غير كافية'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* BESTIARY DATA (5 ORIGINAL MIDDLE ATLAS CREATURES)                          */
/* -------------------------------------------------------------------------- */
const BESTIARY_ENTRIES = [
  {
    id: 'forest_guardian',
    name: 'حارس الغابة',
    biome: 'غابة الأرز الكثيفة',
    threat: 'خطر متوسّط · حسّاس للركض',
    behavior: 'مخلوق خشبيّ مقوّس ذو قرون أرز متشابكة يحرس عواكس الضوء. يتعقّب صوت الخطوات السريعة لكنه بطيء الاستدارة.',
    tactic: 'تسلّل بالضغط على [C] بين جذوع الأرز، أو أطلق النبضة الدفاعية [F] لشلّه لخمس ثوانٍ.',
  },
  {
    id: 'cave_dweller',
    name: 'ساكن الكهف',
    biome: 'الكهوف الجوفية العميقة',
    threat: 'خطر مرتفع · صيّاد بالسمع',
    behavior: 'كائن منحنيّ ذو عينين متوهجتين يطارد أيّ مصدر ضجيج في الأنفاق الحجرية المظلمة.',
    tactic: 'تجنّب الركض في الممرات الضيقة واحفظ شحنة النبضة الدفاعية [F] قبل فتح بوابة التيفيناغ.',
  },
  {
    id: 'fog_shadow',
    name: 'ظل الضباب',
    biome: 'إقليم الضباب الغامض',
    threat: 'خطر نفسي · يُضاعف الرهبة',
    behavior: 'طيف رماديّ متموّج يندفع عبر الأبواغ الخانقة ويُسرّع هبوط الهدوء النفسي إذا لم تُواجهه بالضوء.',
    tactic: 'ارتدِ قناع الضباب [3] ووجّه شعاع كشاف الإشارة [5] نحوه لإضعافه وإجباره على التراجع.',
  },
  {
    id: 'snow_stalker',
    name: 'مطارد الثلوج',
    biome: 'القمم الثلجية الشاهقة',
    threat: 'خطر مرتفع · كمين ثلجي سريع',
    behavior: 'ذئب جبليّ ذو قرون جليدية وفراء صقيعي يجوب المنحدرات البيضاء قرب أجراس الرياح ومرصد القمم، وينقضّ بسرعة خاطفة عند الاقتراب.',
    tactic: 'أشعل موقد مرتفع الثلج لتأمين نقطة دفء، وارتدِ التميمة الواقية [6]، واستعمل النبضة [F] فور انقضاضه.',
  },
  {
    id: 'ancient_mutant',
    name: 'المتحوّل العتيق',
    biome: 'مدينة أمانار المدفونة',
    threat: 'خطر أقصى · حارس الإسطرلاب',
    behavior: 'كيان حجري-نحاسي ضخم متشبع بطاقة صدع أمانار، يجوب القاعات الجوفية حول قنوات الختم الثلاث.',
    tactic: 'استدرجه بعيداً عن القنوات، شُلّه بالنبضة الدفاعية [F]، ثم فعّل قنوات الإسطرلاب بسرعة.',
  },
];

/* -------------------------------------------------------------------------- */
/* JOURNAL, INTERACTIVE WORLD MAP, QUESTS & BESTIARY (J)                      */
/* -------------------------------------------------------------------------- */
export const JournalModal: React.FC<{
  story: StoryFlags;
  puzzles: PuzzleProgress;
  hud: HudSnapshot;
  onFastTravelHearth: (x: number, z: number, name: string) => void;
  onClose: () => void;
}> = ({ story, puzzles, hud, onFastTravelHearth, onClose }) => {
  const [tab, setTab] = useState<'map' | 'quests' | 'clues' | 'bestiary'>('map');
  const quests = evaluateQuests(story, puzzles);
  const nearestPuzzle = findNearestUnsolvedPuzzle(hud.playerX, hud.playerZ, puzzles);
  const nextMilestone = computeNextExpeditionMilestone(hud.playerX, hud.playerZ, story, puzzles);
  const puzzleSummary = summarizePuzzleProgress(puzzles);
  const puzzleOverview = computePuzzleProgressPercent(puzzles);
  const sanctuaryNetwork = computeSanctuaryRecoveryBonus(true, hud.braziersLit, 0);
  const expeditionCompletion = computeExpeditionCompletion({
    sealsSolved: hud.sealsSolved,
    sealsTotal: hud.sealsTotal,
    cluesFound: hud.cluesFound,
    cluesTotal: hud.cluesTotal,
    shrinesFound: hud.shrinesFound,
    shrinesTotal: hud.shrinesTotal,
    braziersLit: hud.braziersLit,
    braziersTotal: hud.braziersTotal,
    chestsOpened: hud.chestsOpened,
    chestsTotal: hud.chestsTotal,
    regionsVisited: hud.regionsVisited,
    regionsTotal: 7,
  });
  const allExplorationBadges = [
    'فاتح الأختام',
    'كاشف المزارات',
    'حارس المواقد',
    'حافظ الحكايا',
    'رحّالة الأطلس',
  ] as const;

  // Map [-102..102] world X/Z -> SVG [24..376] x [20..300]
  const mapX = (wx: number) => 200 + (wx / 96) * 165;
  const mapY = (wz: number) => 160 + (wz / 98) * 132;

  return (
    <div dir="rtl" role="dialog" aria-modal="true" aria-label="مذكرة الاستكشاف والمهام" className="fixed inset-0 z-30 flex items-center justify-center p-4 md:p-6 bg-black/68">
      <div className="w-full max-w-5xl max-h-[86vh] bg-[#13161b] border border-[#c9954c]/55 p-5 md:p-6 flex flex-col shadow-2xl text-right">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f4ecdf]">دفتر أيور وخريطة الأطلس المتوسط</h2>
            <p className="text-xs text-[#a59b8b]">
              الخريطة التفاعلية، المهام الرئيسية والجانبية، الشواهد المكتشفة، ودليل مخلوقات الجبل
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-[#c5baaa] hover:text-white px-3 py-1.5 bg-[#1e232c] cursor-pointer"
          >
            إغلاق [J / Esc]
          </button>
        </div>

        {/* 4-Tab Navigation */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-b border-white/10 pb-2.5">
          {[
            { id: 'map' as const, label: 'خريطة العالم' },
            { id: 'quests' as const, label: `المهام (${quests.filter((q) => q.completed).length}/${quests.length})` },
            { id: 'clues' as const, label: `الشواهد (${story.foundClues.length}/${WORLD_CLUES.length})` },
            { id: 'bestiary' as const, label: `المخلوقات (${BESTIARY_ENTRIES.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[#251f17] border-[#d7a154] text-[#f5e7cb]'
                  : 'bg-[#181c23] border-white/10 text-[#b0a696] hover:text-[#f2ece0]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: INTERACTIVE MIDDLE ATLAS WORLD MAP */}
        {tab === 'map' && (
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 overflow-y-auto amanar-scroll pl-1">
            <div className="lg:col-span-7 bg-[#0d1117] border border-[#c9954c]/30 p-3 flex flex-col">
              <div className="flex items-center justify-between text-[11px] text-[#b9ae9c] mb-2">
                <span>الأقاليم المتّصلة السبعة · انقر أي موقد دافئ للانتقال السريع</span>
                <span className="font-mono-num text-[#d7a154]" dir="ltr">
                  ({Math.round(hud.playerX)}, {Math.round(hud.playerZ)})
                </span>
              </div>

              <svg
                viewBox="0 0 400 320"
                className="w-full h-auto bg-[#0a0e13] border border-white/10"
                aria-label="خريطة أقاليم الأطلس المتوسط التفاعلية"
              >
                {/* Topographic contour rings */}
                <ellipse cx="200" cy="160" rx="175" ry="138" fill="none" stroke="#c9954c" strokeOpacity="0.12" strokeDasharray="3 4" />
                <ellipse cx="200" cy="160" rx="125" ry="96" fill="none" stroke="#c9954c" strokeOpacity="0.1" />
                <ellipse cx="200" cy="160" rx="68" ry="52" fill="none" stroke="#c9954c" strokeOpacity="0.09" />

                {/* Alpine Lake & Waterfall Water Body */}
                <ellipse cx={mapX(48)} cy={mapY(27)} rx="24" ry="15" fill="#1b4d63" fillOpacity="0.65" stroke="#5aa9c7" strokeOpacity="0.55" />
                <path
                  d={`M ${mapX(50)} ${mapY(4)} Q ${mapX(51)} ${mapY(14)} ${mapX(48)} ${mapY(22)}`}
                  fill="none"
                  stroke="#5bb6d6"
                  strokeWidth="2.4"
                  strokeOpacity="0.7"
                />

                {/* Interconnecting Mountain Trails */}
                <g stroke="#b89865" strokeOpacity="0.34" strokeWidth="1.6" strokeDasharray="4 3" fill="none">
                  <line x1={mapX(0)} y1={mapY(34)} x2={mapX(-48)} y2={mapY(12)} />
                  <line x1={mapX(0)} y1={mapY(34)} x2={mapX(48)} y2={mapY(12)} />
                  <line x1={mapX(0)} y1={mapY(34)} x2={mapX(0)} y2={mapY(-34)} />
                  <line x1={mapX(-48)} y1={mapY(12)} x2={mapX(-42)} y2={mapY(-44)} />
                  <line x1={mapX(48)} y1={mapY(12)} x2={mapX(46)} y2={mapY(-42)} />
                  <line x1={mapX(0)} y1={mapY(-34)} x2={mapX(0)} y2={mapY(-86)} />
                </g>

                {/* Biome Regions */}
                {Object.values(BIOME_CATALOG).map((b) => {
                  const visited = story.visitedBiomes.includes(b.id);
                  const current = hud.biome === b.id;
                  const cx = mapX(b.centerX);
                  const cy = mapY(b.centerZ);
                  return (
                    <g key={b.id}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={current ? 24 : 20}
                        fill={current ? '#c9954c' : visited ? '#2d3744' : '#161b22'}
                        fillOpacity={current ? 0.24 : 0.45}
                        stroke={current ? '#e6b15c' : visited ? '#7b8a99' : '#3a424d'}
                        strokeWidth={current ? 1.5 : 1}
                      />
                      <text
                        x={cx}
                        y={cy + 20}
                        textAnchor="middle"
                        fill={current ? '#f8e6c2' : visited ? '#dcd5c7' : '#858077'}
                        stroke="#0a0e13"
                        strokeWidth="2.6"
                        paintOrder="stroke"
                        fontSize="8.5"
                        fontWeight={current ? '700' : '500'}
                      >
                        {b.amazighName}
                      </text>
                    </g>
                  );
                })}

                {/* Secret Ancient Shrines */}
                {SECRET_SHRINES.map((sh) => {
                  const found = story.discoveredShrines.includes(sh.id);
                  const sx = mapX(sh.x);
                  const sy = mapY(sh.z);
                  return (
                    <g key={sh.id}>
                      <polygon
                        points={`${sx},${sy - 5.5} ${sx + 5},${sy} ${sx},${sy + 5.5} ${sx - 5},${sy}`}
                        fill={found ? '#e6b355' : '#262b36'}
                        stroke={found ? '#fff0cc' : '#8c7a5b'}
                        strokeWidth="1.2"
                      />
                      {!found && (
                        <text x={sx} y={sy + 2.5} textAnchor="middle" fill="#c9b48d" fontSize="6.5" fontWeight="700">
                          ؟
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Interactive Trail Braziers */}
                {TRAIL_BRAZIERS.map((br) => {
                  const lit = story.litBraziers.includes(br.id);
                  return (
                    <circle
                      key={br.id}
                      cx={mapX(br.x)}
                      cy={mapY(br.z)}
                      r="3.2"
                      fill={lit ? '#ff9b3d' : '#1b2028'}
                      stroke={lit ? '#ffd38a' : '#736c61'}
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Safe Hearths */}
                {SAFE_HEARTHS.map((h) => (
                  <rect
                    key={h.id}
                    x={mapX(h.x) - 3.6}
                    y={mapY(h.z) - 3.6}
                    width="7.2"
                    height="7.2"
                    fill="#e88a35"
                    stroke="#fff0d1"
                    strokeWidth="0.9"
                  />
                ))}

                {/* Live Ayyur Position & Heading Arrow */}
                <g
                  transform={`translate(${mapX(hud.playerX)}, ${mapY(hud.playerZ)}) rotate(${(-hud.playerYaw * 180) / Math.PI + 180})`}
                >
                  <polygon points="0,-8 5.5,6 0,3 -5.5,6" fill="#ffffff" stroke="#11151b" strokeWidth="1" />
                </g>

                {/* North Compass Rose */}
                <text x="200" y="15" textAnchor="middle" fill="#d7a154" fontSize="10" fontWeight="700">
                  الشمال (المدينة العتيقة)
                </text>
                <text x="200" y="313" textAnchor="middle" fill="#8e8679" fontSize="9">
                  الجنوب (قرية تيزي ن إغرم)
                </text>
              </svg>

              {/* Map Legend */}
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-[#b4aa9a]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-white inline-block" /> موقع أيور
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#e88a35] inline-block" /> موقد آمن
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#e6b355] rotate-45 inline-block" /> مزار سري ({story.discoveredShrines.length}/{SECRET_SHRINES.length})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#ff9b3d] inline-block" /> موقد ممر ({story.litBraziers.length}/{TRAIL_BRAZIERS.length})
                </span>
              </div>
            </div>

            {/* Right Column: Nearest Puzzle Guidance, Fast Travel & Region Discovery */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              {nearestPuzzle && (
                <div className="p-3 bg-[#151c26] border border-[#c9954c]/45 text-right">
                  <div className="text-[10px] font-semibold text-[#d6a051] mb-1">
                    أقرب لغز غير محلول
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#f3eadc] font-semibold">
                    <span>{nearestPuzzle.title}</span>
                    <span className="font-mono-num text-[#8ee7ff] shrink-0">
                      {nearestPuzzle.directionLabel} · {nearestPuzzle.distanceMeters}م
                    </span>
                  </div>
                  <div className="text-[10px] text-[#afa596] mt-0.5">{nearestPuzzle.biomeTitle}</div>
                </div>
              )}
              <div>
                <h3 className="text-xs font-bold text-[#d6a051] mb-2">
                  الانتقال السريع إلى المواقد الآمنة
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SAFE_HEARTHS.map((h) => {
                    const locked = h.id === 'hearth_city_terrace' && !puzzles.caveGateOpen;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        disabled={locked}
                        onClick={() => onFastTravelHearth(h.x, h.z + 2.4, h.name)}
                        className={`px-3 py-2 text-right text-xs border transition-colors ${
                          locked
                            ? 'bg-[#14171c] border-white/5 text-[#666057] cursor-not-allowed'
                            : 'bg-[#1a2029] hover:bg-[#252e3a] border-[#c9954c]/35 text-[#efe7d8] cursor-pointer'
                        }`}
                      >
                        <div className="font-medium">{h.name}</div>
                        <div className="text-[10px] text-[#a59b8b]">
                          {locked ? 'افتح بوابة الكهف أولاً' : 'انتقال فوري إلى الموقد'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-[#d6a051] mb-2">
                  الأقاليم الجبلية ({story.visitedBiomes.length}/7 مُستكشفة)
                </h3>
                <div className="space-y-1.5">
                  {Object.values(BIOME_CATALOG).map((b) => {
                    const visited = story.visitedBiomes.includes(b.id);
                    return (
                      <div
                        key={b.id}
                        className="px-3 py-1.5 bg-[#191d24] border border-white/10 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#f0e8da]">{b.title}</span>
                          <span className="text-[#9e9688]"> · {b.amazighName}</span>
                        </div>
                        <span className={visited ? 'text-[#8ec9a3]' : 'text-[#7f786d]'}>
                          {visited ? 'مُستكشف' : 'غير مُستكشف'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: QUEST LOG (MAIN / SIDE / SECRET) */}
        {tab === 'quests' && (
          <div className="mt-4 space-y-5 overflow-y-auto amanar-scroll pl-1">
            <div className="p-3 bg-[#171d26] border border-[#72b5e8]/35 flex flex-wrap items-center justify-between gap-2">
              {nextMilestone ? (
                <>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-[#1d2d3e] text-[#8ec8f6] border border-[#72b5e8]/40">
                      أقرب هدف · {nextMilestone.kindLabel}
                    </span>
                    <span className="font-semibold text-[#f3eadc]">{nextMilestone.title}</span>
                  </div>
                  <div className="text-[11px] text-[#c8d8e8] flex items-center gap-2">
                    <span>الاتجاه: {nextMilestone.directionLabel}</span>
                    <span className="font-mono-num text-[#f0bc68]" dir="ltr">
                      {nextMilestone.distanceMeters}m
                    </span>
                  </div>
                </>
              ) : (
                <span className="text-xs font-semibold text-[#a5e1bb]">
                  اكتملت جميع معالم الأطلس المتوسط وألغازه وشواهده.
                </span>
              )}
            </div>

            <div className="p-3 bg-[#151a22] border border-[#c9954c]/30">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="text-xs font-bold text-[#d6a051]">
                  تقدّم ألغاز الأطلس · <span className="font-normal text-[#c5baaa]">{puzzleOverview.statusLabel}</span>
                </h3>
                <span className="font-mono-num text-xs text-[#f3eadc]" dir="ltr">
                  {puzzleSummary.solvedCount}/{puzzleSummary.totalCount} ({puzzleOverview.percent}%)
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                {puzzleSummary.items.map((item) => (
                  <div
                    key={item.id}
                    title={item.solved ? 'تم حل هذا اللغز' : getPuzzleClueHint(item.id)}
                    className={`px-2.5 py-1.5 border text-[11px] flex items-center justify-between gap-2 ${
                      item.solved
                        ? 'bg-[#16221b] border-[#5f9c76]/50 text-[#c9ecd5]'
                        : item.locked
                          ? 'bg-[#14171c] border-white/5 text-[#7c756a]'
                          : 'bg-[#1b2028] border-white/10 text-[#e7dfd1]'
                    }`}
                  >
                    <span className="truncate">{item.title}</span>
                    <span className="text-[10px] shrink-0">
                      {item.solved ? 'محلول' : item.locked ? 'مقفل' : 'متاح'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 bg-[#151a22] border border-[#f0bc68]/30">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-[#f0bc68]">
                  رتبة الاستكشاف والشارات · {expeditionCompletion.rankTitle}
                </h3>
                <span className="font-mono-num text-xs text-[#f3eadc]" dir="ltr">
                  {expeditionCompletion.percent}%
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {allExplorationBadges.map((badge) => {
                  const earned = expeditionCompletion.badges.includes(badge);
                  return (
                    <span
                      key={badge}
                      className={`px-2.5 py-1 text-[11px] border ${
                        earned
                          ? 'bg-[#f0bc68]/15 border-[#f0bc68]/45 text-[#f3cb82] font-semibold'
                          : 'bg-[#14171c] border-white/10 text-[#7d7569]'
                      }`}
                    >
                      {earned ? '✦' : '○'} {badge}
                    </span>
                  );
                })}
              </div>
              <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#c7bda9]">
                <span>
                  شبكة مواقد الدرب:{' '}
                  <strong className="font-mono-num text-[#f3cb82]">
                    {hud.braziersLit}/{hud.braziersTotal}
                  </strong>
                </span>
                <span>
                  نصف قطر الملاذ الدافئ:{' '}
                  <strong className="font-mono-num text-[#f3eadc]">
                    {sanctuaryNetwork.warmthRadiusMeters.toFixed(1)}م
                  </strong>
                  {' · '}
                  استعادة التحمّل{' '}
                  <strong className="font-mono-num text-[#9bd8b3]" dir="ltr">
                    +{Math.round((sanctuaryNetwork.staminaRecoveryMult - 1) * 100)}%
                  </strong>
                </span>
              </div>
            </div>
            {(
              [
                { cat: 'main', heading: 'المهام الرئيسية — رحلة ختم أمانار' },
                { cat: 'side', heading: 'المهام الجانبية — استكشاف الأطلس' },
                { cat: 'secret', heading: 'أسرار الجبل — طريق النهاية الحقيقية' },
              ] as const
            ).map((group) => {
              const items = quests.filter((q) => q.category === group.cat);
              return (
                <div key={group.cat}>
                  <h3 className="text-xs font-bold text-[#d6a051] mb-2.5">{group.heading}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {items.map((q) => {
                      const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
                      return (
                        <div
                          key={q.id}
                          className={`p-3.5 border ${
                            q.completed
                              ? 'bg-[#17211b] border-[#5f9c76]/55'
                              : 'bg-[#191d24] border-white/10'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-bold text-[#f4ecdf]">{q.title}</div>
                              <div className="text-[11px] text-[#b4a792] mt-0.5">{q.giver}</div>
                            </div>
                            <span
                              className={`text-xs font-mono-num font-semibold ${
                                q.completed ? 'text-[#8ec9a3]' : 'text-[#e3a857]'
                              }`}
                              dir="ltr"
                            >
                              {q.completed ? 'مكتمل' : `${q.progress}/${q.target}`}
                            </span>
                          </div>
                          <p className="text-xs text-[#c7beb0] mt-2 leading-relaxed">{q.description}</p>
                          <div className="mt-2.5 h-1.5 bg-[#0e1116] overflow-hidden">
                            <div
                              className={q.completed ? 'h-full bg-[#6cb886]' : 'h-full bg-[#d7a154]'}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="mt-2 text-[11px] text-[#9aa89f]">المكافأة: {q.rewardText}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: CLUES, LORE & CULTURAL ARCHIVE */}
        {tab === 'clues' && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto amanar-scroll pl-1">
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-[#d6a051]">
                النقوش ورسائل العائلة ({story.foundClues.length}/{WORLD_CLUES.length})
              </h3>
              {WORLD_CLUES.map((clue) => {
                const found = story.foundClues.includes(clue.id);
                return (
                  <div key={clue.id} className="p-3 bg-[#191d24] border border-white/10">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#f0e8da]">
                        {found ? clue.title : 'نقش غير مُكتشف بعد'}
                      </span>
                      <span className="text-[#9e9688]">{clue.biome}</span>
                    </div>
                    {found ? (
                      <>
                        <p className="text-xs text-[#c7beb0] mt-1.5 leading-relaxed">{clue.text}</p>
                        {clue.hintGlyph && (
                          <div className="text-xs text-[#e6ae57] mt-1 font-medium">{clue.hintGlyph}</div>
                        )}
                      </>
                    ) : (
                      <p className="text-[11px] text-[#7c756a] mt-1">
                        استعمل كاشف الآثار [4] أثناء استكشاف {clue.biome} للعثور على هذا الشاهد.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-bold text-[#d6a051] mb-2">
                  مزارات أمانار السرية ({story.discoveredShrines.length}/{SECRET_SHRINES.length})
                </h3>
                <div className="space-y-2">
                  {SECRET_SHRINES.map((sh) => {
                    const found = story.discoveredShrines.includes(sh.id);
                    return (
                      <div key={sh.id} className="p-3 bg-[#191d24] border border-[#c9954c]/25">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#f3e6cc]">
                            {found ? sh.name : 'مزار سري غير مُكتشف'}
                          </span>
                          <span className="text-[#d7a154]">{found ? sh.tifinagh : '؟'}</span>
                        </div>
                        <p className="text-xs text-[#bfb5a5] mt-1 leading-relaxed">
                          {found
                            ? sh.loreText
                            : `تسلّق المصاطب الصخرية المرتفعة في ${BIOME_CATALOG[sh.biome].title} للعثور على هذا المزار.`}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-[#d6a051] mb-2">شارات استكشاف أقاليم الأطلس السبعة</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      'village',
                      'cedar_forest',
                      'valley_waterfall',
                      'snow_mountains',
                      'fog_region',
                      'underground_caves',
                      'ancient_city',
                    ] as const
                  ).map((bId) => {
                    const badge = computeRegionalCompletionBadge(bId, story, puzzles);
                    return (
                      <div
                        key={bId}
                        className={`px-2.5 py-2 border text-[11px] ${
                          badge.tier === 'mastered'
                            ? 'bg-[#2a2216] border-[#e6b355]/60 text-[#f7e7c4]'
                            : badge.tier === 'exploring'
                            ? 'bg-[#191d24] border-[#c9954c]/25 text-[#d7cfbf]'
                            : 'bg-[#14171d] border-[#ffffff]/10 text-[#807a6f]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 font-semibold">
                          <span className="truncate">{BIOME_CATALOG[bId].title}</span>
                          <span className="text-[#e6ae57] shrink-0">{badge.percent}%</span>
                        </div>
                        <div className="text-[10px] mt-0.5 text-[#bfb5a5] truncate">
                          {badge.badgeTitle} ({badge.completedCount}/{badge.totalCount})
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-[#d6a051] mb-2">ملاحظة ثقافية وسجلّ الموارد</h3>
                <p className="text-[11px] text-[#9b9386] leading-relaxed mb-2">
                  «أمانار» عملٌ روائيّ خياليّ مستوحى من جغرافية جبال الأطلس المتوسط وغابات الأرز وعمارة
                  القصبات الأمازيغية في المغرب. حروف التيفيناغ (ⴰ ⵎ ⵏ ⵔ ⵜ) حروفٌ أصلية موثّقة، بينما
                  المخلوقات والطقوس خيالية بالكامل.
                </p>
                <div className="space-y-1.5">
                  {ASSET_REGISTER.map((a, i) => (
                    <div key={i} className="text-[11px] text-[#aba396] bg-[#171b22] px-2.5 py-1.5 border border-white/5" dir="ltr">
                      <span className="text-[#e6dccb] font-medium">{a.name}</span> · {a.license}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CREATURE BESTIARY */}
        {tab === 'bestiary' && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5 overflow-y-auto amanar-scroll pl-1">
            {BESTIARY_ENTRIES.map((cr) => (
              <div key={cr.id} className="p-4 bg-[#191d24] border border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-[#f3eadc]">{cr.name}</h3>
                  <span className="text-[11px] text-[#d6a051]">{cr.biome}</span>
                </div>
                <div className="text-[11px] text-[#d98477] mt-0.5">{cr.threat}</div>
                <p className="text-xs text-[#c7beb0] mt-2 leading-relaxed">{cr.behavior}</p>
                <div className="mt-2.5 pt-2 border-t border-white/8 text-xs text-[#9ac7b0]">
                  <strong className="text-[#cbe8d8]">أسلوب النجاة:</strong> {cr.tactic}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* PAUSE & SETTINGS MODAL                                                     */
/* -------------------------------------------------------------------------- */
export const PauseSettingsModal: React.FC<{
  mode: 'paused' | 'title_settings';
  settings: GameSettings;
  hud?: HudSnapshot;
  onUpdateSettings: (next: GameSettings) => void;
  onResume: () => void;
  onSave: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}> = ({
  mode,
  settings,
  hud,
  onUpdateSettings,
  onResume,
  onSave,
  onRestart,
  onReturnTitle,
}) => {
  const gfxLabels: Record<GameSettings['graphicsQuality'], string> = {
    low: 'منخفض',
    medium: 'متوسط',
    high: 'عالي',
    ultra: 'فائق',
  };
  const gfxRec =
    hud && typeof hud.avgFrameMs === 'number' && Number.isFinite(hud.avgFrameMs)
      ? recommendGraphicsQuality(hud.avgFrameMs, settings.graphicsQuality)
      : null;

  return (
  <div dir="rtl" role="dialog" aria-modal="true" aria-label="قائمة الإيقاف والإعدادات" className="fixed inset-0 z-40 flex items-center justify-center p-6 bg-black/72">
    <div className="w-full max-w-lg bg-[#13161b] border border-[#c9954c]/60 p-6 shadow-2xl text-right">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <h2 className="font-display text-2xl font-bold text-[#f4ecdf]">
          {mode === 'paused' ? 'الرحلة متوقّفة مؤقتاً' : 'الإعدادات والتحكّم'}
        </h2>
        <button
          type="button"
          onClick={onResume}
          className="text-xs text-[#c5baaa] hover:text-white px-2.5 py-1 bg-[#1e232c] cursor-pointer"
        >
          {mode === 'paused' ? 'استئناف [Esc]' : 'عودة'}
        </button>
      </div>

      {mode === 'paused' && hud && (
        <div className="mt-4 bg-[#181d25] border border-[#c9954c]/30 px-3.5 py-2.5 text-[11px] space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[#f3ecdf] font-semibold">
            <span>{hud.biomeTitle}</span>
            <span className="font-mono-num text-[#e6c48a]">
              الأختام {hud.sealsSolved}/{hud.sealsTotal}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[#b9c6d4] flex-wrap">
            <span>
              {hud.weatherLabel} · الرؤية {Math.round(hud.weatherVisibility * 100)}%
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-[#d8c9b0]">{hud.temperature.toFixed(1)}°م</span>
              {hud.amuletEquipped && (
                <span className="px-1.5 py-0.2 bg-[#342812] border border-[#e5b357]/55 text-[#f7d48b] text-[10px]">
                  هالة التميمة
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/8 text-[10px] flex-wrap">
            <span
              className={
                hud.inSafeZone
                  ? 'text-[#9bd8b3]'
                  : hud.nearbyThreatLevel > 0.55
                    ? 'text-[#f29b92] font-semibold'
                    : 'text-[#a59b8b]'
              }
            >
              {hud.inSafeZone
                ? 'حالة المحيط: موقد آمن'
                : hud.nearbyThreatLevel > 0.55
                  ? `تهديد نشط${hud.nearbyThreatName ? ` · ${hud.nearbyThreatName}` : ''}`
                  : 'حالة المحيط: هادئ'}
            </span>
            <div className="flex items-center gap-1.5">
              {hud.weatherVisibility <= 0.65 && (
                <span className="px-1.5 py-0.2 bg-[#162634] border border-[#6cb8e6]/45 text-[#9fd7f7]">
                  ستار ضبابي
                </span>
              )}
              {hud.windStrength >= 1.0 && (
                <span className="px-1.5 py-0.2 bg-[#132930] border border-[#56c7d9]/45 text-[#9be7f2]">
                  تمويه الرياح
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Settings Controls */}
      <div className="mt-5 space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="gfx-select" className="text-xs font-semibold text-[#c5baaa]">
              جودة الرسوميات
            </label>
            <select
              id="gfx-select"
              value={settings.graphicsQuality}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  graphicsQuality: e.target.value as GameSettings['graphicsQuality'],
                })
              }
              className="bg-[#1b2028] border border-white/15 px-3 py-1.5 text-xs text-[#f2ece0]"
            >
              <option value="low">منخفض (أعلى أداء)</option>
              <option value="medium">متوسط (متوازن)</option>
              <option value="high">عالي (سينمائي)</option>
              <option value="ultra">فائق (أقصى دقّة وخامات)</option>
            </select>
          </div>
          <p className="text-[11px] text-[#8f877b]">
            يتحكّم في دقّة الظلال، وتوهّج الإضاءة، ومدى بثّ التفاصيل خارج زاوية الكاميرا، وكثافة الطقس.
          </p>
          {gfxRec && (
            <div className="flex items-center justify-between gap-2 bg-[#171c24] border border-white/10 px-2.5 py-1.5 text-[11px]">
              <span className="text-[#c8bfae]">
                معدّل الإطارات: <strong className="font-mono-num text-[#e9c88c]" dir="ltr">~{gfxRec.estimatedFps} FPS</strong>
                {' · '}
                {gfxRec.reason === 'optimal'
                  ? 'الجودة الحالية متوازنة'
                  : gfxRec.reason === 'downgrade'
                    ? `يُوصى بخفضها إلى «${gfxLabels[gfxRec.recommended]}»`
                    : `يمكن ترقيتها إلى «${gfxLabels[gfxRec.recommended]}»`}
              </span>
              {gfxRec.reason !== 'optimal' && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, graphicsQuality: gfxRec.recommended })
                  }
                  className="px-2 py-0.5 bg-[#c9954c]/25 hover:bg-[#c9954c]/40 border border-[#c9954c]/60 text-[#f5dfb3] text-[10px] font-semibold cursor-pointer shrink-0"
                >
                  تطبيق التوصية
                </button>
              )}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="light-cycle-select" className="text-xs font-semibold text-[#c5baaa]">
              الإضاءة الديناميكية ودورة السماء
            </label>
            <select
              id="light-cycle-select"
              value={settings.lightingCycle}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  lightingCycle: e.target.value as GameSettings['lightingCycle'],
                })
              }
              className="bg-[#1b2028] border border-white/15 px-3 py-1.5 text-xs text-[#f2ece0]"
            >
              <option value="dynamic">دورة تلقائية متغيّرة (نهار وليل)</option>
              <option value="dawn">فجر الأطلس الذهبي</option>
              <option value="day">ضوء النهار الجبلي</option>
              <option value="dusk">شفق الغروب الدافئ</option>
              <option value="night">ليل الأطلس المقمر</option>
            </select>
          </div>
          <p className="text-[11px] text-[#8f877b]">
            تحرّك الشمس والقمر والظلال في الوقت الفعلي مع تكيّف الإضاءة الداخلية؛ اضغط T أثناء اللعب للتبديل الفوري.
          </p>
        </div>

        <div>
          <div className="flex justify-between text-xs text-[#c5baaa] mb-1">
            <label htmlFor="vol-master">مستوى الصوت العام</label>
            <span className="font-mono-num" dir="ltr">{Math.round(settings.masterVolume * 100)}%</span>
          </div>
          <input
            id="vol-master"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.masterVolume}
            onChange={(e) =>
              onUpdateSettings({ ...settings, masterVolume: parseFloat(e.target.value) })
            }
            className="w-full accent-[#d7a154]"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs text-[#c5baaa] mb-1">
            <label htmlFor="mouse-sens">حساسية الكاميرا</label>
            <span className="font-mono-num" dir="ltr">{settings.mouseSensitivity.toFixed(1)}x</span>
          </div>
          <input
            id="mouse-sens"
            type="range"
            min="0.4"
            max="1.8"
            step="0.1"
            value={settings.mouseSensitivity}
            onChange={(e) =>
              onUpdateSettings({ ...settings, mouseSensitivity: parseFloat(e.target.value) })
            }
            className="w-full accent-[#d7a154]"
          />
        </div>

        <div className="text-xs text-[#a9a091] bg-[#181c22] p-3 border border-white/8 leading-relaxed">
          <strong className="text-[#e7dfd1]">أزرار التحكّم:</strong> W/A/S/D للحركة · Shift للركض · C
          للتسلّل · Space للقفز وتسلّق المصاطب · سحب الفأرة للنظر · E للتفاعل · F للنبضة الدفاعية · T لتغيير الإضاءة والوقت · 1–6 للمعدّات · I
          للحقيبة والتصنيع · J للخريطة والمهام · M لكتم الصوت · P/Esc للإيقاف المؤقت
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="px-5 py-2.5 bg-[#d7a154] hover:bg-[#e5b36a] text-[#110f0c] text-xs font-bold cursor-pointer"
        >
          {mode === 'paused' ? 'استئناف الرحلة' : 'حفظ والعودة'}
        </button>

        {mode === 'paused' && (
          <>
            <button
              type="button"
              onClick={onSave}
              className="px-4 py-2.5 bg-[#1b222c] hover:bg-[#252f3d] border border-[#c9954c]/40 text-xs font-medium text-[#efe7d8] cursor-pointer"
            >
              حفظ التقدّم
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="px-4 py-2.5 bg-[#1b222c] hover:bg-[#252f3d] border border-white/15 text-xs font-medium text-[#d4cbbd] cursor-pointer"
            >
              إعادة البداية
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="px-4 py-2.5 bg-[#181b20] hover:bg-[#232830] border border-white/12 text-xs font-medium text-[#b3a99a] cursor-pointer"
            >
              القائمة الرئيسية
            </button>
          </>
        )}
      </div>
    </div>
  </div>
  );
};

/* -------------------------------------------------------------------------- */
/* VICTORY (DUAL ENDINGS) / GAME OVER MODAL                                   */
/* -------------------------------------------------------------------------- */
export const GameOverModal: React.FC<{
  outcome: GameOutcome;
  snapshot: HudSnapshot;
  onRestart: () => void;
  onReturnTitle: () => void;
}> = ({ outcome, snapshot, onRestart, onReturnTitle }) => {
  const isVictory = outcome === 'victory';
  const isTrueEnding = isVictory && snapshot.endingType === 'true_awakening';
  const mins = Math.floor(snapshot.elapsedSeconds / 60);
  const secs = Math.floor(snapshot.elapsedSeconds % 60);
  const completion = computeExpeditionCompletion({
    sealsSolved: snapshot.sealsSolved,
    sealsTotal: snapshot.sealsTotal,
    cluesFound: snapshot.cluesFound,
    cluesTotal: snapshot.cluesTotal,
    shrinesFound: snapshot.shrinesFound,
    shrinesTotal: snapshot.shrinesTotal,
    braziersLit: snapshot.braziersLit,
    braziersTotal: snapshot.braziersTotal,
    chestsOpened: snapshot.chestsOpened,
    chestsTotal: snapshot.chestsTotal,
    regionsVisited: snapshot.regionsVisited,
    regionsTotal: 7,
  });

  return (
    <div dir="rtl" role="dialog" aria-modal="true" aria-label="نتيجة الرحلة" className="fixed inset-0 z-40 flex items-center justify-center p-6 bg-black/80">
      <div
        className={`w-full max-w-xl bg-[#13161b] p-7 shadow-2xl text-right border ${
          isTrueEnding ? 'border-[#f0bc68]' : 'border-[#c9954c]/65'
        }`}
      >
        <div className="text-xs font-semibold text-[#e3a857]">
          {isTrueEnding
            ? 'النهاية الحقيقية · يقظة عهد أمانار (ⴰ ⵎ ⴰ ⵏ ⴰ ⵔ)'
            : isVictory
              ? 'نهاية الختم العتيق · صمد الجبل'
              : 'ضعتَ في جبال الأطلس المتوسط'}
        </div>
        <h2 className="font-display text-3xl font-bold text-[#f5efe2] mt-1">
          {isTrueEnding
            ? 'اليقظة الحقيقية — عهد أمانار الأبدي'
            : isVictory
              ? 'أُحكم ختم الجبل'
              : 'انتهت الرحلة'}
        </h2>
        <p className="text-sm text-[#d4cab8] mt-3 leading-relaxed">
          {isTrueEnding
            ? 'بإيقاظك المزارات الأمازيغية الثلاثة وكشف شهادة والدك الكاملة، لم يُغلق صدع أمانار فحسب، بل استعاد توازنه السماوي. انقشع الضباب عن القمم إلى الأبد، وتردّدت أنغام الأوتار فوق تيزي ن إغرم إيذاناً بعودة الأهل والأمان.'
            : isVictory
              ? 'تتناغم القنوات الجوفية الثلاث في انسجام تام، ويتلاشى المتحوّل العتيق إلى حجر صامت، ويأخذ ضباب الغسق فوق تيزي ن إغرم في الانقشاع. ومع ذلك لا تزال مزارات الأطلس السرية وبعض رسائل العائلة تنتظر من يوقظها لبلوغ النهاية الحقيقية.'
              : 'غلب البرد القارس وظلال الأطلس العالي أيور قبل إحكام الختم الجوفي. استرح قرب موقد القرية، واستفد من التصنيع الميداني والمواقد الدافئة في رحلتك القادمة.'}
        </p>

        <div className="mt-6 grid grid-cols-3 gap-2.5">
          <div className="p-3 bg-[#191d24] border border-white/10">
            <div className="text-[11px] text-[#9f9689]">الزمن</div>
            <div className="font-mono-num text-base text-[#f2ece0] mt-0.5" dir="ltr">
              {mins}:{secs.toString().padStart(2, '0')}
            </div>
          </div>
          <div className="p-3 bg-[#191d24] border border-white/10">
            <div className="text-[11px] text-[#9f9689]">الأختام</div>
            <div className="font-mono-num text-base text-[#f0bc68] mt-0.5" dir="ltr">
              {snapshot.sealsSolved}/{snapshot.sealsTotal}
            </div>
          </div>
          <div className="p-3 bg-[#191d24] border border-white/10">
            <div className="text-[11px] text-[#9f9689]">المزارات السرية</div>
            <div className="font-mono-num text-base text-[#f0bc68] mt-0.5" dir="ltr">
              {snapshot.shrinesFound}/{snapshot.shrinesTotal}
            </div>
          </div>
          <div className="p-3 bg-[#191d24] border border-white/10">
            <div className="text-[11px] text-[#9f9689]">الشواهد</div>
            <div className="font-mono-num text-base text-[#f2ece0] mt-0.5" dir="ltr">
              {snapshot.cluesFound}/{snapshot.cluesTotal}
            </div>
          </div>
          <div className="p-3 bg-[#191d24] border border-white/10">
            <div className="text-[11px] text-[#9f9689]">المواقد المشتعلة</div>
            <div className="font-mono-num text-base text-[#f2ece0] mt-0.5" dir="ltr">
              {snapshot.braziersLit}/{snapshot.braziersTotal}
            </div>
          </div>
          <div className="p-3 bg-[#191d24] border border-white/10">
            <div className="text-[11px] text-[#9f9689]">الأقاليم</div>
            <div className="font-mono-num text-base text-[#f2ece0] mt-0.5" dir="ltr">
              {snapshot.regionsVisited}/7
            </div>
          </div>
          <div className="p-3 bg-[#191d24] border border-white/10">
            <div className="text-[11px] text-[#9f9689]">الصناديق</div>
            <div className="font-mono-num text-base text-[#f2ece0] mt-0.5" dir="ltr">
              {snapshot.chestsOpened}/{snapshot.chestsTotal}
            </div>
          </div>
          <div className="p-3 bg-[#191d24] border border-[#f0bc68]/35 col-span-2 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-[#9f9689]">رتبة الاستكشاف</div>
              <div className="text-sm font-bold text-[#f0bc68] mt-0.5">{completion.rankTitle}</div>
            </div>
            <div className="font-mono-num text-lg font-bold text-[#f5efe2]" dir="ltr">
              {completion.percent}%
            </div>
          </div>
        </div>

        {completion.badges.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {completion.badges.map((badge) => (
              <span
                key={badge}
                className="px-2.5 py-1 text-[11px] font-semibold bg-[#f0bc68]/12 border border-[#f0bc68]/40 text-[#f3cb82]"
              >
                ✦ {badge}
              </span>
            ))}
          </div>
        )}

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="px-6 py-3 bg-[#d7a154] hover:bg-[#e5b36a] text-[#110f0c] text-xs font-bold cursor-pointer"
          >
            {isVictory ? 'العب مجدّداً' : 'حاول مجدّداً'}
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="px-5 py-3 bg-[#1b2028] hover:bg-[#262d38] border border-white/15 text-xs font-medium text-[#dcd4c7] cursor-pointer"
          >
            العودة إلى القائمة الرئيسية
          </button>
        </div>
      </div>
    </div>
  );
};
