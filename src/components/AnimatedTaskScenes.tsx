import React from 'react';

export type TaskAnimStep = 1 | 2 | 3 | 4;

interface AnimatedTaskIconProps {
  step: TaskAnimStep;
  active?: boolean;
  completed?: boolean;
}

/**
 * Compact live animated goat scene icon matching each exact Daily Task step text:
 * 1: Fresh grass & hay dropping into wooden feed trough (Feed Preparation)
 * 2: Goat nodding head & chewing green grass with wagging tail + heart (Royal Goat Feeding)
 * 3: Healthy goat with live ECG pulse & rising foaming milk pail (Health & Milk Log)
 * 4: Crowned royal goat jumping joyfully with spinning RM coin & sparkles (Reward Disbursed)
 */
export const AnimatedTaskStepIcon: React.FC<AnimatedTaskIconProps> = ({
  step,
  active = false,
  completed = false
}) => {
  const frameClass = active
    ? step === 1
      ? 'from-[#4ade80] via-[#16a34a] to-[#0f766e] shadow-md ring-2 ring-[#22c55e]/50'
      : step === 2
      ? 'from-[#38bdf8] via-[#16a34a] to-[#065f46] shadow-md ring-2 ring-[#38bdf8]/50'
      : step === 3
      ? 'from-[#60a5fa] via-[#4f46e5] to-[#0f766e] shadow-md ring-2 ring-[#60a5fa]/50'
      : 'from-[#fde047] via-[#f59e0b] to-[#16a34a] shadow-md ring-2 ring-[#facc15]/60'
    : completed
    ? 'from-[#86efac] via-[#22c55e] to-[#15803d]'
    : 'from-[#cbd5e1] to-[#94a3b8]';

  return (
    <div
      className={`w-[58px] h-[58px] rounded-2xl p-[2.5px] bg-gradient-to-br shrink-0 transition-all duration-300 ${frameClass}`}
    >
      <div className="w-full h-full rounded-[13px] overflow-hidden bg-white relative">
        <TaskSceneSvg step={step} compact />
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
 * Full widescreen "Task Text → Live Animated Goat Video" stage shown at the top
 * of the Daily Task Processing screen.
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
  const stageBadge =
    activeStep === 1
      ? 'bg-[#16a34a] text-white'
      : activeStep === 2
      ? 'bg-[#0284c7] text-white'
      : activeStep === 3
      ? 'bg-[#4f46e5] text-white'
      : 'bg-[#eab308] text-[#451a03]';

  const stageBorder =
    activeStep === 1
      ? 'border-[#4ade80] border-b-[#15803d]'
      : activeStep === 2
      ? 'border-[#38bdf8] border-b-[#0369a1]'
      : activeStep === 3
      ? 'border-[#818cf8] border-b-[#3730a3]'
      : 'border-[#facc15] border-b-[#b45309]';

  return (
    <div
      className={`rounded-3xl overflow-hidden border-2 border-b-[5px] bg-white shadow-lg transition-all duration-500 ${stageBorder}`}
    >
      <div className="relative h-44 w-full overflow-hidden">
        <TaskSceneSvg step={activeStep} rewardAmount={rewardAmount} />

        {/* Live Video Status Pill */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#052e16]/75 backdrop-blur-xs text-white text-[9.5px] font-black shadow-sm">
          <span
            className={`w-2 h-2 rounded-full ${
              done ? 'bg-[#4ade80]' : 'bg-red-500 animate-ping'
            }`}
          />
          <span>{done ? 'VERIFIED · 100%' : `LIVE ACTION · ${progressPct}%`}</span>
        </div>

        <span
          className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full text-[9.5px] font-black shadow-sm ${stageBadge}`}
        >
          {done ? `+RM ${rewardAmount.toFixed(2)}` : `STEP ${activeStep} / 4`}
        </span>

        {/* Bottom Caption Overlay */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-[#052e16]/90 via-[#052e16]/55 to-transparent px-3.5 pb-2.5 pt-7 text-white">
          <p className="text-[14px] font-black leading-tight rgf-magic-gold">
            {done ? 'Goat Feeding Task Verified!' : title}
          </p>
          <p className="text-[10.5px] text-emerald-50/95 font-semibold mt-0.5 leading-snug">
            {done
              ? `Royal goat rewarded & RM ${rewardAmount.toFixed(2)} credited to your RM Wallet`
              : subtitle}
          </p>
          <div className="mt-2 h-2 w-full rounded-full bg-white/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4ade80] via-[#fde047] to-[#22c55e] transition-all duration-700"
              style={{ width: `${Math.max(8, progressPct)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const TaskSceneSvg: React.FC<{
  step: TaskAnimStep;
  compact?: boolean;
  rewardAmount?: number;
}> = ({ step, compact = false, rewardAmount = 0 }) => {
  if (step === 1) {
    // STEP 1: FEED PREPARATION — Fresh grass & golden hay dropping into wooden trough
    return (
      <svg
        viewBox={compact ? '0 0 80 80' : '0 0 320 176'}
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid slice"
        aria-label="Feed preparation animation"
      >
        <defs>
          <linearGradient id={`sky1-${compact}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="62%" stopColor="#dcfce7" />
            <stop offset="100%" stopColor="#86efac" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill={`url(#sky1-${compact})`} />

        {compact ? (
          <g>
            {/* Ground hill */}
            <ellipse cx="40" cy="76" rx="52" ry="18" fill="#22c55e" />
            {/* Falling grass & hay stalks */}
            <g className="rgf-anim-hay-1">
              <path d="M26 12 Q30 22 33 34" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" fill="none" />
              <path d="M35 8 Q34 20 37 32" stroke="#eab308" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </g>
            <g className="rgf-anim-hay-2">
              <path d="M47 10 Q44 22 44 35" stroke="#15803d" strokeWidth="4" strokeLinecap="round" fill="none" />
              <path d="M55 15 Q50 24 48 35" stroke="#facc15" strokeWidth="3" strokeLinecap="round" fill="none" />
            </g>
            {/* Wooden feed trough */}
            <rect x="14" y="45" width="52" height="19" rx="5" fill="#92400e" stroke="#451a03" strokeWidth="2" />
            <rect x="18" y="49" width="44" height="5" rx="2" fill="#b45309" />
            {/* Fresh green mound in trough */}
            <path
              d="M16 46 Q27 33 40 38 Q52 31 64 46 Z"
              fill="#16a34a"
              stroke="#14532d"
              strokeWidth="1.5"
              className="rgf-anim-mound"
            />
            <path d="M28 43 Q35 37 44 43" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            {/* Sparkle */}
            <circle cx="62" cy="24" r="3" fill="#fde047" className="rgf-anim-sparkle" />
            <circle cx="18" cy="28" r="2.2" fill="#ffffff" className="rgf-anim-sparkle-delay" />
          </g>
        ) : (
          <g>
            {/* Sun & cloud */}
            <circle cx="272" cy="36" r="18" fill="#fde047" className="rgf-anim-pulse-soft" />
            <g className="rgf-anim-cloud">
              <ellipse cx="86" cy="36" rx="22" ry="10" fill="#ffffff" opacity="0.9" />
              <circle cx="78" cy="30" r="10" fill="#ffffff" opacity="0.9" />
              <circle cx="94" cy="30" r="12" fill="#ffffff" opacity="0.9" />
            </g>
            {/* Rolling hills */}
            <path d="M0 118 Q85 88 180 112 T320 100 L320 176 L0 176 Z" fill="#4ade80" />
            <path d="M0 132 Q120 108 240 128 T320 120 L320 176 L0 176 Z" fill="#16a34a" />
            {/* Cute watching goat on the left */}
            <g transform="translate(56, 76)" className="rgf-anim-bob-gentle">
              <ellipse cx="22" cy="40" rx="18" ry="13" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
              <line x1="12" y1="50" x2="10" y2="66" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="30" y1="50" x2="32" y2="66" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="38" cy="24" r="11" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
              <path d="M34 15 Q32 6 38 11" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <ellipse cx="28" cy="26" rx="5" ry="3" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.5" className="rgf-anim-ear" />
              <circle cx="42" cy="22" r="2" fill="#0f172a" />
              <circle cx="47" cy="26" r="1.5" fill="#fb7185" />
            </g>
            {/* Falling fresh grass & hay mixer */}
            <g className="rgf-anim-hay-1">
              <path d="M168 18 Q174 44 178 74" stroke="#15803d" strokeWidth="7" strokeLinecap="round" fill="none" />
              <path d="M188 12 Q184 42 188 76" stroke="#facc15" strokeWidth="5.5" strokeLinecap="round" fill="none" />
            </g>
            <g className="rgf-anim-hay-2">
              <path d="M210 16 Q204 42 200 76" stroke="#22c55e" strokeWidth="6.5" strokeLinecap="round" fill="none" />
              <path d="M226 24 Q216 48 212 76" stroke="#eab308" strokeWidth="5" strokeLinecap="round" fill="none" />
            </g>
            {/* Big Wooden Trough */}
            <rect x="136" y="92" width="128" height="36" rx="9" fill="#92400e" stroke="#451a03" strokeWidth="3" />
            <rect x="142" y="100" width="116" height="8" rx="4" fill="#b45309" />
            <path
              d="M140 94 Q170 64 200 76 Q230 60 260 94 Z"
              fill="#16a34a"
              stroke="#052e16"
              strokeWidth="2.5"
              className="rgf-anim-mound"
            />
            <path d="M164 88 Q186 74 214 86" stroke="#fde047" strokeWidth="4" strokeLinecap="round" fill="none" />
            <circle cx="242" cy="54" r="5" fill="#fde047" className="rgf-anim-sparkle" />
            <circle cx="152" cy="48" r="4" fill="#ffffff" className="rgf-anim-sparkle-delay" />
          </g>
        )}
      </svg>
    );
  }

  if (step === 2) {
    // STEP 2: ROYAL GOAT FEEDING — Goat bobbing head & chewing green grass with wagging tail + heart
    return (
      <svg
        viewBox={compact ? '0 0 80 80' : '0 0 320 176'}
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid slice"
        aria-label="Goat grazing and chewing animation"
      >
        <defs>
          <linearGradient id={`sky2-${compact}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#93c5fd" />
            <stop offset="60%" stopColor="#dcfce7" />
            <stop offset="100%" stopColor="#4ade80" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill={`url(#sky2-${compact})`} />

        {compact ? (
          <g>
            <ellipse cx="40" cy="76" rx="52" ry="18" fill="#16a34a" />
            {/* Grass trough right */}
            <path d="M40 58 Q52 44 68 58 Z" fill="#15803d" stroke="#052e16" strokeWidth="1.5" />
            <rect x="38" y="57" width="32" height="10" rx="3" fill="#92400e" />
            {/* Animated munching goat */}
            <g className="rgf-anim-tail" style={{ transformOrigin: '16px 46px' }}>
              <path d="M16 46 Q8 40 12 35" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            </g>
            <ellipse cx="28" cy="48" rx="14" ry="10" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
            <line x1="20" y1="56" x2="19" y2="68" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
            <line x1="35" y1="56" x2="36" y2="68" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
            {/* Nodding/chewing head */}
            <g className="rgf-anim-eat-nod" style={{ transformOrigin: '36px 44px' }}>
              <circle cx="44" cy="36" r="10" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
              <path d="M41 27 Q39 20 45 24" stroke="#b45309" strokeWidth="2.2" strokeLinecap="round" fill="none" />
              <circle cx="47" cy="34" r="1.8" fill="#0f172a" />
              <path d="M49 41 L57 44" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            {/* Happy floating heart */}
            <path
              d="M54 20 C54 16 48 16 48 21 C48 25 54 29 54 29 C54 29 60 25 60 21 C60 16 54 16 54 20 Z"
              fill="#f43f5e"
              className="rgf-anim-heart"
            />
          </g>
        ) : (
          <g>
            <path d="M0 116 Q95 92 200 116 T320 104 L320 176 L0 176 Z" fill="#4ade80" />
            <path d="M0 132 Q110 114 230 134 T320 124 L320 176 L0 176 Z" fill="#15803d" />
            {/* Wooden Grass Trough */}
            <path d="M180 122 Q220 74 268 122 Z" fill="#16a34a" stroke="#052e16" strokeWidth="2.5" />
            <path d="M196 114 Q220 90 248 112" stroke="#fde047" strokeWidth="4" strokeLinecap="round" fill="none" />
            <rect x="174" y="114" width="102" height="24" rx="6" fill="#92400e" stroke="#451a03" strokeWidth="2.5" />
            {/* Main Animated Grazing Goat */}
            <g transform="translate(66, 52)">
              <g className="rgf-anim-tail" style={{ transformOrigin: '26px 56px' }}>
                <path d="M26 56 Q8 42 18 32" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" fill="none" />
              </g>
              <ellipse cx="64" cy="58" rx="40" ry="26" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
              {/* Brown Boer patch */}
              <ellipse cx="52" cy="54" rx="16" ry="12" fill="#b45309" opacity="0.22" />
              <line x1="40" y1="80" x2="36" y2="106" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
              <line x1="58" y1="80" x2="60" y2="106" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
              <line x1="84" y1="80" x2="88" y2="106" stroke="#1e293b" strokeWidth="6" strokeLinecap="round" />
              <g className="rgf-anim-eat-nod" style={{ transformOrigin: '92px 48px' }}>
                <path d="M88 48 L112 36" stroke="#ffffff" strokeWidth="18" strokeLinecap="round" />
                <circle cx="120" cy="36" r="20" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
                <path d="M112 18 Q108 4 120 12" stroke="#92400e" strokeWidth="4.5" strokeLinecap="round" fill="none" />
                <path d="M126 18 Q132 5 138 14" stroke="#92400e" strokeWidth="4" strokeLinecap="round" fill="none" />
                <ellipse cx="102" cy="36" rx="10" ry="5" fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" className="rgf-anim-ear" />
                <circle cx="127" cy="32" r="3" fill="#0f172a" />
                <circle cx="135" cy="41" r="3" fill="#fb7185" />
                <path d="M134 48 L150 56" stroke="#16a34a" strokeWidth="4.5" strokeLinecap="round" />
              </g>
            </g>
            {/* Floating Hearts & Yum Particles */}
            <path
              d="M206 48 C206 40 194 40 194 49 C194 57 206 64 206 64 C206 64 218 57 218 49 C218 40 206 40 206 48 Z"
              fill="#f43f5e"
              className="rgf-anim-heart"
            />
            <circle cx="238" cy="64" r="5" fill="#fde047" className="rgf-anim-sparkle" />
          </g>
        )}
      </svg>
    );
  }

  if (step === 3) {
    // STEP 3: HEALTH & MILK LOG — Rising foaming milk pail + glowing heart/ECG pulse
    return (
      <svg
        viewBox={compact ? '0 0 80 80' : '0 0 320 176'}
        className="w-full h-full block"
        preserveAspectRatio="xMidYMid slice"
        aria-label="Health check and milk collection animation"
      >
        <defs>
          <linearGradient id={`sky3-${compact}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dbeafe" />
            <stop offset="65%" stopColor="#e0e7ff" />
            <stop offset="100%" stopColor="#bbf7d0" />
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill={`url(#sky3-${compact})`} />

        {compact ? (
          <g>
            {/* Rising ECG Pulse Line */}
            <polyline
              points="4,22 18,22 23,12 29,30 35,16 40,22 76,22"
              fill="none"
              stroke="#10b981"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="rgf-anim-ecg"
            />
            {/* Milk Pail filling smoothly */}
            <rect x="20" y="34" width="38" height="36" rx="7" fill="#cbd5e1" stroke="#334155" strokeWidth="2.5" />
            <rect
              x="23"
              y="44"
              width="32"
              height="23"
              rx="4"
              fill="#ffffff"
              className="rgf-anim-milk-rise"
              style={{ transformOrigin: '39px 67px' }}
            />
            <ellipse cx="39" cy="36" rx="19" ry="5" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
            {/* Bubbles */}
            <circle cx="32" cy="48" r="2.8" fill="#bae6fd" className="rgf-anim-bubble" />
            <circle cx="46" cy="52" r="2.2" fill="#bae6fd" className="rgf-anim-bubble-delay" />
            {/* Small check badge */}
            <circle cx="62" cy="56" r="10" fill="#16a34a" stroke="#ffffff" strokeWidth="2" />
            <path d="M58 56 L61 59 L67 52" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
        ) : (
          <g>
            <path d="M0 126 Q160 108 320 126 L320 176 L0 176 Z" fill="#34d399" opacity="0.45" />
            {/* Live ECG Health Monitor Banner */}
            <rect x="34" y="28" width="142" height="58" rx="14" fill="#064e3b" stroke="#34d399" strokeWidth="2.5" />
            <polyline
              points="46,60 72,60 82,40 94,76 106,46 116,60 162,60"
              fill="none"
              stroke="#4ade80"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="rgf-anim-ecg"
            />
            <circle cx="156" cy="42" r="5" fill="#f43f5e" className="rgf-anim-pulse-soft" />
            {/* Animated Gleaming Milk Pail */}
            <g transform="translate(200, 38)">
              <rect x="0" y="14" width="76" height="72" rx="14" fill="#e2e8f0" stroke="#334155" strokeWidth="3" />
              <rect
                x="6"
                y="26"
                width="64"
                height="54"
                rx="8"
                fill="#ffffff"
                className="rgf-anim-milk-rise"
                style={{ transformOrigin: '38px 80px' }}
              />
              <ellipse cx="38" cy="18" rx="38" ry="10" fill="#f8fafc" stroke="#334155" strokeWidth="2.5" />
              <circle cx="24" cy="46" r="5" fill="#bae6fd" className="rgf-anim-bubble" />
              <circle cx="50" cy="54" r="4" fill="#bae6fd" className="rgf-anim-bubble-delay" />
              <circle cx="72" cy="70" r="16" fill="#16a34a" stroke="#ffffff" strokeWidth="3" />
              <path d="M64 70 L70 76 L80 64" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </g>
            {/* Friendly healthy goat peeking */}
            <g transform="translate(48, 86)" className="rgf-anim-bob-gentle">
              <circle cx="26" cy="22" r="18" fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
              <path d="M18 6 Q15 -4 24 2" stroke="#b45309" strokeWidth="3" strokeLinecap="round" fill="none" />
              <circle cx="32" cy="19" r="2.8" fill="#0f172a" />
              <circle cx="38" cy="26" r="2.5" fill="#fb7185" />
            </g>
          </g>
        )}
      </svg>
    );
  }

  // STEP 4: TASK VERIFIED & REWARD DISBURSED — Crowned royal goat jumping + spinning gold RM coins + confetti!
  return (
    <svg
      viewBox={compact ? '0 0 80 80' : '0 0 320 176'}
      className="w-full h-full block"
      preserveAspectRatio="xMidYMid slice"
      aria-label="Reward credited celebration animation"
    >
      <defs>
        <linearGradient id={`sky4-${compact}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#064e3b" />
          <stop offset="55%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      <rect width="100%" height="100%" fill={`url(#sky4-${compact})`} />

      {compact ? (
        <g>
          {/* Radiant gold halo */}
          <circle cx="40" cy="44" r="28" fill="#facc15" opacity="0.22" className="rgf-anim-pulse-soft" />
          {/* Confetti pops */}
          <circle cx="14" cy="18" r="3" fill="#f43f5e" className="rgf-anim-sparkle" />
          <circle cx="66" cy="20" r="3" fill="#38bdf8" className="rgf-anim-sparkle-delay" />
          <circle cx="68" cy="46" r="2.5" fill="#fde047" className="rgf-anim-sparkle" />
          <circle cx="12" cy="52" r="2.5" fill="#a78bfa" className="rgf-anim-sparkle-delay" />
          {/* Spinning RM coin arcing up */}
          <g className="rgf-anim-coin-arc">
            <circle cx="58" cy="28" r="10" fill="#facc15" stroke="#92400e" strokeWidth="2" />
            <text x="58" y="31.5" textAnchor="middle" fontSize="8" fontWeight="900" fill="#451a03">
              RM
            </text>
          </g>
          {/* Happy crowned bouncing goat */}
          <g className="rgf-anim-goat-jump">
            <circle cx="34" cy="46" r="15" fill="#ffffff" stroke="#052e16" strokeWidth="2" />
            <path d="M23 32 L27 22 L34 29 L41 22 L45 32 Z" fill="#facc15" stroke="#92400e" strokeWidth="1.5" />
            <circle cx="29" cy="44" r="2" fill="#0f172a" />
            <circle cx="39" cy="44" r="2" fill="#0f172a" />
            <path d="M30 51 Q34 55 38 51" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        </g>
      ) : (
        <g>
          <circle cx="160" cy="88" r="76" fill="#fde047" opacity="0.16" className="rgf-anim-pulse-soft" />
          {/* Confetti */}
          <circle cx="48" cy="42" r="6" fill="#f43f5e" className="rgf-anim-sparkle" />
          <circle cx="272" cy="44" r="6" fill="#38bdf8" className="rgf-anim-sparkle-delay" />
          <circle cx="88" cy="28" r="5" fill="#fde047" className="rgf-anim-sparkle" />
          <circle cx="232" cy="30" r="5" fill="#c084fc" className="rgf-anim-sparkle-delay" />
          {/* Joyful Crowned Goat Center */}
          <g transform="translate(106, 26)" className="rgf-anim-goat-jump">
            <circle cx="54" cy="54" r="34" fill="#ffffff" stroke="#052e16" strokeWidth="3" />
            <path d="M28 24 L38 2 L54 18 L70 2 L80 24 Z" fill="#facc15" stroke="#92400e" strokeWidth="2.5" />
            <circle cx="42" cy="50" r="4" fill="#0f172a" />
            <circle cx="66" cy="50" r="4" fill="#0f172a" />
            <circle cx="35" cy="58" r="4" fill="#fb7185" opacity="0.7" />
            <circle cx="73" cy="58" r="4" fill="#fb7185" opacity="0.7" />
            <path d="M44 64 Q54 74 64 64" stroke="#0f172a" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          </g>
          {/* Left & Right Gold RM Coins */}
          <g className="rgf-anim-coin-arc">
            <circle cx="74" cy="78" r="22" fill="#facc15" stroke="#92400e" strokeWidth="3" />
            <text x="74" y="83" textAnchor="middle" fontSize="13" fontWeight="900" fill="#451a03">
              RM
            </text>
          </g>
          <g className="rgf-anim-coin-arc-delay">
            <circle cx="246" cy="72" r="20" fill="#fde047" stroke="#92400e" strokeWidth="3" />
            <text x="246" y="77" textAnchor="middle" fontSize="11" fontWeight="900" fill="#451a03">
              {rewardAmount > 0 ? `+${rewardAmount.toFixed(0)}` : 'WIN'}
            </text>
          </g>
        </g>
      )}
    </svg>
  );
};
