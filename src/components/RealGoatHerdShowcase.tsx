import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { LOGOS } from '../types/rgf';

interface RealGoatHerdShowcaseProps {
  activePlanName: string;
  stockLabel: string;
  feedingRoundsDone: number;
  maxFeedingRounds: number;
  canProcessPlanWork: boolean;
  activeTaskReward: number;
}

const HERD_PADDOCKS = [
  {
    id: 'pasture-main',
    title: 'Main Boer & Saanen Pasture',
    shortLabel: '5-Goat Herd',
    countBadge: 'Boer • Saanen',
    src: LOGOS.goatFarmWide,
    animClass: 'animate-herd-breath',
    delay: '0s',
  },
  {
    id: 'barn-dairy',
    title: 'Royal Dairy Barn Herd',
    shortLabel: 'Dairy Barn',
    countBadge: 'Fresh Milk Flock',
    src: LOGOS.rgfSilhouettes,
    animClass: 'animate-float-gentle',
    delay: '0.6s',
  },
  {
    id: 'meadow-reserve',
    title: 'Meadow Grazing Paddock',
    shortLabel: 'Meadow Flock',
    countBadge: 'Grazing Goats',
    src: LOGOS.emeraldMeadowCrest,
    animClass: 'animate-herd-sway',
    delay: '1.1s',
  },
  {
    id: 'sunset-breeding',
    title: 'Sunset Breeding Flock',
    shortLabel: 'Sunset Barn',
    countBadge: 'Pedigree Herd',
    src: LOGOS.sunsetBarnCrest,
    animClass: 'animate-herd-breath',
    delay: '1.7s',
  },
  {
    id: 'happy-farm',
    title: 'Sunlit Happy Goat Farm',
    shortLabel: 'Royal Estate',
    countBadge: 'Healthy Stock',
    src: LOGOS.goldLaurelBadge,
    animClass: 'animate-float-gentle',
    delay: '2.1s',
  },
];

export const RealGoatHerdShowcase: React.FC<RealGoatHerdShowcaseProps> = ({
  activePlanName,
  stockLabel,
  feedingRoundsDone,
  maxFeedingRounds,
  canProcessPlanWork,
  activeTaskReward,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [feedBurst, setFeedBurst] = useState<boolean>(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setSelectedIdx((prev) => (prev + 1) % HERD_PADDOCKS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const currentPaddock = HERD_PADDOCKS[selectedIdx];

  const handleTapPasture = () => {
    setFeedBurst(true);
    setTimeout(() => setFeedBurst(false), 950);
  };

  return (
    <div className="bg-gradient-to-b from-[#e8f6eb] to-[#f4faf5] select-none">
      {/* Main Interactive Real Goat Pasture Stage */}
      <div
        onClick={handleTapPasture}
        className="relative w-full h-52 sm:h-56 overflow-hidden bg-[#d9f3de] cursor-pointer group"
        title="Tap to toss fresh grass to your Royal Goat herd"
      >
        <img
          key={currentPaddock.id}
          src={currentPaddock.src}
          alt={currentPaddock.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center animate-ken-burns transition-opacity duration-500"
        />

        {/* Sunlit Warm Gradient & Grass Rim */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#082c16]/70 via-transparent to-[#0f3f22]/25 pointer-events-none" />

        {/* Gliding Pasture Birds */}
        <svg
          viewBox="0 0 120 40"
          className="absolute top-3 right-14 w-16 h-6 pointer-events-none animate-bird-glide opacity-80"
          aria-hidden="true"
        >
          <path
            d="M12 18 Q18 12 24 18 Q30 12 36 18"
            fill="none"
            stroke="#0f172a"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M46 12 Q51 8 56 12 Q61 8 66 12"
            fill="none"
            stroke="#0f172a"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>

        {/* Swaying Grass Edge at Bottom */}
        <svg
          viewBox="0 0 380 42"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 right-0 w-full h-8 pointer-events-none z-10"
          aria-hidden="true"
        >
          <g className="animate-grass-sway" style={{ transformOrigin: 'bottom center' }}>
            <path
              d="M0 42 L5 18 L11 42 M18 42 L24 14 L30 42 M44 42 L50 20 L56 42 M72 42 L78 14 L84 42 M104 42 L110 20 L116 42 M140 42 L146 15 L152 42 M178 42 L184 19 L190 42 M214 42 L220 14 L226 42 M252 42 L258 20 L264 42 M290 42 L296 15 L302 42 M328 42 L334 19 L340 42 M360 42 L366 16 L372 42"
              fill="#22c55e"
              opacity="0.75"
            />
          </g>
        </svg>

        {/* Top Left Herd Stock Status */}
        <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 bg-white/92 backdrop-blur-xs border border-[#cde0d1] rounded-xl px-2.5 py-1 shadow-xs">
          <span className="w-2 h-2 rounded-full bg-[#16a34a] animate-pulse shrink-0" />
          <span className="text-[10.5px] font-extrabold text-[#14532d] truncate max-w-[195px]">
            {canProcessPlanWork ? stockLabel : '24,500+ Royal Goat Farm Herd'}
          </span>
        </div>

        {/* Top Right Round Progress Badge */}
        <div className="absolute top-2.5 right-2.5 z-10 bg-[#14532d]/90 backdrop-blur-xs border border-amber-300/60 text-white rounded-xl px-2.5 py-1 text-[10.5px] font-extrabold tabular-nums shadow-xs">
          {canProcessPlanWork
            ? `${feedingRoundsDone}/${maxFeedingRounds} Fed`
            : 'Plan Required'}
        </div>

        {/* Interactive Feed Burst Sparkle Feedback */}
        {feedBurst && (
          <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none animate-pop-in">
            <span className="bg-[#16a34a] text-white border-2 border-[#fde047] px-3.5 py-1.5 rounded-full text-xs font-extrabold shadow-lg inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Fresh Grass &amp; Feed Scattered!
            </span>
          </div>
        )}

        {/* Bottom Caption Overlay */}
        <div className="absolute bottom-2.5 left-3 right-3 z-20 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            <p className="text-[12px] font-extrabold leading-tight drop-shadow-xs truncate">
              {currentPaddock.title}
            </p>
            <p className="text-[10px] text-emerald-100 font-semibold truncate">
              {canProcessPlanWork
                ? `${activePlanName} • RM ${activeTaskReward.toFixed(2)} per round`
                : 'Tap any paddock below to view RGF goats'}
            </p>
          </div>
          <span className="text-[9.5px] font-extrabold bg-black/45 border border-white/25 px-2 py-0.5 rounded-lg shrink-0">
            {currentPaddock.countBadge}
          </span>
        </div>
      </div>

      {/* Multi-Goat Animated Herd Gallery Strip (Many Goats Across Paddocks) */}
      <div className="px-3 py-2.5 border-t border-[#cde0d1] bg-[#edf8ef]">
        <div className="flex items-center justify-between mb-1.5 px-0.5">
          <span className="text-[10.5px] font-extrabold text-[#14532d]">
            Live RGF Multi-Goat Paddocks ({HERD_PADDOCKS.length} Herds Active)
          </span>
          <span className="text-[9.5px] font-bold text-[#4b6355]">
            Tap paddock to focus
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {HERD_PADDOCKS.map((herd, idx) => {
            const isFocused = idx === selectedIdx;
            return (
              <button
                key={herd.id}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`relative rounded-xl overflow-hidden border-2 transition-all bg-white shadow-2xs ${
                  isFocused
                    ? 'border-[#16a34a] ring-2 ring-[#16a34a]/25 -translate-y-0.5'
                    : 'border-[#cde0d1] hover:border-[#86efac]'
                }`}
              >
                <div className="aspect-square w-full overflow-hidden bg-[#f7faf7]">
                  <img
                    src={herd.src}
                    alt={herd.title}
                    referrerPolicy="no-referrer"
                    style={{ animationDelay: herd.delay }}
                    className={`w-full h-full object-cover ${herd.animClass}`}
                  />
                </div>
                <div className="px-1 py-1 bg-white text-center">
                  <span className="text-[8.5px] font-extrabold text-[#132a1c] block truncate leading-tight">
                    {herd.shortLabel}
                  </span>
                </div>
                {isFocused && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#22c55e] border border-white shadow-xs" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
