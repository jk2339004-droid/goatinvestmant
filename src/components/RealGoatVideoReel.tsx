import React, { useEffect, useState } from 'react';
import { ArrowRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { playGoatVoice, playGrassCrunch, playPastureBirdChirp } from '../utils/goatAudio';
import largeGoatFlockImg from '../assets/images/large_goat_flock_pasture_1797508668431.jpg';
import goatsEatingFodderImg from '../assets/images/goats_eating_green_fodder_1797508666823.jpg';
import babyGoatsHillsideImg from '../assets/images/baby_goats_herd_hillside_1797508671695.jpg';
import goatHerdGrazingImg from '../assets/images/goat_herd_grazing_wide_1797506046210.jpg';
import dairyGoatBarnImg from '../assets/images/dairy_goat_barn_wide_1797506045969.jpg';
import babyGoatsMeadowImg from '../assets/images/baby_goats_meadow_wide_1797506048168.jpg';

interface RealGoatVideoReelProps {
  soundEnabled: boolean;
  onToggleSound: (e: React.MouseEvent) => void;
  onOpenIncomePlans: () => void;
}

interface ReelScene {
  id: string;
  image: string;
  caption: string;
  subcaption: string;
  alt: string;
  panClass: string;
}

const REEL_SCENES: ReelScene[] = [
  {
    id: 'flock-morning',
    image: largeGoatFlockImg,
    caption: 'Morning Pasture · 30+ Goats & Baby Kids Grazing',
    subcaption: 'Boer, Saanen & Jamnapari flock feeding across lush open pasture',
    alt: 'Large flock of 30 real goats and baby goat kids grazing across sunlit green grass pasture',
    panClass: 'scale-[1.09] -translate-x-2 -translate-y-1'
  },
  {
    id: 'fodder-orchard',
    image: goatsEatingFodderImg,
    caption: 'Fresh Napier Grass & Tree Leaf Feeding',
    subcaption: 'Adult goats & spotted kids chewing fresh cut fodder under orchard trees',
    alt: 'Dairy goats and young kids eating fresh green Napier grass and tree branches in shaded orchard',
    panClass: 'scale-[1.12] translate-x-2 -translate-y-1.5'
  },
  {
    id: 'hillside-herd',
    image: babyGoatsHillsideImg,
    caption: 'Hillside Trees & Baby Kid Herd',
    subcaption: '20 mixed-breed goats & kids roaming beside leafy green farm trees',
    alt: 'Mixed herd of spotted, brown, white and black goats with baby kids beside sunlit trees',
    panClass: 'scale-[1.1] -translate-x-1.5 translate-y-1'
  },
  {
    id: 'grazing-wide',
    image: goatHerdGrazingImg,
    caption: 'Midday Green Pasture Grazing',
    subcaption: 'Active R1–R6 herd grazing fresh clover in royal ranch paddock',
    alt: 'Mixed Boer and dairy goats grazing fresh green clover',
    panClass: 'scale-[1.11] translate-x-1.5 translate-y-0.5'
  },
  {
    id: 'barn-fodder',
    image: dairyGoatBarnImg,
    caption: 'Wooden Ranch Barn · Daily Ration',
    subcaption: 'Nutritious green leaves & fresh water care across breeding paddocks',
    alt: 'Goats and kids eating fresh fodder next to wooden ranch barn',
    panClass: 'scale-[1.09] -translate-x-2 translate-y-0'
  },
  {
    id: 'stream-kids',
    image: babyGoatsMeadowImg,
    caption: 'Clean Meadow Stream & Reserve Herd',
    subcaption: 'Young goat kids playing & grazing in natural sunlit grass',
    alt: 'Adult goats and small baby kids beside fresh farm stream',
    panClass: 'scale-[1.12] translate-x-1 -translate-y-1'
  }
];

const SCENE_DURATION_SEC = 5;
const TOTAL_DURATION_SEC = REEL_SCENES.length * SCENE_DURATION_SEC; // 30s continuous video loop

export const RealGoatVideoReel: React.FC<RealGoatVideoReelProps> = ({
  soundEnabled,
  onToggleSound,
  onOpenIncomePlans
}) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  const currentSceneIdx = Math.floor(elapsedSec / SCENE_DURATION_SEC) % REEL_SCENES.length;
  const activeScene = REEL_SCENES[currentSceneIdx];
  const progressPercent = Math.min(100, (elapsedSec / TOTAL_DURATION_SEC) * 100);

  // Smooth 10fps documentary timecode ticker
  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 0.1;
        return next >= TOTAL_DURATION_SEC ? 0 : Number(next.toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [isPlaying]);

  // Synchronized organic goat bleats + grass chewing on scene cuts when Sound ON
  useEffect(() => {
    if (!isPlaying || !soundEnabled) return;
    if (currentSceneIdx % 2 === 0) {
      playGoatVoice('adult');
      const t1 = window.setTimeout(() => playGrassCrunch(), 420);
      const t2 = window.setTimeout(() => playGoatVoice('kid'), 1250);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    } else {
      playPastureBirdChirp();
      const t1 = window.setTimeout(() => playGrassCrunch(), 480);
      const t2 = window.setTimeout(() => playPastureBirdChirp(), 1450);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [currentSceneIdx, isPlaying, soundEnabled]);

  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !isPlaying;
    setIsPlaying(next);
    if (next && soundEnabled) {
      playGoatVoice('kid');
    }
  };

  const handleGoatVoiceTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    playGoatVoice(Math.random() < 0.45 ? 'kid' : 'adult');
    window.setTimeout(() => playGrassCrunch(), 320);
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    setElapsedSec(Number((ratio * TOTAL_DURATION_SEC).toFixed(1)));
    if (soundEnabled) {
      playGrassCrunch();
    }
  };

  const formatTime = (sec: number) => {
    const whole = Math.floor(sec);
    const s = String(whole % 60).padStart(2, '0');
    const m = String(Math.floor(whole / 60)).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpenIncomePlans}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenIncomePlans();
        }
      }}
      className="relative w-full h-full overflow-hidden bg-[#0f2918] cursor-pointer select-none focus-visible:outline-none"
    >
      {/* Multi-Scene Cross-Dissolving Real Documentary Motion Video Frames */}
      {REEL_SCENES.map((scene, idx) => {
        const isCurrent = idx === currentSceneIdx;
        return (
          <img
            key={scene.id}
            src={scene.image}
            alt={scene.alt}
            referrerPolicy="no-referrer"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-[2800ms] ease-out ${
              isCurrent
                ? `opacity-100 ${isPlaying ? scene.panClass : 'scale-[1.03]'}`
                : 'opacity-0 scale-100 pointer-events-none'
            }`}
          />
        );
      })}

      {/* Subtle warm sunlight + bottom legibility scrim */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/85 pointer-events-none" />

      {/* Gentle swaying foreground green pasture grass silhouette overlay for depth & real video feel */}
      <svg
        viewBox="0 0 400 28"
        preserveAspectRatio="none"
        className={`absolute bottom-0 inset-x-0 w-full h-6 text-[#14532d]/45 pointer-events-none ${
          isPlaying ? 'animate-grass-sway' : ''
        }`}
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M0,28 L6,12 L11,28 L19,9 L24,28 L33,14 L38,28 L49,10 L56,28 L67,13 L73,28 L86,8 L94,28 L108,15 L115,28 L128,11 L136,28 L152,14 L158,28 L173,9 L181,28 L196,13 L204,28 L219,10 L227,28 L244,15 L252,28 L269,11 L277,28 L294,14 L302,28 L319,9 L328,28 L345,13 L354,28 L371,10 L380,28 L394,14 L400,28 Z"
        />
      </svg>

      {/* Top Video Controls Bar */}
      <div className="absolute top-1.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1 pointer-events-auto">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause goat farm video' : 'Play goat farm video'}
            className="min-h-[26px] px-2 py-0.5 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-xs text-white text-[9.5px] font-bold inline-flex items-center gap-1 border border-white/20 transition whitespace-nowrap shrink-0"
          >
            {isPlaying ? (
              <>
                <Pause className="w-2.5 h-2.5 text-[#4ade80] fill-[#4ade80]" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-2.5 h-2.5 text-[#4ade80] fill-[#4ade80]" />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleGoatVoiceTap}
            className="min-h-[26px] px-2 py-0.5 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-xs text-white text-[9.5px] font-bold inline-flex items-center gap-1 border border-white/20 transition whitespace-nowrap shrink-0"
          >
            <span>Voice</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute goat sound' : 'Turn on goat sound'}
          className={`pointer-events-auto min-h-[26px] px-2 py-0.5 rounded-lg backdrop-blur-xs text-[9.5px] font-bold inline-flex items-center gap-1 border transition whitespace-nowrap shrink-0 ${
            soundEnabled
              ? 'bg-[#16a34a]/90 text-white border-[#86efac]'
              : 'bg-black/60 hover:bg-black/80 text-white border-white/20'
          }`}
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-3 h-3 shrink-0" />
              <span>ON</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3 h-3 shrink-0" />
              <span>OFF</span>
            </>
          )}
        </button>
      </div>

      {/* Bottom Video Caption, Scrubber Timeline & Income Plans Button */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-3 pb-4 pt-3 space-y-1">
        <div className="flex items-end justify-between gap-2">
          <div className="min-w-0 text-white">
            <h2 className="text-[12.5px] sm:text-[14px] font-extrabold leading-tight truncate">
              {activeScene.caption}
            </h2>
            <p className="text-[9.5px] text-emerald-100/95 truncate">
              {activeScene.subcaption}
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenIncomePlans();
            }}
            className="min-h-[28px] px-2.5 py-1 rounded-lg bg-gradient-to-b from-[#22c55e] to-[#15803d] border-b-2 border-[#052e16] text-white text-[10px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 shadow-sm"
          >
            <span>Plans</span>
            <ArrowRight className="w-2.5 h-2.5" />
          </button>
        </div>

        {/* Interactive Video Progress Timeline & Timecode */}
        <div
          role="slider"
          aria-label="Goat farm video timeline"
          aria-valuemin={0}
          aria-valuemax={TOTAL_DURATION_SEC}
          aria-valuenow={Math.round(elapsedSec)}
          tabIndex={0}
          onClick={handleScrub}
          className="flex items-center gap-2 pt-0.5 cursor-pointer"
        >
          <span className="text-[9.5px] font-mono font-bold text-white/90 tabular-nums whitespace-nowrap shrink-0">
            {formatTime(elapsedSec)} / {formatTime(TOTAL_DURATION_SEC)}
          </span>
          <div className="flex-1 h-1.5 bg-white/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#4ade80] rounded-full transition-all duration-100"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="text-[9.5px] font-mono font-bold text-white/80 tabular-nums whitespace-nowrap shrink-0">
            Scene {currentSceneIdx + 1}/{REEL_SCENES.length}
          </span>
        </div>
      </div>
    </div>
  );
};
