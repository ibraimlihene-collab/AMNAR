import React, { useRef, useState } from 'react';
import { HudSnapshot } from '../game/types';

interface MobileControlsProps {
  hud: HudSnapshot;
  onMove: (x: number, y: number) => void;
  onSprintChange: (active: boolean) => void;
  onJump: () => void;
  onCrouch: () => void;
  onInteract: () => void;
  onPulse: () => void;
}

const JOYSTICK_RADIUS = 46;

export const MobileControls: React.FC<MobileControlsProps> = ({
  hud,
  onMove,
  onSprintChange,
  onJump,
  onCrouch,
  onInteract,
  onPulse,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [sprintOn, setSprintOn] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOYSTICK_RADIUS) {
      dx = (dx / dist) * JOYSTICK_RADIUS;
      dy = (dy / dist) * JOYSTICK_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    const nx = dx / JOYSTICK_RADIUS;
    const ny = -dy / JOYSTICK_RADIUS;
    onMove(Math.abs(nx) < 0.08 ? 0 : nx, Math.abs(ny) < 0.08 ? 0 : ny);
  };

  const resetStick = () => {
    activePointerRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const handlePadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (activePointerRef.current !== null) return;
    activePointerRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    updateStick(e.clientX, e.clientY);
  };

  const handlePadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handlePadUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    resetStick();
  };

  const handleToggleSprint = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next = !sprintOn;
    setSprintOn(next);
    onSprintChange(next);
  };

  const isPulseCooling = hud.pulseCooldown > 0;
  const hasInteract = Boolean(hud.interactPrompt);

  return (
    <div className="fixed inset-0 pointer-events-none z-20 select-none">
      <div
        ref={padRef}
        onPointerDown={handlePadDown}
        onPointerMove={handlePadMove}
        onPointerUp={handlePadUp}
        onPointerCancel={handlePadUp}
        style={{ touchAction: 'none' }}
        aria-label="عصا التحرك"
        className="pointer-events-auto fixed bottom-16 left-4 w-28 h-28 rounded-full bg-[#0d1117]/65 border border-[#c9954c]/45 backdrop-blur-sm flex items-center justify-center shadow-[0_0_24px_rgba(0,0,0,0.55)]"
      >
        <div className="w-16 h-16 rounded-full border border-[#c9954c]/20 pointer-events-none" />
        <div
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
          className="absolute w-12 h-12 rounded-full bg-gradient-to-b from-[#e3a857]/85 to-[#9d6c2c]/85 border border-[#f5d59c]/80 shadow-lg pointer-events-none"
        />
      </div>

      <div
        style={{ touchAction: 'none' }}
        className="pointer-events-auto fixed bottom-16 right-4 flex flex-col items-end gap-2.5"
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            className={`w-14 h-14 rounded-full border text-[11px] font-bold transition-transform active:scale-95 flex flex-col items-center justify-center shadow-lg ${
              hasInteract
                ? 'bg-[#c9954c]/85 border-[#ffe1a8] text-[#14100a] animate-pulse'
                : 'bg-[#10151c]/75 border-[#c9954c]/40 text-[#e8dfd1]'
            }`}
          >
            <span>تفاعل</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onPulse();
            }}
            disabled={isPulseCooling}
            className={`w-14 h-14 rounded-full border text-[11px] font-bold transition-transform active:scale-95 flex flex-col items-center justify-center shadow-lg ${
              isPulseCooling
                ? 'bg-[#12161d]/60 border-white/15 text-[#7f8792]'
                : 'bg-[#172836]/80 border-[#5cb6cc]/65 text-[#bfeaf5]'
            }`}
          >
            <span>{isPulseCooling ? `${hud.pulseCooldown.toFixed(0)}ث` : 'نبضة'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onCrouch();
            }}
            className={`w-12 h-12 rounded-full border text-[10px] font-semibold transition-transform active:scale-95 flex items-center justify-center shadow-lg ${
              hud.crouching
                ? 'bg-[#c9954c]/75 border-[#f6d699] text-[#14100a]'
                : 'bg-[#10151c]/75 border-white/25 text-[#dcd4c7]'
            }`}
          >
            انحناء
          </button>

          <button
            type="button"
            onPointerDown={handleToggleSprint}
            className={`w-12 h-12 rounded-full border text-[10px] font-semibold transition-transform active:scale-95 flex items-center justify-center shadow-lg ${
              sprintOn
                ? 'bg-[#d98a3c]/80 border-[#ffd79a] text-[#14100a]'
                : 'bg-[#10151c]/75 border-white/25 text-[#dcd4c7]'
            }`}
          >
            ركض
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            className="w-16 h-16 rounded-full bg-[#1a2029]/82 border-2 border-[#e3a857]/75 text-[#f6e4c1] text-xs font-bold transition-transform active:scale-95 flex items-center justify-center shadow-lg"
          >
            قفز
          </button>
        </div>
      </div>

      <div
        dir="rtl"
        className="fixed bottom-1 left-1/2 -translate-x-1/2 text-[9px] text-[#b8ae9e]/75 pointer-events-none whitespace-nowrap"
      >
        اسحب على الشاشة لتدوير الكاميرا
      </div>
    </div>
  );
};
