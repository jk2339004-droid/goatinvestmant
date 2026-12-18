import React from 'react';

export const RANK_MIN_TEAM_GOAL: Record<number, number> = {
  1: 0,
  2: 100,
  3: 300,
  4: 800,
  5: 2000,
  6: 5000
};

export function getRankTeamGoal(rankNumber: number): number {
  return RANK_MIN_TEAM_GOAL[rankNumber] ?? 0;
}

/**
 * Distinct SVG Rank Insignia ("Man-Chinho") for each of the 6 RGF Partner & Moderator ranks.
 * Visually communicates hierarchy from Starter Intern Star up to Corporate Founding Crown.
 */
export const ManagementRankInsignia: React.FC<{
  rankNumber: number;
  unlocked?: boolean;
  size?: 'sm' | 'md';
}> = ({ rankNumber, unlocked = true, size = 'md' }) => {
  const dim = size === 'sm' ? 'w-10 h-10' : 'w-12 h-12';

  const themes: Record<
    number,
    { outer: string; inner: string; accent: string; ring: string; label: string }
  > = {
    1: {
      outer: '#15803d',
      inner: '#dcfce7',
      accent: '#14532d',
      ring: '#4ade80',
      label: 'I'
    },
    2: {
      outer: '#0f766e',
      inner: '#ccfbf1',
      accent: '#115e59',
      ring: '#2dd4bf',
      label: 'II'
    },
    3: {
      outer: '#1d4ed8',
      inner: '#dbeafe',
      accent: '#1e3a8a',
      ring: '#60a5fa',
      label: 'III'
    },
    4: {
      outer: '#b45309',
      inner: '#fef3c7',
      accent: '#78350f',
      ring: '#facc15',
      label: 'IV'
    },
    5: {
      outer: '#991b1b',
      inner: '#fee2e2',
      accent: '#7f1d1d',
      ring: '#f87171',
      label: 'V'
    },
    6: {
      outer: '#312e81',
      inner: '#fef9c3',
      accent: '#451a03',
      ring: '#fbbf24',
      label: 'VIP'
    }
  };

  const t = themes[rankNumber] || themes[1];

  return (
    <div
      className={`${dim} relative shrink-0 flex items-center justify-center transition-all ${
        unlocked ? 'opacity-100' : 'opacity-70 grayscale-[35%]'
      }`}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-xs" aria-hidden="true">
        {/* Shield / Crest Base */}
        <path
          d="M32 4 L56 13 V31 C56 45 44 55 32 60 C20 55 8 45 8 31 V13 Z"
          fill={t.outer}
          stroke={t.ring}
          strokeWidth="3"
        />
        <path
          d="M32 9 L50 16 V30 C50 41 40 49 32 53 C24 49 14 41 14 30 V16 Z"
          fill={t.inner}
        />

        {/* Rank-specific visual insignia marks */}
        {rankNumber === 1 && (
          <path
            d="M32 16 L35.5 24.5 L44.5 25 L37.5 31 L40 40 L32 35 L24 40 L26.5 31 L19.5 25 L28.5 24.5 Z"
            fill={t.outer}
          />
        )}
        {rankNumber === 2 && (
          <>
            <path d="M20 26 L32 18 L44 26 L32 23 Z" fill={t.outer} />
            <path d="M20 35 L32 27 L44 35 L32 32 Z" fill={t.outer} />
            <circle cx="32" cy="42" r="3" fill={t.accent} />
          </>
        )}
        {rankNumber === 3 && (
          <>
            <path d="M19 30 L24 19 L32 25 L40 19 L45 30 Z" fill={t.outer} />
            <rect x="21" y="33" width="22" height="4" rx="2" fill={t.outer} />
            <circle cx="25" cy="42" r="2.2" fill={t.accent} />
            <circle cx="32" cy="42" r="2.2" fill={t.accent} />
            <circle cx="39" cy="42" r="2.2" fill={t.accent} />
          </>
        )}
        {rankNumber === 4 && (
          <>
            <path d="M18 33 L22 20 L28 27 L32 17 L36 27 L42 20 L46 33 Z" fill={t.outer} />
            <path d="M21 37 H43 L39 45 H25 Z" fill={t.accent} />
          </>
        )}
        {rankNumber === 5 && (
          <>
            <polygon points="32,15 41,24 32,33 23,24" fill={t.outer} />
            <path d="M18 36 L32 45 L46 36 L42 32 L32 38 L22 32 Z" fill={t.accent} />
          </>
        )}
        {rankNumber >= 6 && (
          <>
            <path d="M17 31 L21 17 L28 24 L32 13 L36 24 L43 17 L47 31 Z" fill="#b45309" />
            <polygon points="32,33 38,39 32,46 26,39" fill="#1d4ed8" />
            <circle cx="32" cy="13" r="2.4" fill="#ef4444" />
          </>
        )}
      </svg>
      <span
        className="absolute -bottom-1 px-1.5 py-[1px] rounded-md text-[8.5px] font-black tracking-tight shadow-2xs border border-white"
        style={{ backgroundColor: t.outer, color: '#ffffff' }}
      >
        #{rankNumber}
      </span>
    </div>
  );
};
