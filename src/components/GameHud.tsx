import React, { useEffect, useRef, useState } from 'react';
import { BIOME_CATALOG, findNearestSafeHearth,
  computeNearestSanctuaryBearing, SAFE_HEARTHS } from '../game/terrainMath';
import { computePhysicalExhaustionState } from '../game/survivalLogic';
import { EQUIPMENT_CATALOG, EquipmentId, HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onSelectEquipment: (id: EquipmentId) => void;
  onTriggerPulse: () => void;
  onInteract: () => void;
  onClimb: () => void;
  onSkipCinematic: () => void;
  onOpenInventory: () => void;
  onOpenJournal: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

function EquipmentSvg({ id, active }: { id: EquipmentId; active: boolean }) {
  const stroke = active ? '#f6cf8a' : '#b8afa1';
  const fill = active ? '#d99a42' : '#4a453e';
  switch (id) {
    case 'lantern':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path d="M9 4h6l1 3H8l1-3z" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <rect x="8" y="7" width="8" height="10" rx="1.5" fill={active ? '#f0aa46' : '#2a2824'} stroke={stroke} strokeWidth="1.4" />
          <path d="M7 17h10l-1 3H8l-1-3z" fill={fill} stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'pulse':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="12" r="3" fill={active ? '#f0aa46' : fill} stroke={stroke} strokeWidth="1.4" />
          <circle cx="12" cy="12" r="6.5" fill="none" stroke={stroke} strokeWidth="1.3" strokeDasharray="3 2" />
          <circle cx="12" cy="12" r="9.5" fill="none" stroke={stroke} strokeOpacity="0.6" strokeWidth="1.2" />
        </svg>
      );
    case 'fog_mask':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path d="M5 11c0-3.5 3-6 7-6s7 2.5 7 6v3c0 2.5-2.5 5-7 5s-7-2.5-7-5v-3z" fill="#23272c" stroke={stroke} strokeWidth="1.5" />
          <circle cx="9.2" cy="12.5" r="2.1" fill={fill} stroke={stroke} strokeWidth="1.2" />
          <circle cx="14.8" cy="12.5" r="2.1" fill={fill} stroke={stroke} strokeWidth="1.2" />
        </svg>
      );
    case 'detector':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#1b2026" stroke={stroke} strokeWidth="1.5" />
          <polygon points="12,5 14.5,12 12,19 9.5,12" fill={active ? '#6cd4eb' : fill} stroke={stroke} strokeWidth="1" />
        </svg>
      );
    case 'flashlight':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <path d="M4 10h9l4-3v10l-4-3H4v-4z" fill={fill} stroke={stroke} strokeWidth="1.4" />
          <line x1="18.5" y1="8.5" x2="21.5" y2="7" stroke={stroke} strokeWidth="1.4" />
          <line x1="18.5" y1="12" x2="22" y2="12" stroke={stroke} strokeWidth="1.4" />
          <line x1="18.5" y1="15.5" x2="21.5" y2="17" stroke={stroke} strokeWidth="1.4" />
        </svg>
      );
    case 'amulet':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <polygon points="12,3 19,12 12,21 5,12" fill="#282b33" stroke={stroke} strokeWidth="1.5" />
          <polygon points="12,7.5 15.5,12 12,16.5 8.5,12" fill={active ? '#f0aa46' : fill} />
        </svg>
      );
  }
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onSelectEquipment,
  onTriggerPulse,
  onInteract,
  onClimb,
  onSkipCinematic,
  onOpenInventory,
  onOpenJournal,
  onToggleMute,
  onPause,
}) => {
  const [hudHidden, setHudHidden] = useState(false);
  const [objectiveOpen, setObjectiveOpen] = useState(true);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH') {
        setHudHidden((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const ghostHealthRef = useRef(hud.health);
  useEffect(() => {
    if (hud.health > ghostHealthRef.current) {
      ghostHealthRef.current = hud.health;
    } else {
      const id = window.setTimeout(() => {
        ghostHealthRef.current = hud.health;
      }, 360);
      return () => window.clearTimeout(id);
    }
  }, [hud.health]);

  // CINEMATIC LETTERBOX & SUBTITLE MODE (Hides normal HUD cleanly)
  if (hud.cinematicCaption) {
    const cine = hud.cinematicCaption;
    return (
      <div
        className="fixed inset-0 z-20 pointer-events-none select-none flex flex-col justify-between"
        data-testid="cinematic-overlay"
      >
        {/* Top Letterbox Bar */}
        <div className="w-full h-14 md:h-16 bg-black/92 border-b border-[#c9954c]/30 px-6 md:px-10 flex items-center justify-between pointer-events-auto">
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 bg-[#d7a154] rotate-45 inline-block" aria-hidden="true" />
            <span className="font-display text-sm md:text-base font-bold text-[#f3eadc]">
              {cine.title}
            </span>
          </div>
          <button
            type="button"
            onClick={onSkipCinematic}
            className="px-3.5 py-1.5 bg-[#191d24] hover:bg-[#262c36] border border-[#c9954c]/45 text-xs font-medium text-[#efe5d5] cursor-pointer"
          >
            تخطّي المشهد [Space]
          </button>
        </div>

        {/* Bottom Letterbox Bar with Arabic Narrative Subtitles */}
        <div className="w-full bg-gradient-to-t from-black via-black/95 to-black/75 border-t border-[#c9954c]/25 px-6 md:px-14 pt-5 pb-6">
          <div className="max-w-3xl mx-auto text-center">
            {cine.speaker && (
              <div className="text-xs font-semibold text-[#e3a857] mb-1">
                {cine.speaker}
              </div>
            )}
            <p className="text-sm md:text-lg text-[#f5efe3] leading-relaxed font-medium">
              {cine.text}
            </p>
            <div className="mt-4 h-0.5 w-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-[#d7a154] transition-all duration-150"
                style={{ width: `${Math.round(Math.max(0, Math.min(1, cine.progress)) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const hpPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (ghostHealthRef.current / hud.maxHealth) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100));
  const tempCold = hud.temperature < 34.0;
  const tempCrit = hud.temperature < 32.0;
  const batteryLow = hud.battery < 18;
  const batteryCrit = hud.battery <= 5;
  const coldBatteryDrain = !hud.inSafeZone && hud.temperature < 33 && (hud.flashlightOn || hud.detectorOn);
  const exhaustion = computePhysicalExhaustionState(hud.health, hud.stamina, hud.inSafeZone);
  const nearestSanctuary =
    (tempCrit || hud.dread >= 0.62) && !hud.inSafeZone
      ? computeNearestSanctuaryBearing(hud.playerX, hud.playerZ)
      : null;

  const isToolActive = (id: EquipmentId): boolean => {
    switch (id) {
      case 'lantern':
        return hud.lanternOn;
      case 'fog_mask':
        return hud.maskOn;
      case 'detector':
        return hud.detectorOn;
      case 'flashlight':
        return hud.flashlightOn;
      case 'amulet':
        return hud.amuletEquipped;
      case 'pulse':
        return hud.pulseCooldown <= 0;
    }
  };

  const toMap = (val: number) => 50 + (val / 115) * 44;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Peripheral Survival & Psychological Dread Vignettes */}
      {(hud.damageFlash > 0.02 || hpPct < 30) && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-150"
          style={{
            background:
              'radial-gradient(circle at center, transparent 52%, rgba(155, 24, 18, 0.65) 100%)',
            opacity: Math.max(hud.damageFlash, hpPct < 30 ? (30 - hpPct) / 45 : 0),
          }}
        />
      )}
      {tempCold && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, transparent 58%, rgba(120, 178, 218, 0.38) 100%)',
            opacity: Math.min(0.85, (34 - hud.temperature) / 3),
          }}
        />
      )}
      {hud.fogExposure > 0.2 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, transparent 48%, rgba(44, 58, 56, 0.52) 100%)',
            opacity: hud.fogExposure * 0.75,
          }}
        />
      )}
      {hud.dread > 0.28 && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            background:
              'radial-gradient(circle at center, transparent 44%, rgba(10, 12, 26, 0.72) 100%)',
            opacity: Math.min(0.82, (hud.dread - 0.28) * 1.15),
          }}
        />
      )}

      {/* TOP-RIGHT (RTL Primary): Sleek Compact Region & Collapsible Objective Panel */}
      {!hudHidden && (
        <div className="fixed top-3 right-3 max-w-[272px] pointer-events-auto text-right bg-[#0b0f15]/74 backdrop-blur-sm border border-[#c9954c]/30 border-r-2 border-r-[#d9a24c] px-3 py-2 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div className="font-display text-sm font-bold text-[#f3ecdf] leading-tight truncate">
              {hud.activeInteriorName ?? hud.biomeTitle}
            </div>
            <button
              type="button"
             
              aria-label={objectiveOpen ? 'طي قائمة الهدف' : 'توسيع قائمة الهدف'}
              title={objectiveOpen ? 'طي الهدف' : 'إظهار الهدف'}
              onClick={(e) => {
                e.currentTarget.blur();
                setObjectiveOpen((v) => !v);
              }}
              className="w-5 h-5 flex items-center justify-center text-[#d6b377] hover:text-[#fff3da] border border-[#c9954c]/30 bg-[#141922]/80 text-[10px] shrink-0 cursor-pointer"
            >
              {objectiveOpen ? '−' : '+'}
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-[#cfc5b4] mt-0.5 flex-wrap">
            <span>{hud.activeInteriorName ? hud.biomeTitle : hud.biomeAmazigh}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">{hud.altitudeMeters} م</span>
            <span aria-hidden="true">·</span>
            <span>{hud.lightingPhaseLabel}</span>
            <span className="font-mono-num text-[#e6c48a]" dir="ltr">{hud.timeOfDayText}</span>
          </div>
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-[#b9c6d4] mt-0.5">
            <span className="truncate">{hud.weatherLabel}</span>
            <div className="flex items-center gap-1 shrink-0">
              {hud.weatherVisibility <= 0.65 && (
                <span
                  title="العاصفة والضباب يقلّصان مدى رؤية المخلوقات العادية"
                  className="px-1 py-0.2 bg-[#163638]/80 border border-[#4ecdc4]/45 text-[#8ce8df] text-[9px] font-semibold"
                >
                  ستار جوي
                </span>
              )}
              <span className="font-mono-num text-[#cbd8e6]">
                الرؤية {Math.round(hud.weatherVisibility * 100)}%
              </span>
            </div>
          </div>

          {objectiveOpen && (
            <div className="mt-1.5 pt-1.5 border-t border-[#c9954c]/25">
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#e5ae5a]">
                <span>الأختام {hud.sealsSolved}/{hud.sealsTotal}</span>
                <span className="text-[#c5b59a] font-normal">
                  مزارات {hud.shrinesFound}/{hud.shrinesTotal} · مواقد {hud.braziersLit}/{hud.braziersTotal}
                </span>
              </div>
              <div className="text-xs font-semibold text-[#f5efe2] mt-1 leading-snug">
                {hud.objectiveTitle}
              </div>
              <div className="text-[10px] text-[#c7bdb0] leading-snug mt-0.5 line-clamp-2">
                {hud.objectiveDetail}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TOP-LEFT (RTL Secondary): Compact Utility Controls, HUD Toggle & Atlas Compass */}
      <div className="fixed top-3 left-3 flex flex-col items-start gap-2">
        <div className="flex items-center gap-1 pointer-events-auto">
          {!hudHidden && (
            <>
              <button
                type="button"
               
                aria-label="فتح الدفتر والخريطة (J)"
                title="الدفتر والخريطة والمهام [J]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenJournal();
                }}
                className="h-8 px-2.5 bg-[#12161c]/82 hover:bg-[#1d232d] border border-[#c9954c]/35 text-[11px] font-medium text-[#e7dfd1] flex items-center gap-1 cursor-pointer"
              >
                <span>الخريطة والدفتر</span>
                <span className="font-mono-num text-[10px] text-[#c9954c]">J</span>
              </button>
              <button
                type="button"
               
                aria-label="فتح الحقيبة والتصنيع (I)"
                title="الحقيبة والتصنيع الميداني [I]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenInventory();
                }}
                className="h-8 px-2.5 bg-[#12161c]/82 hover:bg-[#1d232d] border border-[#c9954c]/35 text-[11px] font-medium text-[#e7dfd1] flex items-center gap-1 cursor-pointer"
              >
                <span>الحقيبة</span>
                <span className="font-mono-num text-[10px] text-[#c9954c]">I</span>
              </button>
              <button
                type="button"
               
                aria-label={muted ? 'تشغيل الصوت (M)' : 'كتم الصوت (M)'}
                title="تبديل الصوت [M]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="w-8 h-8 bg-[#12161c]/82 hover:bg-[#1d232d] border border-[#c9954c]/35 text-[#e7dfd1] flex items-center justify-center cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M11 5L6 9H3v6h3l5 4V5z" />
                  {muted ? (
                    <path d="M16 9l5 6M21 9l-5 6" />
                  ) : (
                    <path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13" />
                  )}
                </svg>
              </button>
              <button
                type="button"
               
                aria-label="إيقاف اللعبة مؤقتاً (P)"
                title="إيقاف مؤقت [Esc / P]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPause();
                }}
                className="w-8 h-8 bg-[#12161c]/82 hover:bg-[#1d232d] border border-[#c9954c]/35 text-[#e7dfd1] flex items-center justify-center cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor">
                  <rect x="6" y="5" width="4" height="14" />
                  <rect x="14" y="5" width="4" height="14" />
                </svg>
              </button>
            </>
          )}
          <button
            type="button"
           
            aria-label={hudHidden ? 'إظهار القوائم (H)' : 'إخفاء القوائم (H)'}
            title="إخفاء أو إظهار القوائم [H]"
            onClick={(e) => {
              e.currentTarget.blur();
              setHudHidden((v) => !v);
            }}
            className="h-8 px-2 bg-[#12161c]/82 hover:bg-[#1d232d] border border-[#c9954c]/35 text-[10px] font-medium text-[#d9c8a9] flex items-center gap-1 cursor-pointer"
          >
            <span>{hudHidden ? 'إظهار' : 'إخفاء'}</span>
            <span className="font-mono-num text-[9px] text-[#c9954c]">H</span>
          </button>
        </div>

        {/* Stylized Compact Middle Atlas Compass Radar */}
        {!hudHidden && (
          <div
            className="w-20 h-20 rounded-full bg-[#0f1318]/80 border border-[#c9954c]/40 relative overflow-hidden shadow-lg"
            aria-label="بوصلة جبال الأطلس"
          >
            <svg viewBox="0 0 100 100" className="w-full h-full">
              <circle
                cx="50"
                cy="50"
                r="46"
                fill="none"
                stroke={hud.windStrength >= 1.0 ? '#68d8d6' : '#c9954c'}
                strokeOpacity={hud.windStrength >= 1.0 ? '0.58' : '0.2'}
                strokeWidth={hud.windStrength >= 1.0 ? '1.3' : '0.8'}
                strokeDasharray={hud.windStrength >= 1.0 ? '5 3' : undefined}
              />
              <circle cx="50" cy="50" r="24" fill="none" stroke="#c9954c" strokeOpacity="0.16" strokeWidth="0.7" />
              <line x1="50" y1="6" x2="50" y2="94" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="0.7" />
              <line x1="6" y1="50" x2="94" y2="50" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="0.7" />
              {Object.values(BIOME_CATALOG).map((b) => (
                <circle
                  key={b.id}
                  cx={toMap(b.centerX)}
                  cy={toMap(b.centerZ)}
                  r="2.2"
                  fill={b.id === hud.biome ? '#e6ac57' : '#6c7682'}
                  fillOpacity="0.8"
                />
              ))}
              {SAFE_HEARTHS.map((h) => (
                <rect
                  key={h.id}
                  x={toMap(h.x) - 1.6}
                  y={toMap(h.z) - 1.6}
                  width="3.2"
                  height="3.2"
                  fill="#f29b42"
                />
              ))}
              {hud.creatureRadar.map((cr, idx) => (
                <circle
                  key={idx}
                  cx={toMap(cr.x)}
                  cy={toMap(cr.z)}
                  r="2.8"
                  fill={cr.state === 'stunned' ? '#6cc7e6' : '#df4b39'}
                />
              ))}
              <g
                transform={`translate(${toMap(hud.playerX)}, ${toMap(hud.playerZ)}) rotate(${(-hud.playerYaw * 180) / Math.PI + 180})`}
              >
                <polygon points="0,-5 3.4,4 0,2 -3.4,4" fill="#f7f1e5" />
              </g>
              <text x="50" y="13" textAnchor="middle" fill="#c9954c" fontSize="9" fontFamily="Amiri, serif" fontWeight="700">
                ش
              </text>
            </svg>
            {hud.windStrength >= 1.0 && (
              <div
                title="الرياح العاتية تحجب صوت خطواتك عن المخلوقات القريبة"
                className="absolute bottom-0.5 inset-x-0 text-center text-[8px] font-semibold text-[#8ce8df] bg-[#0b1b20]/80 py-0.2"
              >
                رياح عاتية
              </div>
            )}
          </div>
        )}

        {/* Live Stealth & Line-of-Sight Indicator */}
        {(hud.stealthStatus === 'hunted' ||
          hud.stealthStatus === 'caution' ||
          (hud.crouching && !hud.inSafeZone)) && (
          <div
            className={`px-3 py-1 text-[11px] font-medium border flex items-center gap-2 ${
              hud.stealthStatus === 'hunted'
                ? 'bg-[#2e1010]/92 border-[#e0523c]/75 text-[#ffd2c9] animate-pulse'
                : hud.stealthStatus === 'caution'
                  ? 'bg-[#261f10]/90 border-[#d6a34a]/70 text-[#f5deae]'
                  : 'bg-[#10201a]/88 border-[#489e78]/65 text-[#b9ebd2]'
            }`}
          >
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                hud.stealthStatus === 'hunted'
                  ? 'bg-[#ff5a45]'
                  : hud.stealthStatus === 'caution'
                    ? 'bg-[#e6b355]'
                    : 'bg-[#57c796]'
              }`}
            />
            <span>
              {hud.stealthStatus === 'hunted'
                ? 'مُطارَد · اكسر خط الرؤية خلف الجدران'
                : hud.stealthStatus === 'caution'
                  ? 'مشكوك بك · مخلوق يتحرّى أثرك'
                  : 'مخفي في الظلال'}
            </span>
          </div>
        )}

        {/* Threat Warning Readout */}
        {hud.nearbyThreatLevel > 0.35 && hud.nearbyThreatName && (
          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className={`px-3 py-1.5 border text-xs font-medium ${
              hud.nearbyThreatLevel >= 0.72
                ? 'bg-[#3b0f0d]/95 border-[#ff5a45]/85 text-[#ffe1db] animate-pulse'
                : 'bg-[#2a100e]/92 border-[#d64e3a]/70 text-[#f8c6bc]'
            }`}
          >
            {hud.nearbyThreatLevel >= 0.72
              ? `خطر داهم · ${hud.nearbyThreatName} قريب جدًا — اكسر خط الرؤية أو اضغط F`
              : `${hud.nearbyThreatName} بالجوار · اضغط F للنبضة الدفاعية`}
          </div>
        )}
      </div>

      {/* CENTER-TOP NOTICE & DYNAMIC WORLD EVENT BANNER */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="fixed top-5 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-md w-full px-4 pointer-events-none"
      >
        {hud.worldEventLabel && (
          <div className="px-4 py-1.5 bg-[#191522]/90 border border-[#8e74b8]/55 text-xs text-[#e2d8f5] text-center shadow-lg">
            {hud.worldEventLabel}
          </div>
        )}
        {hud.noticeText && (
          <div className="px-4 py-2 bg-[#14181e]/94 border border-[#c9954c]/55 text-xs md:text-sm text-[#f3e9d6] shadow-lg text-center">
            {hud.noticeText}
          </div>
        )}
      </div>

      {/* CENTER-BOTTOM CONTEXTUAL INTERACT & CLIMB PROMPTS */}
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 pointer-events-auto">
        {hud.climbPrompt && !hud.isClimbing && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onClimb();
            }}
            className="px-4 py-2 bg-[#141a21]/94 hover:bg-[#1e2732] border border-[#86c5e0]/70 flex items-center gap-3 cursor-pointer shadow-xl"
          >
            <span className="px-2 h-6 bg-[#7bc3de] text-[#0d131a] font-mono-num text-[11px] font-bold flex items-center justify-center">
              Space
            </span>
            <span className="text-right">
              <span className="block text-sm font-semibold text-[#eef7fb] leading-tight">
                {hud.climbPrompt}
              </span>
              <span className="block text-[10px] text-[#a7cad8] leading-tight mt-0.5">
                اضغط Space أو E للتسلّق فوق المصطبة الحجرية
              </span>
            </span>
          </button>
        )}

        {hud.nearestInteractable && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteract();
            }}
            className="px-4 py-2.5 bg-[#12151b]/94 hover:bg-[#1c212b] border border-[#d6a051]/70 flex items-center gap-3 cursor-pointer shadow-xl"
          >
            <span className="w-6 h-6 bg-[#d6a051] text-[#110f0c] font-mono-num text-xs font-bold flex items-center justify-center">
              E
            </span>
            <span className="text-right">
              <span className="block text-sm font-semibold text-[#f5efe2] leading-tight">
                {hud.nearestInteractable.label}
              </span>
              {hud.nearestInteractable.sublabel && (
                <span className="block text-[11px] text-[#b9ae9c] leading-tight mt-0.5">
                  {hud.nearestInteractable.sublabel}
                </span>
              )}
            </span>
          </button>
        )}
      </div>

      {/* BOTTOM-RIGHT (RTL Primary): Sleek Compact Survival Vitals */}
      {!hudHidden && (
        <div className="fixed bottom-48 right-2 w-40 md:bottom-3 md:right-3 md:w-48 bg-[#0d1117]/78 backdrop-blur-sm border border-[#c9954c]/28 px-2.5 py-2">
          <div className="flex items-baseline justify-between mb-1">
            <span className="text-[11px] font-medium text-[#b8ae9e] flex items-center gap-1">
              <span>الصحة</span>
              {exhaustion.healthCritical > 0 && !hud.inSafeZone && (
                <span className="px-1 py-0.2 bg-[#3a1212] border border-[#e0584a]/65 text-[8.5px] text-[#ffb0a8] animate-pulse">
                  جروح حرجة
                </span>
              )}
            </span>
            <span className="font-mono-num text-xs font-semibold text-[#f2ece0]" dir="ltr">
              {Math.round(hud.health)}
              <span className="text-[10px] text-[#8f877b]">/{hud.maxHealth}</span>
            </span>
          </div>
          <div className="h-1.5 bg-[#23272e] relative overflow-hidden">
            <div
              className="absolute inset-y-0 right-0 bg-[#e69a5c] transition-all duration-300"
              style={{ width: `${ghostPct}%` }}
            />
            <div
              className="absolute inset-y-0 right-0 bg-[#c44536]"
              style={{ width: `${hpPct}%` }}
            />
          </div>

          <div className="flex items-baseline justify-between mt-1.5 mb-0.5">
            <span className="text-[10px] font-medium text-[#b8ae9e] flex items-center gap-1">
              <span>التحمّل {hud.isClimbing ? '· تسلّق' : hud.crouching ? '· تسلّل' : ''}</span>
              {exhaustion.staminaExhaustion > 0 && !hud.inSafeZone && (
                <span className="px-1 py-0.2 bg-[#2d2010] border border-[#e3a857]/60 text-[8.5px] text-[#f3ca7d]">
                  إرهاق
                </span>
              )}
              {(hud.slopeStaminaMult ?? 1) >= 1.15 && !hud.inSafeZone && (
                <span className="px-1 py-0.2 bg-[#241d15] border border-[#d6954a]/55 text-[8.5px] text-[#f1c47f]">
                  صعود شاق
                </span>
              )}
            </span>
            <span className="font-mono-num text-[10px] text-[#d6cec0]">
              {Math.round(hud.stamina)}
            </span>
          </div>
          <div className="h-1 bg-[#23272e] relative overflow-hidden">
            <div
              className="absolute inset-y-0 right-0 bg-[#c9954c]"
              style={{ width: `${stamPct}%` }}
            />
          </div>

          {hud.dread > 0.25 && (
            <div className="mt-1.5">
              <div className="flex items-baseline justify-between mb-0.5">
                <span className="text-[10px] font-medium text-[#b7a7d6] flex items-center gap-1">
                  <span>التوتّر والرهبة</span>
                  {hud.amuletEquipped && (
                    <span className="px-1 py-0.2 bg-[#2a2214] border border-[#e3a857]/55 text-[8.5px] text-[#f3ca7d]">
                      هالة التميمة
                    </span>
                  )}
                </span>
                <span className="font-mono-num text-[10px] text-[#cbbce8]">
                  {Math.round(hud.dread * 100)}%
                </span>
              </div>
              <div className="h-1 bg-[#23272e] relative overflow-hidden">
                <div
                  className="absolute inset-y-0 right-0 bg-[#8e6cc9]"
                  style={{ width: `${Math.round(hud.dread * 100)}%` }}
                />
              </div>
            </div>
          )}

          {nearestSanctuary && (
            <div
              role="status"
              aria-live="polite"
              className="mt-1.5 px-1.5 py-1 bg-[#102230]/90 border border-[#6cc7e6]/45 text-[9.5px] text-[#bfeaff] flex items-center justify-between gap-1 animate-pulse"
            >
              <span className="truncate">
                أقرب ملاذ: {nearestSanctuary.name} · {nearestSanctuary.directionLabel}
              </span>
              <span className="font-mono-num shrink-0 font-semibold">{nearestSanctuary.distanceMeters}م</span>
            </div>
          )}

          <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px]">
            <span className={`flex items-center gap-1 ${tempCrit ? 'text-[#84cef5] font-semibold' : tempCold ? 'text-[#a8d8f0]' : 'text-[#cfc6b6]'}`}>
              <span>{hud.inSafeZone ? 'دفء' : tempCrit ? 'برد حاد' : tempCold ? 'برد' : 'الحرارة'}</span>
              <span className="font-mono-num text-[#f2ece0]" dir="ltr">{hud.temperature.toFixed(1)}°</span>
              {hud.inSafeZone ? (
                <span className="px-1 py-0.2 bg-[#2d2112] border border-[#e3a857]/55 text-[8.5px] text-[#f6d38b]">
                  ملاذ دافئ
                </span>
              ) : tempCold ? (
                <span className="px-1 py-0.2 bg-[#122638] border border-[#6cc7e6]/55 text-[8.5px] text-[#a9e2ff]">
                  قشعريرة البرد
                </span>
              ) : null}
            </span>
            <span
              role={batteryLow ? 'status' : undefined}
              aria-live={batteryLow ? 'polite' : undefined}
              className={`font-mono-num flex items-center gap-1 ${
                batteryCrit
                  ? 'text-[#f06251] font-bold animate-pulse'
                  : batteryLow
                    ? 'text-[#f2a649] font-semibold animate-pulse'
                    : coldBatteryDrain
                      ? 'text-[#84cef5]'
                      : 'text-[#9f9789]'
              }`}
              title={
                batteryLow
                  ? 'طاقة البطارية منخفضة'
                  : coldBatteryDrain
                    ? 'البرد القارس يسرّع استهلاك بطارية المصباح والكاشف'
                    : 'طاقة البطارية'
              }
            >
              {batteryLow && (
                <span
                  className={`inline-block w-1.5 h-1.5 rounded-full ${
                    batteryCrit ? 'bg-[#f06251]' : 'bg-[#f2a649]'
                  }`}
                  aria-hidden="true"
                />
              )}
              {batteryLow ? (
                <span className="text-[9px] font-sans">{batteryCrit ? 'حرجة' : 'منخفضة'}</span>
              ) : coldBatteryDrain ? (
                <span className="text-[9px] font-sans text-[#84cef5]">برد</span>
              ) : null}
              <span dir="ltr">{Math.round(hud.battery)}%</span>
            </span>
          </div>
        </div>
      )}

      {/* BOTTOM-CENTER: Sleek 6 Equipment Quick-Slots */}
      {!hudHidden && (
        <div className="fixed bottom-2 left-1/2 -translate-x-1/2 flex items-end gap-1 pointer-events-auto max-md:scale-85 max-md:origin-bottom md:bottom-3">
          {EQUIPMENT_CATALOG.map((item) => {
            const active = isToolActive(item.id);
            const selected = hud.equipped === item.id;
            const isPulseCooling = item.id === 'pulse' && hud.pulseCooldown > 0;
            return (
              <button
                key={item.id}
                type="button"
               
                aria-label={`${item.name} (${item.keyHint})`}
                title={`${item.name} — ${item.shortRole}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (item.id === 'pulse') {
                    onTriggerPulse();
                  } else {
                    onSelectEquipment(item.id);
                  }
                }}
                className={`w-12 h-14 px-1 py-1 flex flex-col items-center justify-between border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#211c16]/90 border-[#e3a857]'
                    : active
                      ? 'bg-[#171b21]/82 border-[#c9954c]/50 hover:border-[#e3a857]'
                      : 'bg-[#101419]/78 border-white/15 hover:border-white/35'
                }`}
              >
                <div className="w-full flex items-center justify-between text-[9px] font-mono-num">
                  <span className="text-[#c9954c]">{item.keyHint}</span>
                  <span className="text-[8px] text-[#a59b8b]">
                    {isPulseCooling ? `${hud.pulseCooldown.toFixed(1)}` : active ? 'نشط' : ''}
                  </span>
                </div>
                <EquipmentSvg id={item.id} active={active} />
                <span className="text-[9px] leading-none text-[#dcd4c7] truncate w-full text-center">
                  {item.id === 'lantern'
                    ? 'فانوس'
                    : item.id === 'pulse'
                      ? 'نبضة'
                      : item.id === 'fog_mask'
                        ? 'قناع'
                        : item.id === 'detector'
                          ? 'كاشف'
                          : item.id === 'flashlight'
                            ? 'كشاف'
                            : 'تميمة'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Detector Proximity & Directional Bearing Strip (only when Detector is ON) */}
      {hud.detectorOn && (
        <div
          dir="rtl"
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-6 bg-[#11161c]/92 border border-[#5cb6cc]/55 px-3.5 py-2.5 text-xs text-[#bfeaf5] min-w-[188px] shadow-lg"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="text-[11px] font-semibold text-[#6cc7e6]">كاشف الآثار</div>
            {hud.detectorTargetAngle !== null && (
              <span
                className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-[#6cc7e6]/60 bg-[#0c212b] text-[#7be0ff] font-bold text-sm"
                title="اتجاه أقرب إشارة"
                style={{
                  transform: `rotate(${Math.round((hud.detectorTargetAngle * 180) / Math.PI)}deg)`,
                  transition: 'transform 120ms linear',
                }}
              >
                ↑
              </span>
            )}
          </div>
          <div className="font-mono-num mt-1 flex items-center justify-between gap-2 text-[11px]">
            <span>قوّة الإشارة {Math.round(hud.detectorPingStrength * 100)}%</span>
            {hud.detectorTargetDistance != null && (
              <span className="text-[#8ee7ff]">{hud.detectorTargetDistance}م</span>
            )}
          </div>
          <div className="mt-1 h-1.5 w-full bg-[#1b2934] overflow-hidden rounded-sm">
            <div
              className="h-full bg-[#5cb6cc] transition-all duration-150"
              style={{ width: `${Math.round(hud.detectorPingStrength * 100)}%` }}
            />
          </div>
          <div className="mt-1 text-[10px] text-[#98d3e3]">
            {hud.detectorTargetKind === 'shrine'
              ? 'إشارة: مزار سري عتيق'
              : hud.detectorTargetKind === 'clue'
                ? 'إشارة: شاهد أثري مخفي'
                : hud.detectorTargetKind === 'creature'
                  ? 'تحذير: حركة مخلوق قريب'
                  : 'لا توجد إشارة ضمن 48م'}
          </div>
        </div>
      )}
    </div>
  );
};
