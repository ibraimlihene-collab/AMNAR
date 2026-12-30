import React from 'react';

interface TitleScreenProps {
  hasSave: boolean;
  onNewGame: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  onNewGame,
  onContinue,
  onOpenSettings,
}) => {
  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="شاشة بداية لعبة أمانار"
      className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none select-none"
      style={{
        background:
          'linear-gradient(270deg, rgba(9,11,15,0.92) 0%, rgba(9,11,15,0.68) 38%, rgba(9,11,15,0.12) 72%, rgba(9,11,15,0.28) 100%)',
      }}
    >
      {/* Top Safe Margin */}
      <div className="px-8 md:px-14 pt-8 flex items-center justify-between text-xs text-[#b8ab96]">
        <span>جبال الأطلس المتوسط · المغرب</span>
        <span className="font-mono-num">1,720 م · تيزي ن إغرم</span>
      </div>

      {/* Right-Third Atmospheric Title Column over Negative Space (RTL) */}
      <div className="px-8 md:px-14 max-w-xl pointer-events-auto text-right">
        {/* Custom Geometric Bronze Crest & Native RTL Arabic Title Lockup */}
        <div className="mb-8">
          <svg
            viewBox="0 0 240 22"
            className="w-56 h-auto mb-2"
            aria-hidden="true"
          >
            <path
              d="M236 14 L196 14 L186 4 L176 14 L24 14"
              fill="none"
              stroke="#c9954c"
              strokeWidth="1.5"
              strokeOpacity="0.78"
            />
            <polygon
              points="186,1 192,8 186,15 180,8"
              fill="#e3a857"
              fillOpacity="0.94"
            />
          </svg>

          <h1 className="font-display text-6xl md:text-7xl font-bold text-[#f4ede0] leading-tight">
            أمانار
          </h1>

          <div className="w-56 h-px bg-[#c9954c]/50 my-2.5" />

          <div
            className="text-base text-[#d5a662] font-medium tracking-[0.35em]"
            dir="ltr"
            style={{ textAlign: 'right' }}
          >
            ⴰ ⵎ ⴰ ⵏ ⴰ ⵔ
          </div>

          <p className="mt-3 text-sm md:text-base text-[#cfc6b6] leading-relaxed max-w-md">
            عُد بشخصية «أيور» إلى إقليم معزول في جبال الأطلس المتوسط؛ حيث القرى الحجرية المهجورة،
            وغابات الأرز الكثيفة، والقمم الثلجية، والمدينة العتيقة المدفونة تحت الأرض.
          </p>
        </div>

        {/* Clean <= 3 Primary Actions */}
        <div className="flex flex-col items-start gap-3 w-68">
          <button
            type="button"
            data-start="true"
            onClick={onNewGame}
            className="w-full px-6 py-3.5 text-right text-sm font-bold text-[#110f0c] bg-[#d7a154] hover:bg-[#e5b36a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2c982] transition-colors cursor-pointer flex items-center justify-between"
          >
            <span>رحلة جديدة</span>
            <span className="font-mono-num text-xs opacity-80">ENTER</span>
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="w-full px-6 py-3 text-right text-sm font-semibold text-[#f0e9dc] bg-[#181c22]/95 hover:bg-[#232933] border border-[#c9954c]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d7a154] transition-colors cursor-pointer"
            >
              متابعة الرحلة المحفوظة
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full px-6 py-3 text-right text-sm font-medium text-[#cfc6b6] bg-[#13161b]/90 hover:bg-[#1d222b] border border-[#ffffff]/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d7a154] transition-colors cursor-pointer"
          >
            الإعدادات والتحكّم
          </button>
        </div>
      </div>

      {/* Single Flat Borderless Control Hint Line */}
      <div className="px-8 md:px-14 pb-7 flex flex-wrap items-center justify-between gap-4 text-xs text-[#a59b8b]">
        <span>
          WASD للحركة · الفأرة للنظر · Shift للركض · Space للقفز والتسلّق · C للتسلّل · E للتفاعل · F للنبضة الدفاعية · T للإضاءة · J للخريطة والمهام · I للحقيبة والتصنيع · Esc للإيقاف
        </span>
      </div>
    </div>
  );
};
