import React from 'react';
import { Check, Sparkles, Heart } from 'lucide-react';

export type TaskAnimStep = 1 | 2 | 3 | 4;

// Uploaded official assets from workspace (/public/assets/aistudio/...)
const RGF_ROYAL_LOGO_BANNER =
  '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.52_PM__2__68f676a7.jpeg';
const RGF_CARTOON_GOATS_VIDEO =
  '/assets/aistudio/Cartoon_goats_grazing_in_field_ddd1974d_c8e9f8fd.mp4';

interface AnimatedTaskIconProps {
  step: TaskAnimStep;
  active?: boolean;
  completed?: boolean;
}

/**
 * High-clarity 3D animated thumbnail frames for the 4 Daily Task processing steps.
 * Replaces flat doodle SVGs with crisp RGF Royal Goat Farm artwork, live looping
 * 3D cartoon goat video crops, and step-matched motion overlays.
 */
export const AnimatedTaskStepIcon: React.FC<AnimatedTaskIconProps> = ({
  step,
  active = false,
  completed = false
}) => {
  const frameClass = active
    ? step === 1
      ? 'from-[#4ade80] via-[#22c55e] to-[#15803d] ring-2 ring-[#4ade80]/60 shadow-md scale-[1.04]'
      : step === 2
      ? 'from-[#38bdf8] via-[#22c55e] to-[#0284c7] ring-2 ring-[#38bdf8]/60 shadow-md scale-[1.04]'
      : step === 3
      ? 'from-[#818cf8] via-[#38bdf8] to-[#4f46e5] ring-2 ring-[#818cf8]/60 shadow-md scale-[1.04]'
      : 'from-[#fde047] via-[#f59e0b] to-[#22c55e] ring-2 ring-[#facc15]/70 shadow-md scale-[1.04]'
    : completed
    ? 'from-[#86efac] via-[#4ade80] to-[#16a34a] shadow-xs'
    : 'from-[#e2e8f0] via-[#f1f5f9] to-[#cbd5e1]';

  return (
    <div
      className={`w-[62px] h-[62px] rounded-2xl p-[3px] bg-gradient-to-br shrink-0 transition-all duration-300 relative ${frameClass}`}
    >
      {/* Spinning golden halo behind step 4 / active logo */}
      {(active || (completed && step === 4)) && (
        <span
          aria-hidden="true"
          className="absolute -inset-[2px] rounded-[18px] bg-gradient-to-tr from-[#fde047]/60 via-transparent to-[#4ade80]/60 opacity-80 blur-[2px] rgf-halo-spin pointer-events-none"
        />
      )}

      <div className="w-full h-full rounded-[13px] overflow-hidden bg-white relative z-10">
        {step === 1 && (
          <>
            {/* Step 1: Lush pasture & feed preparation live video crop + falling grass motion */}
            <video
              src={RGF_CARTOON_GOATS_VIDEO}
              autoPlay
              loop
              muted
              playsInline
              poster={RGF_ROYAL_LOGO_BANNER}
              className="w-full h-full object-cover object-left scale-125"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#14532d]/40 via-transparent to-transparent" />
            <svg
              viewBox="0 0 60 60"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <g className="rgf-anim-hay-1">
                <path d="M18 4 Q22 14 20 26" stroke="#86efac" strokeWidth="3.5" strokeLinecap="round" fill="none" />
                <path d="M29 2 Q28 13 30 24" stroke="#fde047" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              </g>
              <g className="rgf-anim-hay-2">
                <path d="M40 5 Q38 16 39 26" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" fill="none" />
              </g>
            </svg>
            <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-white/95 border border-[#4ade80] flex items-center justify-center shadow-2xs">
              <Sparkles className="w-2.5 h-2.5 text-[#16a34a]" />
            </span>
          </>
        )}

        {step === 2 && (
          <>
            {/* Step 2: Live grazing cartoon goats close-up + floating heart */}
            <video
              src={RGF_CARTOON_GOATS_VIDEO}
              autoPlay
              loop
              muted
              playsInline
              poster={RGF_ROYAL_LOGO_BANNER}
              className="w-full h-full object-cover object-center scale-115"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0369a1]/25 via-transparent to-transparent" />
            <Heart
              className="w-3.5 h-3.5 fill-rose-500 text-white absolute top-1 right-1 rgf-anim-heart drop-shadow-sm"
              aria-hidden="true"
            />
          </>
        )}

        {step === 3 && (
          <>
            {/* Step 3: Live farmer milking & health check close-up + animated ECG line */}
            <video
              src={RGF_CARTOON_GOATS_VIDEO}
              autoPlay
              loop
              muted
              playsInline
              poster={RGF_ROYAL_LOGO_BANNER}
              className="w-full h-full object-cover object-right scale-115"
            />
            <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#1e1b4b]/80 via-[#1e1b4b]/40 to-transparent flex items-end px-1 pb-0.5">
              <svg viewBox="0 0 60 16" className="w-full h-3.5" aria-hidden="true">
                <polyline
                  points="2,10 14,10 19,3 24,14 29,6 34,10 58,10"
                  fill="none"
                  stroke="#4ade80"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="rgf-anim-ecg"
                />
              </svg>
            </div>
            <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#16a34a] border border-white flex items-center justify-center shadow-2xs">
              <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
            </span>
          </>
        )}

        {step === 4 && (
          <>
            {/* Step 4: Crystal-clear RGF Royal Goat Farm Logo in smooth motion + gold RM coin */}
            <img
              src={RGF_ROYAL_LOGO_BANNER}
              alt="RGF Royal Goat Farm Logo"
              className="w-full h-full object-cover object-top rgf-logo-kenburns"
            />
            <span className="rgf-sheen-fast" aria-hidden="true" />
            <span className="absolute -bottom-0.5 -right-0.5 px-1 py-0.5 rounded-full bg-gradient-to-b from-[#fef9c3] to-[#f59e0b] border border-[#92400e] text-[#451a03] text-[7.5px] font-black shadow-sm rgf-coin-pop leading-none">
              RM
            </span>
          </>
        )}
      </div>
    </div>
  );
};

interface AnimatedTaskLiveStageProps {
  step: TaskAnimStep;
  done: boolean;
  rewardAmount: number;
  title: string;
  subtitle: string;
  progressPct: number;
}

/**
 * Full widescreen bright-pastel 3D motion stage for Daily Task Processing.
 * Combines the real uploaded 3D cartoon goats grazing/milking video AND the
 * ultra-clear RGF Royal Goat Farm logo banner in silky 60fps motion — zero
 * clipping, zero dark wash over the logo or goats.
 */
export const AnimatedTaskLiveStage: React.FC<AnimatedTaskLiveStageProps> = ({
  step,
  done,
  rewardAmount,
  title,
  subtitle,
  progressPct
}) => {
  const activeStep: TaskAnimStep = done ? 4 : step;

  const stageTheme =
    activeStep === 1
      ? {
          card: 'border-[#4ade80] border-b-[#16a34a] bg-gradient-to-b from-white via-[#f0fdf4] to-[#dcfce7]',
          pill: 'bg-white/92 text-[#065f46] border-[#4ade80]',
          reward: 'from-[#fef9c3] to-[#fde047] text-[#78350f] border-[#f59e0b]',
          titleColor: 'text-[#065f46]',
          subColor: 'text-[#15803d]',
          bar: 'from-[#4ade80] via-[#16a34a] to-[#fde047]',
          videoPos: 'object-left'
        }
      : activeStep === 2
      ? {
          card: 'border-[#38bdf8] border-b-[#0284c7] bg-gradient-to-b from-white via-[#f0f9ff] to-[#dcfce7]',
          pill: 'bg-white/92 text-[#0c4a6e] border-[#38bdf8]',
          reward: 'from-[#e0f2fe] to-[#bae6fd] text-[#0c4a6e] border-[#38bdf8]',
          titleColor: 'text-[#0c4a6e]',
          subColor: 'text-[#0369a1]',
          bar: 'from-[#38bdf8] via-[#22c55e] to-[#0284c7]',
          videoPos: 'object-center'
        }
      : activeStep === 3
      ? {
          card: 'border-[#818cf8] border-b-[#4f46e5] bg-gradient-to-b from-white via-[#eef2ff] to-[#e0f2fe]',
          pill: 'bg-white/92 text-[#312e81] border-[#818cf8]',
          reward: 'from-[#e0e7ff] to-[#c7d2fe] text-[#312e81] border-[#818cf8]',
          titleColor: 'text-[#312e81]',
          subColor: 'text-[#4338ca]',
          bar: 'from-[#818cf8] via-[#38bdf8] to-[#22c55e]',
          videoPos: 'object-right'
        }
      : {
          card: 'border-[#fbbf24] border-b-[#16a34a] bg-gradient-to-b from-white via-[#fefce8] to-[#dcfce7]',
          pill: 'bg-white/95 text-[#065f46] border-[#4ade80]',
          reward: 'from-[#fef9c3] to-[#fde047] text-[#78350f] border-[#d97706]',
          titleColor: 'text-[#065f46]',
          subColor: 'text-[#3f5949]',
          bar: 'from-[#22c55e] via-[#fde047] to-[#16a34a]',
          videoPos: 'object-center'
        };

  return (
    <div
      className={`rounded-3xl overflow-hidden border-2 border-b-[5px] shadow-md transition-all duration-500 ${stageTheme.card}`}
    >
      {/* Clean unclipped visual media window — NO text covering the goat face or RGF logo */}
      <div className="relative w-full aspect-[16/10] bg-[#ecfdf5] overflow-hidden">
        {done || activeStep === 4 ? (
          <>
            {/* Verified / Step 4: Crystal-clear RGF Royal Goat Farm Logo Banner in gentle Ken-Burns motion */}
            <img
              src={RGF_ROYAL_LOGO_BANNER}
              alt="RGF Royal Goat Farm Official Banner"
              className="w-full h-full object-cover object-center rgf-logo-kenburns"
            />
            <span className="rgf-sheen-fast" aria-hidden="true" />

            {/* Soft sparkles around corners */}
            <Sparkles
              className="w-5 h-5 text-[#fde047] drop-shadow-md absolute top-11 left-3 rgf-anim-sparkle pointer-events-none"
              aria-hidden="true"
            />
            <Sparkles
              className="w-4 h-4 text-white drop-shadow-md absolute bottom-3 left-4 rgf-anim-sparkle-delay pointer-events-none"
              aria-hidden="true"
            />

            {/* Mini Live Cartoon Goat Video Picture-in-Picture Badge */}
            <div className="absolute bottom-2.5 right-2.5 w-[92px] h-[54px] rounded-xl overflow-hidden border-2 border-white shadow-lg ring-2 ring-[#4ade80]/70 bg-[#052e16]">
              <video
                src={RGF_CARTOON_GOATS_VIDEO}
                autoPlay
                loop
                muted
                playsInline
                poster={RGF_ROYAL_LOGO_BANNER}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-1 left-1 px-1.5 py-[1px] rounded-full bg-black/60 text-white text-[7px] font-black flex items-center gap-0.5 leading-none">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80] animate-pulse" />
                LIVE
              </span>
            </div>
          </>
        ) : (
          <>
            {/* Steps 1–3: Full-bleed live looping 3D cartoon goats grazing & farmer milking video */}
            <video
              src={RGF_CARTOON_GOATS_VIDEO}
              autoPlay
              loop
              muted
              playsInline
              poster={RGF_ROYAL_LOGO_BANNER}
              className={`w-full h-full object-cover transition-all duration-700 ${stageTheme.videoPos}`}
            />
            <span className="rgf-sheen-fast" aria-hidden="true" />

            {/* Floating RGF Royal Goat Farm Circular Motion Logo Emblem */}
            <div className="absolute bottom-2.5 right-2.5 rgf-logo-float">
              <div className="relative w-14 h-14 flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#fde047] via-[#4ade80] to-[#38bdf8] rgf-halo-spin opacity-95 shadow-md"
                />
                <div className="relative w-[50px] h-[50px] rounded-full overflow-hidden border-2 border-white bg-white shadow-inner">
                  <img
                    src={RGF_ROYAL_LOGO_BANNER}
                    alt="RGF Royal Goat Farm"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {/* Crisp Top-Left Live Status Pill */}
        <div
          className={`absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full backdrop-blur-xs border text-[9.5px] font-black shadow-sm ${stageTheme.pill}`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              done ? 'bg-[#16a34a]' : 'bg-red-500 animate-ping'
            }`}
          />
          <span>{done ? 'VERIFIED · 100%' : `LIVE ACTION · ${progressPct}%`}</span>
        </div>

        {/* Crisp Top-Right Reward / Step Pill */}
        <span
          className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-gradient-to-b border text-[9.5px] font-black shadow-sm ${stageTheme.reward}`}
        >
          {done ? `+RM ${rewardAmount.toFixed(2)}` : `STEP ${activeStep} / 4`}
        </span>
      </div>

      {/* Bright Pastel Glossy Caption & Shimmer Progress Footer (Zero obstruction!) */}
      <div className="px-3.5 py-3 space-y-2 border-t border-white/80">
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <p className={`text-[14px] font-black leading-tight ${stageTheme.titleColor}`}>
              {done ? 'Goat Feeding Task Verified!' : title}
            </p>
            <p className={`text-[10.5px] font-semibold mt-0.5 leading-snug ${stageTheme.subColor}`}>
              {done
                ? `Royal goat rewarded & RM ${rewardAmount.toFixed(2)} credited to your RM Wallet`
                : subtitle}
            </p>
          </div>
          {done && (
            <span className="shrink-0 w-9 h-9 rounded-2xl bg-gradient-to-b from-[#fef9c3] to-[#fde047] border border-[#f59e0b] border-b-[3px] border-b-[#d97706] flex items-center justify-center text-[#78350f] text-[10px] font-black rgf-coin-pop shadow-xs">
              +RM
            </span>
          )}
        </div>

        <div className="h-2.5 w-full rounded-full bg-white border border-[#cde0d1] overflow-hidden p-[1px] shadow-inner">
          <div
            className={`h-full rounded-full bg-gradient-to-r rgf-progress-shimmer transition-all duration-700 ${stageTheme.bar}`}
            style={{ width: `${Math.max(10, progressPct)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
