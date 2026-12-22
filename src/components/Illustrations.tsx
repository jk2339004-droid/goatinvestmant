import React from 'react';
import { RealisticPastureCanvas } from './RealisticPastureCanvas';

export const FarmLogoAvatar: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 64 64" className={className} aria-label="RS Agro Ranch">
    <defs>
      <linearGradient id="skyLogo" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#d9f2e6" />
        <stop offset="100%" stopColor="#fef9c3" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="31" fill="url(#skyLogo)" stroke="#15803d" strokeWidth="2" />
    <path d="M4 42 Q20 34 36 38 T60 40 L60 60 L4 60 Z" fill="#65a30d" />
    <path d="M2 46 Q24 41 44 45 T62 47 L62 62 L2 62 Z" fill="#16a34a" />
    {/* Barn */}
    <rect x="38" y="26" width="14" height="12" rx="1" fill="#b91c1c" />
    <polygon points="36,27 45,19 54,27" fill="#7f1d1d" />
    <rect x="43" y="31" width="4" height="7" fill="#fef3c7" />
    {/* Cow */}
    <ellipse cx="22" cy="40" rx="9" ry="6" fill="#ffffff" stroke="#451a03" strokeWidth="1" />
    <circle cx="29" cy="36" r="4" fill="#ffffff" stroke="#451a03" strokeWidth="1" />
    <path d="M18 37 Q22 39 20 43" fill="#78350f" />
    <rect x="16" y="44" width="2" height="6" fill="#78350f" />
    <rect x="25" y="44" width="2" height="6" fill="#78350f" />
    {/* Goat */}
    <ellipse cx="44" cy="46" rx="5.5" ry="3.5" fill="#fef3c7" stroke="#78350f" strokeWidth="0.9" />
    <circle cx="49" cy="43" r="2.5" fill="#fef3c7" stroke="#78350f" strokeWidth="0.9" />
    <rect x="41" y="49" width="1.5" height="4" fill="#78350f" />
    <rect x="46" y="49" width="1.5" height="4" fill="#78350f" />
  </svg>
);

export const HeroPastureIllustration: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 280 180" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="heroSky" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f0fdf4" />
        <stop offset="55%" stopColor="#dcfce7" />
        <stop offset="100%" stopColor="#fef3c7" />
      </linearGradient>
      <radialGradient id="heroSun" cx="62%" cy="28%" r="35%">
        <stop offset="0%" stopColor="#fde047" stopOpacity="0.95" />
        <stop offset="60%" stopColor="#fef08a" stopOpacity="0.4" />
        <stop offset="100%" stopColor="#fef08a" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="280" height="180" fill="url(#heroSky)" />
    <circle cx="170" cy="48" r="60" fill="url(#heroSun)" />
    <circle cx="170" cy="48" r="15" fill="#fef08a" opacity="0.9" />
    {/* Rolling Hills */}
    <path d="M0 115 Q70 85 150 105 T280 92 L280 180 L0 180 Z" fill="#86efac" />
    <path d="M0 128 Q90 102 185 122 T280 115 L280 180 L0 180 Z" fill="#4ade80" />
    <path d="M0 142 Q120 124 280 138 L280 180 L0 180 Z" fill="#22c55e" />
    {/* Distant Barn & Trees */}
    <circle cx="215" cy="92" r="10" fill="#15803d" />
    <circle cx="255" cy="95" r="12" fill="#166534" />
    <rect x="223" y="84" width="24" height="18" fill="#b45309" rx="1" />
    <polygon points="220,85 235,73 250,85" fill="#7c2d12" />
    <rect x="232" y="92" width="6" height="10" fill="#fef3c7" />
    {/* Distant Cow */}
    <ellipse cx="185" cy="112" rx="12" ry="7" fill="#3f2718" />
    <circle cx="195" cy="108" r="4" fill="#ffffff" />
    <rect x="178" y="117" width="2.5" height="6" fill="#3f2718" />
    <rect x="190" y="117" width="2.5" height="6" fill="#3f2718" />
    {/* Foreground Brown & White Dairy Cow */}
    <g transform="translate(115, 110)">
      <ellipse cx="32" cy="24" rx="22" ry="13" fill="#ffffff" stroke="#5c2d16" strokeWidth="1.2" />
      {/* Brown patches */}
      <path d="M16 18 Q26 15 24 27 Q14 29 16 18 Z" fill="#854d0e" />
      <path d="M36 14 Q45 18 42 29 Q32 28 36 14 Z" fill="#854d0e" />
      {/* Legs */}
      <rect x="16" y="34" width="4" height="15" rx="1.5" fill="#ffffff" stroke="#5c2d16" strokeWidth="1" />
      <rect x="24" y="35" width="4" height="14" rx="1.5" fill="#854d0e" />
      <rect x="39" y="35" width="4" height="14" rx="1.5" fill="#ffffff" stroke="#5c2d16" strokeWidth="1" />
      <rect x="46" y="34" width="4" height="15" rx="1.5" fill="#854d0e" />
      {/* Neck & Head */}
      <path d="M46 18 L58 10 L65 18 L54 27 Z" fill="#854d0e" />
      <ellipse cx="62" cy="16" rx="7" ry="5.5" fill="#ffffff" stroke="#5c2d16" strokeWidth="1" />
      <ellipse cx="66" cy="18" rx="3.5" ry="2.5" fill="#fbcfe8" />
      <path d="M57 10 Q55 6 59 8" stroke="#fef3c7" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="62" cy="14" r="1.2" fill="#1c1917" />
    </g>
    {/* Foreground White Goat */}
    <g transform="translate(205, 125)">
      <ellipse cx="18" cy="18" rx="13" ry="8" fill="#ffffff" stroke="#57534e" strokeWidth="1.1" />
      <rect x="9" y="24" width="2.5" height="11" rx="1" fill="#f5f5f4" stroke="#57534e" strokeWidth="0.8" />
      <rect x="14" y="25" width="2.5" height="10" rx="1" fill="#e7e5e4" stroke="#57534e" strokeWidth="0.8" />
      <rect x="22" y="25" width="2.5" height="10" rx="1" fill="#f5f5f4" stroke="#57534e" strokeWidth="0.8" />
      <rect x="26" y="24" width="2.5" height="11" rx="1" fill="#e7e5e4" stroke="#57534e" strokeWidth="0.8" />
      <path d="M26 14 L32 6 L37 11 L31 19 Z" fill="#ffffff" stroke="#57534e" strokeWidth="1" />
      <path d="M31 6 Q28 1 25 3" stroke="#78350f" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M33 6 Q34 1 31 2" stroke="#78350f" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <circle cx="33" cy="10" r="1" fill="#1c1917" />
    </g>
    {/* Background Tan Goat */}
    <g transform="translate(232, 108)">
      <ellipse cx="14" cy="12" rx="10" ry="6" fill="#d97706" stroke="#78350f" strokeWidth="1" />
      <rect x="7" y="16" width="2" height="8" fill="#92400e" />
      <rect x="18" y="16" width="2" height="8" fill="#92400e" />
      <circle cx="23" cy="8" r="4" fill="#d97706" stroke="#78350f" strokeWidth="1" />
    </g>
    {/* Grass tufts */}
    <path d="M130 165 L133 158 L136 165 M195 162 L198 156 L201 162 M250 168 L253 161 L256 168" stroke="#15803d" strokeWidth="1.5" fill="none" strokeLinecap="round" />
  </svg>
);

const SwayingGrassOverlay: React.FC = () => (
  <svg
    viewBox="0 0 380 48"
    preserveAspectRatio="none"
    className="absolute bottom-0 left-0 right-0 w-full h-9 pointer-events-none z-10"
    aria-hidden="true"
  >
    <g className="animate-grass-sway" style={{ transformOrigin: 'bottom center' }}>
      <path
        d="M0 48 L4 22 L11 48 M12 48 L18 16 L24 48 M28 48 L32 26 L38 48 M52 48 L58 18 L64 48 M84 48 L90 22 L96 48 M116 48 L122 14 L128 48 M152 48 L158 24 L164 48 M192 48 L198 16 L204 48 M230 48 L236 22 L242 48 M268 48 L274 15 L280 48 M308 48 L314 23 L320 48 M344 48 L350 18 L356 48 M366 48 L372 24 L378 48"
        fill="#16a34a"
        opacity="0.72"
      />
    </g>
    <g className="animate-grass-sway-alt" style={{ transformOrigin: 'bottom center' }}>
      <path
        d="M8 48 L14 24 L20 48 M40 48 L46 20 L52 48 M68 48 L74 26 L80 48 M102 48 L108 19 L114 48 M136 48 L142 25 L148 48 M172 48 L178 18 L184 48 M212 48 L218 24 L224 48 M248 48 L254 19 L260 48 M288 48 L294 25 L300 48 M326 48 L332 18 L338 48 M358 48 L364 26 L370 48"
        fill="#15803d"
        opacity="0.78"
      />
    </g>
    <rect y="42" width="380" height="8" fill="#15803d" opacity="0.55" />
  </svg>
);

export const WorkingHallIsometricIllustration: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <div className={`relative overflow-hidden bg-[#dcfce7] ${className}`}>
    <img
      src="/assets/aistudio/WhatsApp_Image_2026-12-15_at_2.13.51_PM__1__7c819520.jpeg"
      alt="Royal Goat Farm green pasture and goats"
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover object-top animate-ken-burns"
    />
    {/* Warm sunlit sky shimmer & gliding birds */}
    <div className="absolute inset-0 bg-gradient-to-t from-[#14532d]/20 via-transparent to-amber-200/10 pointer-events-none" />
    <svg viewBox="0 0 120 40" className="absolute top-1 right-2 w-16 h-6 pointer-events-none animate-bird-glide opacity-80" aria-hidden="true">
      <path d="M12 18 Q18 12 24 18 Q30 12 36 18" fill="none" stroke="#1e293b" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M44 12 Q49 8 54 12 Q59 8 64 12" fill="none" stroke="#1e293b" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
    <SwayingGrassOverlay />
  </div>
);

export const AnimatedGoatFeedingScene: React.FC<{ className?: string }> = ({ className = 'w-full' }) => (
  <RealisticPastureCanvas className={className} />
);

export const FeedingTroughIllustration: React.FC<{ className?: string }> = ({ className = 'w-full h-44' }) => (
  <svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" className={className} aria-label="Cows and goats feeding">
    <defs>
      <linearGradient id="feedSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e0f2fe" />
        <stop offset="55%" stopColor="#dcfce7" />
        <stop offset="100%" stopColor="#86efac" />
      </linearGradient>
    </defs>
    <rect width="360" height="180" fill="url(#feedSky)" />
    {/* Pasture Meadow */}
    <path d="M0 78 Q180 60 360 76 L360 180 L0 180 Z" fill="#a3e635" />
    <path d="M0 102 Q180 86 360 100 L360 180 L0 180 Z" fill="#84cc16" />
    {/* White Farm Fence */}
    <g fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1">
      <rect x="0" y="54" width="360" height="6" />
      <rect x="0" y="68" width="360" height="6" />
      {[15, 65, 115, 165, 215, 265, 315].map((x) => (
        <rect key={x} x={x} y="44" width="9" height="40" rx="2" />
      ))}
    </g>
    {/* Background Red/White Cow */}
    <g transform="translate(36, 38)">
      <ellipse cx="48" cy="36" rx="34" ry="20" fill="#b45309" stroke="#451a03" strokeWidth="1.2" />
      <path d="M35 22 Q55 18 52 40 Q32 42 35 22 Z" fill="#ffffff" />
      <ellipse cx="82" cy="40" rx="14" ry="11" fill="#ffffff" stroke="#451a03" strokeWidth="1.2" />
      <ellipse cx="88" cy="46" rx="7" ry="4.5" fill="#fbcfe8" />
    </g>
    {/* Background Black/White Cow */}
    <g transform="translate(205, 38)">
      <ellipse cx="60" cy="36" rx="36" ry="20" fill="#ffffff" stroke="#1c1917" strokeWidth="1.2" />
      <path d="M44 20 Q65 18 68 38 Q48 44 44 20 Z" fill="#292524" />
      <ellipse cx="26" cy="42" rx="14" ry="11" fill="#ffffff" stroke="#1c1917" strokeWidth="1.2" />
      <path d="M22 33 Q30 33 28 45 L16 42 Z" fill="#292524" />
      <ellipse cx="20" cy="47" rx="6" ry="4" fill="#fbcfe8" />
    </g>
    {/* Back Feed Trough */}
    <ellipse cx="166" cy="96" rx="28" ry="8" fill="#facc15" stroke="#a16207" strokeWidth="1.5" />
    <path d="M138 96 L142 110 Q166 116 190 110 L194 96 Z" fill="#b45309" stroke="#78350f" strokeWidth="1.5" />
    {/* Foreground Left Brown & White Cow */}
    <g transform="translate(12, 62)">
      <ellipse cx="48" cy="52" rx="44" ry="28" fill="#854d0e" stroke="#451a03" strokeWidth="1.5" />
      <path d="M18 35 Q40 28 38 62 Q15 65 18 35 Z" fill="#ffffff" />
      <ellipse cx="92" cy="56" rx="20" ry="16" fill="#ffffff" stroke="#451a03" strokeWidth="1.5" />
      <path d="M76 42 Q88 42 86 64 L72 56 Z" fill="#854d0e" />
      <ellipse cx="104" cy="64" rx="10" ry="6.5" fill="#fbcfe8" stroke="#be185d" strokeWidth="0.8" />
      <circle cx="94" cy="52" r="2.2" fill="#1c1917" />
      <path d="M84 40 Q80 32 88 35" stroke="#fde68a" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </g>
    {/* Foreground Right White Goat */}
    <g transform="translate(215, 68)">
      <ellipse cx="56" cy="50" rx="34" ry="22" fill="#fafaf9" stroke="#57534e" strokeWidth="1.4" />
      <rect x="38" y="66" width="6" height="24" rx="2" fill="#f5f5f4" stroke="#57534e" strokeWidth="1.2" />
      <rect x="74" y="66" width="6" height="24" rx="2" fill="#f5f5f4" stroke="#57534e" strokeWidth="1.2" />
      <path d="M32 42 L16 32 L10 46 L26 56 Z" fill="#fafaf9" stroke="#57534e" strokeWidth="1.4" />
      <ellipse cx="15" cy="46" rx="11" ry="8" fill="#fafaf9" stroke="#57534e" strokeWidth="1.4" />
      <path d="M20 33 Q24 22 30 25" stroke="#a16207" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M24 34 Q30 24 35 28" stroke="#a16207" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="15" cy="44" r="1.8" fill="#1c1917" />
    </g>
    {/* Foreground Big Golden Feed Bowl */}
    <g transform="translate(120, 120)">
      <path d="M18 22 Q60 -2 102 22 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.4" />
      <ellipse cx="60" cy="24" rx="52" ry="12" fill="#eab308" stroke="#a16207" strokeWidth="1.5" />
      <path d="M8 24 L18 46 Q60 56 102 46 L112 24 Z" fill="#b45309" stroke="#78350f" strokeWidth="1.6" />
      <path d="M26 24 L30 48 M60 28 L60 51 M94 24 L90 48" stroke="#78350f" strokeWidth="1.2" />
    </g>
  </svg>
);

export const OrderProcessingCircleIllustration: React.FC<{ className?: string }> = ({ className = 'w-28 h-28' }) => (
  <svg viewBox="0 0 120 120" className={className} aria-label="Ranch livestock verification">
    <defs>
      <linearGradient id="circleSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#dbeafe" />
        <stop offset="100%" stopColor="#dcfce7" />
      </linearGradient>
    </defs>
    <circle cx="60" cy="60" r="56" fill="url(#circleSky)" stroke="#16a34a" strokeWidth="3" />
    <path d="M6 72 Q40 60 76 68 T114 68 L114 114 L6 114 Z" fill="#4ade80" />
    <path d="M6 82 Q60 72 114 82 L114 114 L6 114 Z" fill="#22c55e" />
    {/* Red Barn */}
    <rect x="58" y="34" width="38" height="32" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.2" />
    <polygon points="54,36 77,16 100,36" fill="#991b1b" stroke="#7f1d1d" strokeWidth="1.2" />
    <rect x="70" y="46" width="14" height="20" fill="#fef3c7" stroke="#7f1d1d" strokeWidth="1" />
    {/* Cow */}
    <g transform="translate(18, 46)">
      <ellipse cx="20" cy="20" rx="16" ry="11" fill="#ffffff" stroke="#451a03" strokeWidth="1.2" />
      <circle cx="15" cy="18" r="5" fill="#78350f" />
      <circle cx="26" cy="22" r="4" fill="#78350f" />
      <circle cx="34" cy="14" r="6" fill="#ffffff" stroke="#451a03" strokeWidth="1.2" />
      <rect x="11" y="29" width="3" height="10" fill="#451a03" />
      <rect x="26" y="29" width="3" height="10" fill="#451a03" />
    </g>
    {/* White Goat */}
    <g transform="translate(64, 58)">
      <ellipse cx="14" cy="14" rx="11" ry="7" fill="#ffffff" stroke="#57534e" strokeWidth="1.1" />
      <circle cx="24" cy="9" r="4.5" fill="#ffffff" stroke="#57534e" strokeWidth="1.1" />
      <rect x="8" y="20" width="2" height="7" fill="#57534e" />
      <rect x="18" y="20" width="2" height="7" fill="#57534e" />
    </g>
  </svg>
);

export const QuickActionIcon: React.FC<{
  type: 'deposit' | 'withdraw' | 'checkin' | 'event' | 'about' | 'team' | 'download' | 'help' | 'profile';
}> = ({ type }) => {
  switch (type) {
    case 'checkin':
      return (
        <svg viewBox="0 0 64 64" className="w-16 h-16 drop-shadow-xs">
          <defs>
            <linearGradient id="qiLuckBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="55%" stopColor="#dcfce7" />
              <stop offset="100%" stopColor="#bbf7d0" />
            </linearGradient>
            <linearGradient id="qiLuckGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
            <linearGradient id="qiLuckGreen" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#14532d" />
            </linearGradient>
          </defs>
          {/* Rounded Emerald-Gold Card Backdrop */}
          <rect x="3" y="3" width="58" height="58" rx="18" fill="url(#qiLuckBg)" stroke="#86efac" strokeWidth="1.8" />

          {/* Slowly Spinning Lucky Wheel Rim */}
          <g className="animate-magic-rays-spin" style={{ transformOrigin: '28px 30px' }}>
            <circle cx="28" cy="30" r="17" fill="#ffffff" stroke="#14532d" strokeWidth="2.2" />
            <path d="M28 13 A17 17 0 0 1 45 30 L28 30 Z" fill="#fef08a" />
            <path d="M45 30 A17 17 0 0 1 28 47 L28 30 Z" fill="#4ade80" />
            <path d="M28 47 A17 17 0 0 1 11 30 L28 30 Z" fill="#fde047" />
            <path d="M11 30 A17 17 0 0 1 28 13 L28 30 Z" fill="#16a34a" />
            <circle cx="28" cy="30" r="17" fill="none" stroke="#ca8a04" strokeWidth="2" />
          </g>

          {/* Center Wheel Hub Coin */}
          <circle cx="28" cy="30" r="7.5" fill="url(#qiLuckGold)" stroke="#78350f" strokeWidth="1.8" />
          <text
            x="28"
            y="33"
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="900"
            fill="#78350f"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            RM
          </text>

          {/* Lucky Wheel Pointer Top */}
          <polygon points="28,17 24.5,10.5 31.5,10.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.2" strokeLinejoin="round" />

          {/* Foreground Job Briefcase / Position Rank Tag (Bottom-Right) */}
          <g className="animate-float-gentle">
            <rect x="34" y="34" width="23" height="19" rx="5" fill="url(#qiLuckGreen)" stroke="#052e16" strokeWidth="1.8" />
            <path d="M41 34 V31.5 C41 30.2 42 29.5 43.5 29.5 H47.5 C49 29.5 50 30.2 50 31.5 V34" fill="none" stroke="#ca8a04" strokeWidth="2" />
            <rect x="34.5" y="40.5" width="22" height="3.2" fill="#facc15" />
            <circle cx="45.5" cy="42" r="2.2" fill="#78350f" />
          </g>

          {/* Crisp Four-Point Star Accent */}
          <path d="M48 15 L49.5 11 L51 15 L55 16.5 L51 18 L49.5 22 L48 18 L44 16.5 Z" fill="#facc15" stroke="#92400e" strokeWidth="0.9" />
        </svg>
      );
    case 'event':
      return (
        <svg viewBox="0 0 56 56" className="w-12 h-12 drop-shadow-sm">
          <defs>
            <linearGradient id="qiBg2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fffbeb" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
            <linearGradient id="qiTrophy" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="52" height="52" rx="16" fill="url(#qiBg2)" stroke="#fcd34d" strokeWidth="1.5" />
          {/* Trophy */}
          <g className="animate-wiggle-soft" style={{ transformOrigin: '28px 28px' }}>
            <path d="M18 14 H38 V23 C38 30 33.5 35 28 35 C22.5 35 18 30 18 23 Z" fill="url(#qiTrophy)" stroke="#92400e" strokeWidth="1.6" />
            <path d="M18 17 H13 C12 23 15 26 18.5 26" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
            <path d="M38 17 H43 C44 23 41 26 37.5 26" fill="none" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
            <rect x="25.5" y="35" width="5" height="6" fill="#ca8a04" />
            <rect x="20" y="41" width="16" height="4.5" rx="2" fill="#92400e" />
            <polygon points="28,18 30,22 34,22.5 31,25 31.8,29 28,27 24.2,29 25,25 22,22.5 26,22" fill="#fef9c3" />
          </g>
        </svg>
      );
    case 'about':
      return (
        <svg viewBox="0 0 56 56" className="w-12 h-12 drop-shadow-sm">
          <defs>
            <linearGradient id="qiBg3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fee2e2" />
              <stop offset="100%" stopColor="#dcfce7" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="52" height="52" rx="16" fill="url(#qiBg3)" stroke="#fecaca" strokeWidth="1.5" />
          <path d="M5 42 Q28 36 51 42 L51 48 Q51 51 48 51 H8 Q5 51 5 48 Z" fill="#22c55e" />
          {/* 2D Barn */}
          <g className="animate-float-gentle">
            <rect x="13" y="25" width="30" height="20" rx="2" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.6" />
            <polygon points="9,26 28,11 47,26" fill="#991b1b" stroke="#7f1d1d" strokeWidth="1.6" strokeLinejoin="round" />
            <rect x="21" y="30" width="14" height="15" rx="1.5" fill="#fef3c7" stroke="#7f1d1d" strokeWidth="1.4" />
            <path d="M21 30 L35 45 M35 30 L21 45" stroke="#b45309" strokeWidth="1.3" />
            <circle cx="28" cy="19" r="3" fill="#fef08a" stroke="#7f1d1d" strokeWidth="1.1" />
          </g>
        </svg>
      );
    case 'team':
      return (
        <svg viewBox="0 0 56 56" className="w-12 h-12 drop-shadow-sm">
          <defs>
            <linearGradient id="qiBg4" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ecfdf5" />
              <stop offset="100%" stopColor="#bbf7d0" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="52" height="52" rx="16" fill="url(#qiBg4)" stroke="#86efac" strokeWidth="1.5" />
          {/* Floating Gold Barn Reward Badge */}
          <g className="animate-float-gentle">
            <rect x="33" y="13" width="12" height="9" rx="1" fill="#f59e0b" stroke="#92400e" strokeWidth="1.3" />
            <polygon points="31,14 39,8 47,14" fill="#b45309" stroke="#78350f" strokeWidth="1.1" />
          </g>
          {/* Team Members */}
          <circle cx="18" cy="23" r="5" fill="#fed7aa" stroke="#15803d" strokeWidth="1.5" />
          <path d="M9 40 C9 32 27 32 27 40 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.5" />
          <circle cx="30" cy="26" r="5.5" fill="#fde68a" stroke="#14532d" strokeWidth="1.6" />
          <path d="M19 45 C19 35 41 35 41 45 Z" fill="#16a34a" stroke="#14532d" strokeWidth="1.6" />
        </svg>
      );
    case 'download':
      return (
        <svg viewBox="0 0 56 56" className="w-12 h-12 drop-shadow-sm">
          <defs>
            <linearGradient id="qiBg5" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f0fdf4" />
              <stop offset="100%" stopColor="#bbf7d0" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="52" height="52" rx="16" fill="url(#qiBg5)" stroke="#86efac" strokeWidth="1.5" />
          <rect x="16" y="8" width="24" height="40" rx="5" fill="#14532d" stroke="#052e16" strokeWidth="1.6" />
          <rect x="19" y="13" width="18" height="27" rx="2" fill="#ecfdf5" />
          <g className="animate-float-gentle">
            <path d="M28 17 V30 M23 25 L28 31 L33 25" stroke="#16a34a" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="22" y1="34" x2="34" y2="34" stroke="#ca8a04" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <circle cx="28" cy="43.5" r="1.8" fill="#86efac" />
        </svg>
      );
    case 'help':
      return (
        <svg viewBox="0 0 56 56" className="w-12 h-12 drop-shadow-sm">
          <defs>
            <linearGradient id="qiBg6" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ecfeff" />
              <stop offset="100%" stopColor="#d1fae5" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="52" height="52" rx="16" fill="url(#qiBg6)" stroke="#99f6e4" strokeWidth="1.5" />
          <g className="animate-wiggle-soft" style={{ transformOrigin: '28px 28px' }}>
            <path d="M14 29 V25 A14 14 0 0 1 42 25 V29" fill="none" stroke="#15803d" strokeWidth="3.2" strokeLinecap="round" />
            <rect x="10" y="25" width="6" height="12" rx="2.5" fill="#22c55e" stroke="#14532d" strokeWidth="1.4" />
            <rect x="40" y="25" width="6" height="12" rx="2.5" fill="#22c55e" stroke="#14532d" strokeWidth="1.4" />
            <path d="M42 36 Q42 44 30 44" fill="none" stroke="#15803d" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="20" y="21" width="16" height="12" rx="4" fill="#ffffff" stroke="#86efac" strokeWidth="1.2" />
            <text x="28" y="29.5" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#14532d">24/7</text>
          </g>
        </svg>
      );
    case 'deposit':
      return (
        <svg viewBox="0 0 56 56" className="w-12 h-12 drop-shadow-sm">
          <defs>
            <linearGradient id="qiBgDep" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dcfce7" />
              <stop offset="100%" stopColor="#86efac" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="52" height="52" rx="16" fill="url(#qiBgDep)" stroke="#4ade80" strokeWidth="1.5" />
          <rect x="12" y="22" width="32" height="22" rx="5" fill="#15803d" stroke="#14532d" strokeWidth="1.6" />
          <rect x="15" y="25" width="26" height="16" rx="3" fill="#22c55e" />
          <circle cx="35" cy="33" r="3" fill="#fef08a" stroke="#b45309" strokeWidth="1" />
          <g className="animate-float-gentle">
            <circle cx="28" cy="15" r="8" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
            <path d="M28 11 V19 M24.5 15.5 L28 19 L31.5 15.5" stroke="#78350f" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'withdraw':
      return (
        <svg viewBox="0 0 56 56" className="w-12 h-12 drop-shadow-sm">
          <defs>
            <linearGradient id="qiBgWd" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="52" height="52" rx="16" fill="url(#qiBgWd)" stroke="#fcd34d" strokeWidth="1.5" />
          <rect x="12" y="25" width="32" height="20" rx="5" fill="#14532d" stroke="#052e16" strokeWidth="1.6" />
          <rect x="17" y="29" width="22" height="4" rx="2" fill="#4ade80" />
          <g className="animate-float-gentle">
            <rect x="20" y="10" width="16" height="16" rx="4" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
            <path d="M28 22 V14 M24.5 17.5 L28 14 L31.5 17.5" stroke="#78350f" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'profile':
      return (
        <svg viewBox="0 0 56 56" className="w-12 h-12 drop-shadow-sm">
          <defs>
            <linearGradient id="qiBgProf" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f0fdf4" />
              <stop offset="100%" stopColor="#d1fae5" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="52" height="52" rx="16" fill="url(#qiBgProf)" stroke="#86efac" strokeWidth="1.5" />
          <circle cx="28" cy="21" r="7.5" fill="#fde68a" stroke="#14532d" strokeWidth="1.8" />
          <path d="M14 44 C14 33 42 33 42 44 Z" fill="#16a34a" stroke="#14532d" strokeWidth="1.8" />
          <circle cx="40" cy="38" r="6" fill="#ffffff" stroke="#15803d" strokeWidth="1.4" />
          <path d="M37.5 38 L39.2 39.8 L42.8 36.2" stroke="#16a34a" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const TierAnimalIcon: React.FC<{ kind: 'goat' | 'hybrid' | 'cow' | 'cattle' | 'audit' | 'health' }> = ({ kind }) => {
  if (kind === 'goat') {
    return (
      <svg viewBox="0 0 44 44" className="w-10 h-10">
        <rect width="44" height="44" rx="10" fill="#f3f4f0" />
        <ellipse cx="20" cy="25" rx="9" ry="6" fill="#fef3c7" stroke="#78350f" strokeWidth="1.2" />
        <circle cx="28" cy="18" r="4.5" fill="#fef3c7" stroke="#78350f" strokeWidth="1.2" />
        <path d="M26 14 Q24 9 21 10 M29 14 Q31 9 28 10" stroke="#78350f" strokeWidth="1.5" fill="none" />
        <rect x="14" y="30" width="2" height="6" fill="#78350f" />
        <rect x="24" y="30" width="2" height="6" fill="#78350f" />
      </svg>
    );
  }
  if (kind === 'hybrid') {
    return (
      <svg viewBox="0 0 44 44" className="w-10 h-10">
        <rect width="44" height="44" rx="10" fill="#dcfce7" />
        <ellipse cx="17" cy="24" rx="9" ry="6" fill="#ffffff" stroke="#451a03" strokeWidth="1.2" />
        <circle cx="13" cy="23" r="3" fill="#292524" />
        <circle cx="24" cy="19" r="4" fill="#ffffff" stroke="#451a03" strokeWidth="1.2" />
        <rect x="11" y="29" width="2" height="5" fill="#451a03" />
        <rect x="20" y="29" width="2" height="5" fill="#451a03" />
        <ellipse cx="31" cy="28" rx="6" ry="4" fill="#fef3c7" stroke="#78350f" strokeWidth="1" />
        <circle cx="35" cy="24" r="2.8" fill="#fef3c7" stroke="#78350f" strokeWidth="1" />
      </svg>
    );
  }
  if (kind === 'cattle' || kind === 'cow') {
    return (
      <svg viewBox="0 0 44 44" className="w-10 h-10">
        <rect width="44" height="44" rx="10" fill="#f5efe6" />
        <ellipse cx="21" cy="24" rx="11" ry="7" fill="#b45309" stroke="#451a03" strokeWidth="1.2" />
        <path d="M16 19 Q22 18 21 27 Q14 27 16 19 Z" fill="#ffffff" />
        <circle cx="31" cy="19" r="4.8" fill="#ffffff" stroke="#451a03" strokeWidth="1.2" />
        <rect x="13" y="30" width="2.5" height="6" fill="#451a03" />
        <rect x="26" y="30" width="2.5" height="6" fill="#451a03" />
      </svg>
    );
  }
  if (kind === 'health') {
    return (
      <svg viewBox="0 0 44 44" className="w-10 h-10">
        <rect width="44" height="44" rx="10" fill="#eef6fb" />
        <circle cx="22" cy="16" r="6" fill="#fed7aa" stroke="#9a3412" strokeWidth="1.2" />
        <path d="M12 34 C12 26 32 26 32 34" fill="#ffffff" stroke="#0f766e" strokeWidth="1.4" />
        <circle cx="29" cy="29" r="6" fill="#ef4444" />
        <path d="M29 26 V32 M26 29 H32" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 44" className="w-10 h-10">
      <rect width="44" height="44" rx="10" fill="#fef3c7" />
      <path d="M10 24 Q22 12 34 24 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
      <path d="M8 24 L12 33 H32 L36 24 Z" fill="#92400e" stroke="#451a03" strokeWidth="1.2" />
    </svg>
  );
};

export const ProcessStepGoatIcon: React.FC<{
  step: 1 | 2 | 3 | 4;
  active: boolean;
  completed: boolean;
}> = ({ step, active, completed }) => {
  const stepImages: Record<1 | 2 | 3 | 4, string> = {
    1: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.53_PM_63d5e73c.jpeg',
    2: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_2.13.51_PM__1__7c819520.jpeg',
    3: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.50_PM_7909ba14.jpeg',
    4: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_2.13.50_PM_9feaa7c1.jpeg'
  };

  const stepLabels: Record<1 | 2 | 3 | 4, string> = {
    1: 'Feed Preparation Goat Logo',
    2: 'Royal Goat Feeding Pasture Logo',
    3: 'Health & Milk Log Goat Logo',
    4: 'Royal Crowned Goat Reward Logo'
  };

  const activeAnim =
    step === 1
      ? 'animate-float-gentle'
      : step === 2
      ? 'animate-goat-graze'
      : step === 3
      ? 'animate-goat-chew'
      : 'animate-wiggle-soft';

  return (
    <div
      className={`relative w-12 h-12 rounded-2xl overflow-hidden border-2 shadow-xs transition-all duration-300 ${
        active
          ? 'border-[#16a34a] ring-3 ring-[#16a34a]/25 scale-105'
          : completed
          ? 'border-[#22c55e] bg-[#ecfdf5]'
          : 'border-[#cbd5e1] opacity-65 grayscale-[25%]'
      }`}
    >
      <img
        src={stepImages[step]}
        alt={stepLabels[step]}
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover object-top ${active ? activeAnim : ''}`}
      />
      {active && (
        <span className="absolute inset-y-0 w-6 bg-white/35 animate-shine-sweep pointer-events-none" />
      )}
    </div>
  );
};

/* =========================================================================
   2D TACTILE VECTOR ICONS FOR HOME STATS, BOTTOM NAV & WALLET SUBPAGES
   ========================================================================= */

export const StatVault2DIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <svg viewBox="0 0 56 56" className={`${className} drop-shadow-xs`} aria-hidden="true">
    <defs>
      <linearGradient id="svBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fef9c3" />
        <stop offset="100%" stopColor="#bbf7d0" />
      </linearGradient>
      <linearGradient id="svCoin" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fde047" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="52" height="52" rx="15" fill="url(#svBg)" stroke="#86efac" strokeWidth="1.6" />
    {/* Soft pasture arc */}
    <path d="M4 40 Q28 33 52 40 L52 50 Q52 53 49 53 H7 Q4 53 4 50 Z" fill="#4ade80" opacity="0.55" />
    {/* 2D Emerald Farm Vault / Wallet Box */}
    <rect x="10" y="18" width="32" height="24" rx="6" fill="#16a34a" stroke="#14532d" strokeWidth="1.8" />
    <path d="M10 23 H42" stroke="#86efac" strokeWidth="1.6" />
    <rect x="28" y="25" width="16" height="10" rx="4" fill="#dcfce7" stroke="#14532d" strokeWidth="1.6" />
    <circle cx="33.5" cy="30" r="2.1" fill="#15803d" />
    {/* Animated Floating 2D Gold Coin */}
    <g className="animate-float-gentle">
      <circle cx="22" cy="14" r="8.5" fill="url(#svCoin)" stroke="#92400e" strokeWidth="1.6" />
      <circle cx="22" cy="14" r="5.5" fill="none" stroke="#fef9c3" strokeWidth="1.2" />
      <text x="22" y="16.8" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#78350f">
        RM
      </text>
    </g>
  </svg>
);

export const StatClipboard2DIcon: React.FC<{ active?: boolean; className?: string }> = ({
  active = false,
  className = 'w-12 h-12'
}) => (
  <svg viewBox="0 0 56 56" className={`${className} drop-shadow-xs`} aria-hidden="true">
    <defs>
      <linearGradient id="scBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={active ? '#ecfdf5' : '#fffbeb'} />
        <stop offset="100%" stopColor={active ? '#bbf7d0' : '#fde68a'} />
      </linearGradient>
    </defs>
    <rect
      x="2"
      y="2"
      width="52"
      height="52"
      rx="15"
      fill="url(#scBg)"
      stroke={active ? '#86efac' : '#fcd34d'}
      strokeWidth="1.6"
    />
    {/* 2D Clipboard Body */}
    <rect x="13" y="12" width="28" height="34" rx="5" fill="#ffffff" stroke="#14532d" strokeWidth="1.8" />
    <rect x="20" y="9" width="14" height="6" rx="2.5" fill="#16a34a" stroke="#14532d" strokeWidth="1.5" />
    {/* Task Lines */}
    <line x1="19" y1="22" x2="35" y2="22" stroke="#86efac" strokeWidth="2.6" strokeLinecap="round" />
    <line x1="19" y1="29" x2="31" y2="29" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
    <line x1="19" y1="36" x2="28" y2="36" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
    {/* Animated 2D Status Seal */}
    <g className="animate-wiggle-soft" style={{ transformOrigin: '40px 38px' }}>
      <circle
        cx="40"
        cy="38"
        r="9"
        fill={active ? '#16a34a' : '#f59e0b'}
        stroke="#14532d"
        strokeWidth="1.6"
      />
      {active ? (
        <path
          d="M36 38 L39 41 L44.5 34.5"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M40 34 V39 M40 41.5 V42"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      )}
    </g>
  </svg>
);

export const BottomNav2DIcon: React.FC<{
  tab: 'home' | 'income' | 'ranch' | 'my';
  active: boolean;
}> = ({ tab, active }) => {
  switch (tab) {
    case 'home':
      return (
        <svg viewBox="0 0 36 36" className="w-6 h-6 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id="navHomeCap" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={active ? '#4ade80' : '#dcfce7'} />
              <stop offset="100%" stopColor={active ? '#15803d' : '#86efac'} />
            </linearGradient>
          </defs>
          <rect x="2" y="3" width="32" height="31" rx="10" fill={active ? '#052e16' : '#15803d'} opacity={active ? '0.9' : '0.32'} />
          <rect x="2" y="1.5" width="32" height="30" rx="10" fill="url(#navHomeCap)" stroke={active ? '#ffffff' : '#4ade80'} strokeWidth="1.2" />
          <rect x="5" y="3" width="26" height="6" rx="3" fill="#ffffff" opacity="0.28" />
          <polygon points="7.5,17.5 18,8.5 28.5,17.5" fill={active ? '#fde047' : '#f59e0b'} stroke={active ? '#064e3b' : '#14532d'} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="10.5" y="16.5" width="15" height="10.5" rx="2" fill="#ffffff" stroke={active ? '#064e3b' : '#14532d'} strokeWidth="1.5" />
          <rect x="15.5" y="20" width="5" height="7" rx="1" fill="#16a34a" />
        </svg>
      );
    case 'income':
      return (
        <svg viewBox="0 0 36 36" className="w-6 h-6 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id="navIncomeCap" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={active ? '#38bdf8' : '#e0f2fe'} />
              <stop offset="100%" stopColor={active ? '#0369a1' : '#7dd3fc'} />
            </linearGradient>
          </defs>
          <rect x="2" y="3" width="32" height="31" rx="10" fill={active ? '#082f49' : '#0284c7'} opacity={active ? '0.9' : '0.32'} />
          <rect x="2" y="1.5" width="32" height="30" rx="10" fill="url(#navIncomeCap)" stroke={active ? '#ffffff' : '#38bdf8'} strokeWidth="1.2" />
          <rect x="5" y="3" width="26" height="6" rx="3" fill="#ffffff" opacity="0.28" />
          <rect x="8.5" y="19.5" width="4.5" height="7" rx="1.2" fill={active ? '#ffffff' : '#38bdf8'} stroke="#0c4a6e" strokeWidth="1.1" />
          <rect x="15.5" y="15" width="4.5" height="11.5" rx="1.2" fill={active ? '#fde047' : '#0284c7'} stroke="#0c4a6e" strokeWidth="1.1" />
          <rect x="22.5" y="10.5" width="4.5" height="16" rx="1.2" fill={active ? '#4ade80' : '#0369a1'} stroke="#0c4a6e" strokeWidth="1.1" />
          <path d="M8.5 14.5 L15 10.5 L20.5 12.5 L27.5 6.8" fill="none" stroke={active ? '#fef08a' : '#0c4a6e'} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'ranch':
      return (
        <svg viewBox="0 0 36 36" className="w-6 h-6 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id="navRanchCap" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={active ? '#fde047' : '#fef9c3'} />
              <stop offset="100%" stopColor={active ? '#d97706' : '#fcd34d'} />
            </linearGradient>
          </defs>
          <rect x="2" y="3" width="32" height="31" rx="10" fill={active ? '#78350f' : '#d97706'} opacity={active ? '0.9' : '0.32'} />
          <rect x="2" y="1.5" width="32" height="30" rx="10" fill="url(#navRanchCap)" stroke={active ? '#ffffff' : '#fbbf24'} strokeWidth="1.2" />
          <rect x="5" y="3" width="26" height="6" rx="3" fill="#ffffff" opacity="0.35" />
          <path d="M13 20 L11 28.5 L18 25.8 L25 28.5 L23 20" fill={active ? '#15803d' : '#16a34a'} stroke="#451a03" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="18" cy="14" r="7" fill="#fef08a" stroke="#78350f" strokeWidth="1.5" />
          <polygon points="18,9.8 19.3,12.5 22.3,12.8 20,14.8 20.6,17.7 18,16.2 15.4,17.7 16,14.8 13.7,12.8 16.7,12.5" fill="#d97706" />
        </svg>
      );
    case 'my':
      return (
        <svg viewBox="0 0 36 36" className="w-6 h-6 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id="navMyCap" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={active ? '#a78bfa' : '#ede9fe'} />
              <stop offset="100%" stopColor={active ? '#6d28d9' : '#c4b5fd'} />
            </linearGradient>
          </defs>
          <rect x="2" y="3" width="32" height="31" rx="10" fill={active ? '#2e1065' : '#7c3aed'} opacity={active ? '0.9' : '0.32'} />
          <rect x="2" y="1.5" width="32" height="30" rx="10" fill="url(#navMyCap)" stroke={active ? '#ffffff' : '#a78bfa'} strokeWidth="1.2" />
          <rect x="5" y="3" width="26" height="6" rx="3" fill="#ffffff" opacity="0.28" />
          <circle cx="18" cy="12.5" r="4.8" fill={active ? '#fef08a' : '#7c3aed'} stroke={active ? '#2e1065' : '#4c1d95'} strokeWidth="1.4" />
          <path d="M9.5 26.8 C9.5 20.5 26.5 20.5 26.5 26.8 Z" fill={active ? '#ffffff' : '#5b21b6'} stroke={active ? '#2e1065' : '#4c1d95'} strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const WalletStat2DIcon: React.FC<{
  kind: 'earnings' | 'today' | 'assets' | 'plan';
}> = ({ kind }) => {
  switch (kind) {
    case 'earnings':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="36" height="36" rx="11" fill="#fef9c3" stroke="#fcd34d" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="10" fill="#facc15" stroke="#92400e" strokeWidth="1.6" />
          <path d="M16 22 L19 19 L21.5 21 L25 16" fill="none" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'today':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="36" height="36" rx="11" fill="#dcfce7" stroke="#86efac" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="10" fill="#22c55e" stroke="#14532d" strokeWidth="1.6" />
          <path d="M20 14 V20 L24 23" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'assets':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="36" height="36" rx="11" fill="#ecfdf5" stroke="#86efac" strokeWidth="1.5" />
          <polygon points="9,20 20,10 31,20" fill="#b45309" stroke="#78350f" strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="11.5" y="19" width="17" height="11" rx="1.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.4" />
          <rect x="17" y="22.5" width="6" height="7.5" fill="#fef3c7" />
        </svg>
      );
    case 'plan':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="36" height="36" rx="11" fill="#fffbeb" stroke="#fde68a" strokeWidth="1.5" />
          <path d="M20 9 L29 13 V20 C29 25.5 25 29.5 20 31 C15 29.5 11 25.5 11 20 V13 Z" fill="#16a34a" stroke="#14532d" strokeWidth="1.6" />
          <path d="M16 20 L19 23 L24.5 17" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const Payment2DIcon: React.FC<{ method: 'duitnow' | 'card' | 'wallet' }> = ({ method }) => {
  switch (method) {
    case 'duitnow':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="36" height="36" rx="11" fill="#fdf2f8" stroke="#f9a8d4" strokeWidth="1.5" />
          <rect x="10" y="10" width="8" height="8" rx="1.5" fill="#db2777" />
          <rect x="22" y="10" width="8" height="8" rx="1.5" fill="#db2777" />
          <rect x="10" y="22" width="8" height="8" rx="1.5" fill="#db2777" />
          <rect x="22" y="22" width="4" height="4" rx="1" fill="#9d174d" />
          <rect x="26" y="26" width="4" height="4" rx="1" fill="#db2777" />
        </svg>
      );
    case 'card':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="36" height="36" rx="11" fill="#ecfeff" stroke="#99f6e4" strokeWidth="1.5" />
          <rect x="8" y="12" width="24" height="16" rx="3" fill="#0f766e" stroke="#134e4a" strokeWidth="1.4" />
          <rect x="8" y="16" width="24" height="3.5" fill="#134e4a" />
          <rect x="11" y="22" width="6" height="3.5" rx="1" fill="#fde047" />
        </svg>
      );
    case 'wallet':
      return (
        <svg viewBox="0 0 40 40" className="w-9 h-9 shrink-0" aria-hidden="true">
          <rect x="2" y="2" width="36" height="36" rx="11" fill="#fffbeb" stroke="#fcd34d" strokeWidth="1.5" />
          <rect x="9" y="13" width="22" height="15" rx="4" fill="#d97706" stroke="#78350f" strokeWidth="1.4" />
          <rect x="22" y="17.5" width="10" height="6" rx="2.5" fill="#fef3c7" stroke="#78350f" strokeWidth="1.2" />
          <circle cx="25.5" cy="20.5" r="1.4" fill="#78350f" />
        </svg>
      );
  }
};

export const DailyTaskGoatMedallion2D: React.FC<{ active: boolean }> = ({ active }) => (
  <svg viewBox="0 0 80 80" className="w-full h-full overflow-visible" aria-hidden="true">
    <defs>
      <radialGradient id="dailyGoatBg" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stopColor="#fefce8" />
        <stop offset="68%" stopColor="#dcfce7" />
        <stop offset="100%" stopColor="#86efac" />
      </radialGradient>
      <linearGradient id="dailyCoinGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fde047" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#ca8a04" />
      </linearGradient>
    </defs>

    {/* Spinning Outer Sunburst / Coin Gear Ring */}
    <g
      className="animate-spin-medallion"
      style={{ transformOrigin: '40px 40px' }}
    >
      <circle
        cx="40"
        cy="40"
        r="37"
        fill="none"
        stroke="url(#dailyCoinGold)"
        strokeWidth="3.2"
        strokeDasharray="6 3.6"
        strokeLinecap="round"
      />
      <circle
        cx="40"
        cy="40"
        r="33.5"
        fill="none"
        stroke={active ? '#16a34a' : '#15803d'}
        strokeWidth="2.2"
        strokeDasharray="10 5"
      />
      {/* 4 Orbiting Golden Sparkle Dots */}
      <circle cx="40" cy="3" r="2.6" fill="#fef08a" stroke="#b45309" strokeWidth="0.9" />
      <circle cx="77" cy="40" r="2.6" fill="#fef08a" stroke="#b45309" strokeWidth="0.9" />
      <circle cx="40" cy="77" r="2.6" fill="#fef08a" stroke="#b45309" strokeWidth="0.9" />
      <circle cx="3" cy="40" r="2.6" fill="#fef08a" stroke="#b45309" strokeWidth="0.9" />
    </g>

    {/* Crisp Stationary Inner Medallion */}
    <circle
      cx="40"
      cy="40"
      r="30.5"
      fill="url(#dailyGoatBg)"
      stroke={active ? '#14532d' : '#15803d'}
      strokeWidth="2.6"
    />

    {/* Crystal-Clear 2D Royal Boer Goat Portrait */}
    <g className="animate-goat-chew" style={{ transformOrigin: '40px 46px' }}>
      {/* Soft Grass Base Inside Badge */}
      <path d="M14 55 Q40 48 66 55 A28 28 0 0 1 14 55 Z" fill="#22c55e" opacity="0.28" />

      {/* Neck & Collar */}
      <path
        d="M31 47 L28 66 Q40 70 52 66 L49 47 Z"
        fill="#fffbeb"
        stroke="#78350f"
        strokeWidth="1.6"
      />
      <path
        d="M30 55 Q40 59 50 55"
        fill="none"
        stroke="#15803d"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Shiny Gold Bell */}
      <circle cx="40" cy="60" r="3.4" fill="#fbbf24" stroke="#92400e" strokeWidth="1.2" />
      <circle cx="39" cy="59" r="0.9" fill="#fef9c3" />

      {/* Floppy Chestnut-Brown Boer Ears */}
      <path
        d="M28 32 C19 33 17 44 23 48 C27 49 30 43 31 37 Z"
        fill="#b45309"
        stroke="#78350f"
        strokeWidth="1.5"
      />
      <path
        d="M52 32 C61 33 63 44 57 48 C53 49 50 43 49 37 Z"
        fill="#b45309"
        stroke="#78350f"
        strokeWidth="1.5"
      />

      {/* Curved Golden Horns */}
      <path
        d="M33 27 Q26 16 19 20 Q25 22 30 30 Z"
        fill="#f59e0b"
        stroke="#78350f"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M47 27 Q54 16 61 20 Q55 22 50 30 Z"
        fill="#f59e0b"
        stroke="#78350f"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Goat Head (Crisp Cream White + Brown Cheek Patches) */}
      <path
        d="M29 31 C29 24 51 24 51 31 L50 45 C49 52 44 55 40 55 C36 55 31 52 30 45 Z"
        fill="#ffffff"
        stroke="#78350f"
        strokeWidth="1.7"
      />
      <path d="M29.5 32 C33 32 35 37 33 43 L30 43 Z" fill="#c2410c" opacity="0.85" />
      <path d="M50.5 32 C47 32 45 37 47 43 L50 43 Z" fill="#c2410c" opacity="0.85" />

      {/* Mini Royal Crown */}
      <path
        d="M34 25 L36 19 L40 23 L44 19 L46 25 Z"
        fill="#fde047"
        stroke="#92400e"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Bright Expressive Eyes */}
      <circle cx="35" cy="37" r="2.2" fill="#132a1c" />
      <circle cx="45" cy="37" r="2.2" fill="#132a1c" />
      <circle cx="34.3" cy="36.3" r="0.8" fill="#ffffff" />
      <circle cx="44.3" cy="36.3" r="0.8" fill="#ffffff" />

      {/* Cute Pink Muzzle & Happy Smile */}
      <ellipse cx="40" cy="47.5" rx="5.2" ry="3.4" fill="#fecdd3" stroke="#9f1239" strokeWidth="1" />
      <path
        d="M37.5 48.2 Q40 50.5 42.5 48.2"
        fill="none"
        stroke="#881337"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </g>
  </svg>
);

export const CashMoneyLogo2D: React.FC<{
  size?: 'sm' | 'lg';
  className?: string;
}> = ({ size = 'sm', className = '' }) => {
  const uid = React.useId().replace(/:/g, '');
  const dims = size === 'lg' ? 'w-32 h-28' : 'w-16 h-16';
  return (
    <svg
      viewBox="0 0 140 120"
      className={`${dims} ${className} drop-shadow-sm select-none`}
      aria-label="RGF Cash Code Money Logo"
    >
      <defs>
        <linearGradient id={`${uid}-billBack`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#16a34a" />
          <stop offset="100%" stopColor="#0f5132" />
        </linearGradient>
        <linearGradient id={`${uid}-billFront`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="55%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
        <linearGradient id={`${uid}-goldCoin`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
        <linearGradient id={`${uid}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      {/* Subtle Soft Mint Backing Halo */}
      <ellipse cx="70" cy="64" rx="54" ry="44" fill="#dcfce7" opacity="0.85" />

      {/* Back Banknote (Tilted Left) */}
      <g transform="translate(16, 26) rotate(-11 45 28)">
        <rect
          x="0"
          y="0"
          width="92"
          height="52"
          rx="8"
          fill={`url(#${uid}-billBack)`}
          stroke="#052e16"
          strokeWidth="2.2"
        />
        <rect
          x="6"
          y="6"
          width="80"
          height="40"
          rx="5"
          fill="none"
          stroke="#bbf7d0"
          strokeWidth="1.2"
          strokeDasharray="3 2"
        />
        <text
          x="14"
          y="22"
          fontSize="11"
          fontWeight="900"
          fill="#fef08a"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          RM
        </text>
      </g>

      {/* Middle Banknote (Tilted Right) */}
      <g transform="translate(30, 22) rotate(8 45 28)">
        <rect
          x="0"
          y="0"
          width="92"
          height="52"
          rx="8"
          fill="#15803d"
          stroke="#052e16"
          strokeWidth="2.2"
        />
        <rect
          x="6"
          y="6"
          width="80"
          height="40"
          rx="5"
          fill="none"
          stroke="#86efac"
          strokeWidth="1.2"
        />
      </g>

      {/* Main Crisp Foreground Banknote Stack */}
      <g className="animate-float-gentle">
        <rect
          x="22"
          y="33"
          width="96"
          height="54"
          rx="9"
          fill={`url(#${uid}-billFront)`}
          stroke="#052e16"
          strokeWidth="2.4"
        />
        {/* Filigree inner note border */}
        <rect
          x="28"
          y="39"
          width="84"
          height="42"
          rx="6"
          fill="#f0fdf4"
          fillOpacity="0.16"
          stroke="#dcfce7"
          strokeWidth="1.4"
        />
        {/* Gold Currency Strap Around Stack */}
        <rect
          x="61"
          y="32"
          width="18"
          height="56"
          rx="3"
          fill={`url(#${uid}-band)`}
          stroke="#78350f"
          strokeWidth="1.8"
        />
        {/* Corner Note Denominations */}
        <text
          x="33"
          y="51"
          fontSize="10.5"
          fontWeight="900"
          fill="#ffffff"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          RM
        </text>
        <text
          x="93"
          y="75"
          fontSize="10.5"
          fontWeight="900"
          fill="#ffffff"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          CASH
        </text>

        {/* Central Gleaming RM Gold Medallion Coin */}
        <circle
          cx="70"
          cy="60"
          r="21"
          fill={`url(#${uid}-goldCoin)`}
          stroke="#78350f"
          strokeWidth="2.3"
        />
        <circle
          cx="70"
          cy="60"
          r="16.5"
          fill="none"
          stroke="#fef9c3"
          strokeWidth="1.4"
          strokeDasharray="2.5 2"
        />
        <text
          x="70"
          y="64.5"
          textAnchor="middle"
          fontSize="14.5"
          fontWeight="900"
          fill="#78350f"
          letterSpacing="-0.5"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          RM
        </text>

        {/* Mini Royal Crown Emblem Perched on Coin Top */}
        <path
          d="M61 40 L63.5 33 L70 37.5 L76.5 33 L79 40 Z"
          fill="#fde047"
          stroke="#92400e"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </g>

      {/* Secondary Mint Coin Accent Right */}
      <g transform="translate(106, 78)">
        <circle cx="0" cy="0" r="11" fill={`url(#${uid}-goldCoin)`} stroke="#78350f" strokeWidth="1.8" />
        <text
          x="0"
          y="3.5"
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="900"
          fill="#78350f"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          $
        </text>
      </g>

      {/* Subtle Crisp Four-Point Star Accents (Vector Geometry) */}
      <path d="M18 32 L20 26 L22 32 L28 34 L22 36 L20 42 L18 36 L12 34 Z" fill="#facc15" stroke="#92400e" strokeWidth="0.9" />
      <path d="M122 24 L123.5 19.5 L125 24 L129.5 25.5 L125 27 L123.5 31.5 L122 27 L117.5 25.5 Z" fill="#facc15" stroke="#92400e" strokeWidth="0.9" />
    </svg>
  );
};

export const MagicGiftBox2D: React.FC<{
  state?: 'sealed' | 'typing' | 'opened';
  bonusAmount?: number;
  className?: string;
}> = ({ state = 'sealed', bonusAmount, className = '' }) => {
  const uid = React.useId().replace(/:/g, '');
  const isOpened = state === 'opened';
  const isTyping = state === 'typing';

  return (
    <svg
      viewBox="0 0 180 150"
      className={`w-44 h-36 select-none drop-shadow-md ${className}`}
      aria-label="Magic Cash Gift Box"
    >
      <defs>
        <linearGradient id={`${uid}-boxBody`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#16a34a" />
          <stop offset="55%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#0f5132" />
        </linearGradient>
        <linearGradient id={`${uid}-boxLid`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
        <linearGradient id={`${uid}-ribbon`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="45%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
        <linearGradient id={`${uid}-bill`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="50%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
        <radialGradient id={`${uid}-vaultGlow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef08a" stopOpacity="0.6" />
          <stop offset="65%" stopColor="#facc15" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Subtle Warm Sunburst Rays Behind Gift Chest */}
      <g
        transform="translate(90, 74)"
        opacity={isOpened ? 0.92 : isTyping ? 0.65 : 0.4}
      >
        <circle cx="0" cy="0" r="64" fill={`url(#${uid}-vaultGlow)`} />
        <g className="animate-magic-rays-spin">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <polygon
              key={deg}
              points="0,0 -6,-62 6,-62"
              fill="#fef08a"
              opacity="0.14"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>
      </g>

      {/* Ground Shadow */}
      <ellipse cx="90" cy="136" rx="54" ry="7.5" fill="#052e16" opacity="0.45" />

      {/* Main Gift Chest Container */}
      <g className={state === 'sealed' ? 'animate-magic-gift-rock' : ''} style={{ transformOrigin: '90px 104px' }}>
        {/* Inner Dark Chest Opening Cavity (visible when typing or opened) */}
        {(isTyping || isOpened) && (
          <path
            d="M44 74 L136 74 L132 62 L48 62 Z"
            fill="#451a03"
            stroke="#ca8a04"
            strokeWidth="1.5"
          />
        )}

        {/* Erupting Magic Banknotes & RM Coins Inside Gift Box */}
        {isTyping && (
          <g className="animate-float-gentle">
            <rect
              x="66"
              y="48"
              width="48"
              height="28"
              rx="4"
              fill={`url(#${uid}-bill)`}
              stroke="#052e16"
              strokeWidth="1.6"
              transform="rotate(-8 90 62)"
            />
            <circle cx="92" cy="54" r="12" fill={`url(#${uid}-ribbon)`} stroke="#78350f" strokeWidth="1.8" />
            <text
              x="92"
              y="58"
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="900"
              fill="#78350f"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              RM
            </text>
          </g>
        )}

        {isOpened && (
          <g>
            {/* Fanned Rising Banknotes */}
            <g transform="translate(46, 32) rotate(-18 24 16)">
              <rect x="0" y="0" width="54" height="30" rx="4" fill={`url(#${uid}-bill)`} stroke="#052e16" strokeWidth="1.8" />
              <text x="9" y="19" fontSize="9.5" fontWeight="900" fill="#fef08a" fontFamily="ui-sans-serif, system-ui, sans-serif">
                RM
              </text>
            </g>
            <g transform="translate(82, 28) rotate(16 24 16)">
              <rect x="0" y="0" width="54" height="30" rx="4" fill={`url(#${uid}-bill)`} stroke="#052e16" strokeWidth="1.8" />
              <text x="27" y="19" fontSize="9" fontWeight="900" fill="#ffffff" fontFamily="ui-sans-serif, system-ui, sans-serif">
                CASH
              </text>
            </g>

            {/* Center Reward Medallion Coin */}
            <g className="animate-float-gentle">
              <circle cx="90" cy="43" r="22" fill={`url(#${uid}-ribbon)`} stroke="#78350f" strokeWidth="2.4" />
              <circle cx="90" cy="43" r="17.5" fill="none" stroke="#fef9c3" strokeWidth="1.3" strokeDasharray="2.5 2" />
              <text
                x="90"
                y={bonusAmount ? '41' : '47'}
                textAnchor="middle"
                fontSize={bonusAmount ? '10' : '14'}
                fontWeight="900"
                fill="#78350f"
                fontFamily="ui-sans-serif, system-ui, sans-serif"
              >
                {bonusAmount ? `+RM` : 'RM'}
              </text>
              {bonusAmount !== undefined && (
                <text
                  x="90"
                  y="52"
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="900"
                  fill="#052e16"
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                >
                  {bonusAmount % 1 === 0 ? bonusAmount.toFixed(0) : bonusAmount.toFixed(2)}
                </text>
              )}
            </g>

            {/* Floating Mini Coins */}
            <g className="animate-magic-coin-rise">
              <circle cx="48" cy="24" r="7.5" fill={`url(#${uid}-ribbon)`} stroke="#78350f" strokeWidth="1.4" />
              <text x="48" y="27" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#78350f">
                $
              </text>
              <circle cx="134" cy="26" r="8" fill={`url(#${uid}-ribbon)`} stroke="#78350f" strokeWidth="1.4" />
              <text x="134" y="29" textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#78350f">
                $
              </text>
            </g>
          </g>
        )}

        {/* Gift Box Lower Body */}
        <rect
          x="42"
          y="72"
          width="96"
          height="62"
          rx="10"
          fill={`url(#${uid}-boxBody)`}
          stroke="#052e16"
          strokeWidth="2.4"
        />
        {/* Inner decorative box panel highlight */}
        <rect
          x="48"
          y="78"
          width="84"
          height="50"
          rx="7"
          fill="none"
          stroke="#86efac"
          strokeOpacity="0.3"
          strokeWidth="1.2"
        />

        {/* Vertical Gold Ribbon on Box Body */}
        <rect
          x="80"
          y="71"
          width="20"
          height="64"
          fill={`url(#${uid}-ribbon)`}
          stroke="#78350f"
          strokeWidth="1.9"
        />
        {/* Horizontal Gold Ribbon on Box Body */}
        <rect
          x="41"
          y="96"
          width="98"
          height="14"
          fill={`url(#${uid}-ribbon)`}
          stroke="#78350f"
          strokeWidth="1.7"
        />

        {/* Center Royal Seal Clasp */}
        <circle cx="90" cy="103" r="13.5" fill="#14532d" stroke="#fde047" strokeWidth="2.2" />
        <path
          d="M83 106 L85.5 98.5 L90 102.5 L94.5 98.5 L97 106 Z"
          fill="#fde047"
          stroke="#78350f"
          strokeWidth="1"
          strokeLinejoin="round"
        />

        {/* Gift Box Lid (Tilts up when typing or pops open when claimed) */}
        <g
          transform={
            isOpened
              ? 'translate(-12, -28) rotate(-22 40 68)'
              : isTyping
              ? 'translate(-4, -9) rotate(-9 40 68)'
              : 'translate(0, 0)'
          }
          style={{ transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)' }}
        >
          {/* Lid Base */}
          <rect
            x="34"
            y="54"
            width="112"
            height="22"
            rx="7"
            fill={`url(#${uid}-boxLid)`}
            stroke="#052e16"
            strokeWidth="2.4"
          />
          {/* Ribbon Across Lid */}
          <rect
            x="80"
            y="53.5"
            width="20"
            height="23"
            rx="2"
            fill={`url(#${uid}-ribbon)`}
            stroke="#78350f"
            strokeWidth="1.9"
          />
          {/* Sculpted Big Golden Gift Bow */}
          <path
            d="M90 54 C74 36 52 40 60 54 Z"
            fill={`url(#${uid}-ribbon)`}
            stroke="#78350f"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M90 54 C106 36 128 40 120 54 Z"
            fill={`url(#${uid}-ribbon)`}
            stroke="#78350f"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle
            cx="90"
            cy="52"
            r="7.5"
            fill="#fde047"
            stroke="#78350f"
            strokeWidth="2"
          />
        </g>
      </g>

      {/* Crisp Geometric Magic Star Accents */}
      <path d="M24 44 L26.5 36 L29 44 L37 46.5 L29 49 L26.5 57 L24 49 L16 46.5 Z" fill="#fef08a" stroke="#92400e" strokeWidth="1" />
      <path d="M153 34 L155 27 L157 34 L164 36 L157 38 L155 45 L153 38 L146 36 Z" fill="#facc15" stroke="#92400e" strokeWidth="1" />
      <path d="M148 92 L149.5 87 L151 92 L156 93.5 L151 95 L149.5 100 L148 95 L143 93.5 Z" fill="#fef08a" stroke="#92400e" strokeWidth="0.9" />
    </svg>
  );
};


