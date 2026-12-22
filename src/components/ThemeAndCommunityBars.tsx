import React from 'react';
import {
  Palette,
  X,
  Check,
  Sparkles,
  MessageCircle,
  Send,
  Moon,
  Sun,
  Power,
  ExternalLink
} from 'lucide-react';
import { SiteConfig } from '../types/rgf';
import { AppLang, LANG_TEXT } from '../utils/i18n';

export type ThemeModeId = 'sage' | 'emerald' | 'ivory' | 'sky' | 'rose' | 'midnight';

export interface RgfThemeMode {
  id: ThemeModeId;
  name: string;
  tagline: string;
  isDark?: boolean;
  swatchOuter: string;
  swatchShell: string;
  swatchHeader: string;
  swatchAccent: string;
  swatchBorder: string;
  previewText: string;
  filterLabel: string;
}

export const RGF_THEME_MODES: RgfThemeMode[] = [
  {
    id: 'sage',
    name: 'Classic Sage',
    tagline: 'Original clean farm green',
    swatchOuter: '#eef3ec',
    swatchShell: '#f7f9f5',
    swatchHeader: '#ffffff',
    swatchAccent: '#15803d',
    swatchBorder: '#dce6de',
    previewText: '#132a1c',
    filterLabel: 'Default'
  },
  {
    id: 'emerald',
    name: 'Royal Emerald',
    tagline: 'Rich fresh mint pasture tint',
    swatchOuter: '#d9eee2',
    swatchShell: '#ecf7f1',
    swatchHeader: '#f2fbf6',
    swatchAccent: '#0f766e',
    swatchBorder: '#b5ddc6',
    previewText: '#0d2b1b',
    filterLabel: 'Mint Glow'
  },
  {
    id: 'ivory',
    name: 'Ivory Gold',
    tagline: 'Warm luxury cream & amber',
    swatchOuter: '#efe8d8',
    swatchShell: '#faf6ec',
    swatchHeader: '#fffcf4',
    swatchAccent: '#a16207',
    swatchBorder: '#e2d5b7',
    previewText: '#2a2112',
    filterLabel: 'Warm Silk'
  },
  {
    id: 'sky',
    name: 'Sky Mist',
    tagline: 'Crisp cool morning breeze',
    swatchOuter: '#ddeaf3',
    swatchShell: '#eef6fb',
    swatchHeader: '#f5fbff',
    swatchAccent: '#0369a1',
    swatchBorder: '#c1d9ea',
    previewText: '#102636',
    filterLabel: 'Cool Mist'
  },
  {
    id: 'rose',
    name: 'Rose Quartz',
    tagline: 'Soft pastel blush elegance',
    swatchOuter: '#f1e3e8',
    swatchShell: '#fbf1f4',
    swatchHeader: '#fff8fa',
    swatchAccent: '#be123c',
    swatchBorder: '#e5cbd4',
    previewText: '#2e1821',
    filterLabel: 'Soft Rose'
  },
  {
    id: 'midnight',
    name: 'Midnight Forest',
    tagline: 'Low-glare royal dark mode',
    isDark: true,
    swatchOuter: '#050f0a',
    swatchShell: '#0a1b13',
    swatchHeader: '#0f271c',
    swatchAccent: '#34d399',
    swatchBorder: '#234937',
    previewText: '#e7f4ec',
    filterLabel: 'Dark Mode'
  }
];

export const isValidThemeMode = (val: unknown): val is ThemeModeId =>
  typeof val === 'string' && RGF_THEME_MODES.some((t) => t.id === val);

export const sanitizeHttpUrl = (raw?: string): string => {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
};

export type DynamicBannerStyle = 'emerald' | 'gold' | 'royal' | 'ruby' | 'ocean';

const DYNAMIC_BANNER_THEMES: Record<
  DynamicBannerStyle,
  { wrap: string; badge: string; label: string; swatch: string }
> = {
  emerald: {
    wrap: 'bg-gradient-to-r from-[#064e3b] via-[#15803d] to-[#0f766e] border-[#042f2e] text-white',
    badge: 'bg-amber-300 text-[#052e16]',
    label: 'Emerald',
    swatch: '#15803d',
  },
  gold: {
    wrap: 'bg-gradient-to-r from-[#78350f] via-[#b45309] to-[#a16207] border-[#451a03] text-amber-50',
    badge: 'bg-white text-[#78350f]',
    label: 'Royal Gold',
    swatch: '#b45309',
  },
  royal: {
    wrap: 'bg-gradient-to-r from-[#312e81] via-[#4338ca] to-[#6d28d9] border-[#1e1b4b] text-indigo-50',
    badge: 'bg-amber-300 text-[#1e1b4b]',
    label: 'Royal Violet',
    swatch: '#4f46e5',
  },
  ruby: {
    wrap: 'bg-gradient-to-r from-[#881337] via-[#be123c] to-[#9f1239] border-[#4c0519] text-rose-50',
    badge: 'bg-amber-200 text-[#4c0519]',
    label: 'Ruby Luxe',
    swatch: '#be123c',
  },
  ocean: {
    wrap: 'bg-gradient-to-r from-[#0c4a6e] via-[#0284c7] to-[#0e7490] border-[#082f49] text-sky-50',
    badge: 'bg-emerald-300 text-[#082f49]',
    label: 'Ocean Blue',
    swatch: '#0284c7',
  },
};

export const DYNAMIC_BANNER_STYLE_OPTIONS = (
  Object.keys(DYNAMIC_BANNER_THEMES) as DynamicBannerStyle[]
).map((key) => ({
  id: key,
  label: DYNAMIC_BANNER_THEMES[key].label,
  swatch: DYNAMIC_BANNER_THEMES[key].swatch,
}));

export const DynamicAdminTextBar: React.FC<{
  siteConfig: SiteConfig;
  isPreview?: boolean;
  className?: string;
}> = ({ siteConfig, isPreview = false, className = '' }) => {
  const enabled = siteConfig.dynamicBannerEnabled ?? true;
  const text = (siteConfig.dynamicBannerText || '').trim();
  if (!isPreview && (!enabled || !text)) return null;

  const displayText =
    text || 'Enter any custom announcement text in Admin Panel to display it live here.';
  const styleKey: DynamicBannerStyle =
    siteConfig.dynamicBannerStyle && DYNAMIC_BANNER_THEMES[siteConfig.dynamicBannerStyle]
      ? siteConfig.dynamicBannerStyle
      : 'emerald';
  const theme = DYNAMIC_BANNER_THEMES[styleKey];
  const shouldScroll = displayText.length > 42;

  return (
    <div
      className={`${isPreview ? '' : 'mx-3.5'} ${className} relative overflow-hidden rounded-xl border-b-[2.5px] px-2 py-1.5 flex items-center gap-2 shadow-xs ${theme.wrap}`}
    >
      <span className="rgf-sheen-fast" aria-hidden="true" />
      <span
        className={`relative z-10 shrink-0 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider inline-flex items-center gap-0.5 shadow-2xs ${theme.badge}`}
      >
        <Sparkles className="w-2.5 h-2.5" />
        Live
      </span>
      <div className="relative z-10 flex-1 min-w-0 overflow-hidden">
        {shouldScroll ? (
          <div className="rgf-marquee-track text-[10.5px] font-extrabold tracking-tight">
            <span className="pr-10">{displayText}</span>
            <span className="pr-10" aria-hidden="true">
              {displayText}
            </span>
          </div>
        ) : (
          <p className="text-[10.5px] font-extrabold tracking-tight truncate">{displayText}</p>
        )}
      </div>
    </div>
  );
};

interface TopCommunityNotifBarProps {
  siteConfig: SiteConfig;
  isDarkTheme?: boolean;
  onDismiss?: () => void;
  isPreview?: boolean;
  lang?: AppLang;
}

export const TopCommunityNotifBar: React.FC<TopCommunityNotifBarProps> = ({
  siteConfig,
  isDarkTheme = false,
  onDismiss,
  isPreview = false,
  lang = 'en'
}) => {
  const t = LANG_TEXT[lang];
  const bannerEnabled = siteConfig.communityBannerEnabled ?? true;
  const waUrl = sanitizeHttpUrl(siteConfig.whatsappGroupUrl);
  const tgUrl = sanitizeHttpUrl(siteConfig.telegramGroupUrl);
  const showWa = (siteConfig.whatsappGroupEnabled ?? true) && Boolean(waUrl);
  const showTg = (siteConfig.telegramGroupEnabled ?? true) && Boolean(tgUrl);

  if (!isPreview && (!bannerEnabled || (!showWa && !showTg))) {
    return null;
  }

  const rawTitle = (siteConfig.communityBannerTitle || '').trim();
  const rawSubtitle = (siteConfig.communityBannerSubtitle || '').trim();
  const title =
    !rawTitle || rawTitle === 'Join Official RGF Community'
      ? t.joinCommunity
      : rawTitle;
  const subtitle =
    !rawSubtitle || rawSubtitle === 'Daily updates, tips & live payout proofs'
      ? t.communitySubtitle
      : rawSubtitle;

  return (
    <div
      className={`${isPreview ? '' : 'mx-3.5'} rounded-2xl border border-b-[3px] px-2.5 py-1.5 shadow-xs animate-pop-in ${
        isDarkTheme
          ? 'bg-gradient-to-r from-[#0e2a20] via-[#102e26] to-[#0f2533] border-[#255442] text-[#ecfdf5]'
          : 'bg-gradient-to-r from-[#eefbf2] via-[#ffffff] to-[#edf6fd] border-[#b7dcc5] text-[#132a1c]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
              isDarkTheme ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[#dcfce7] text-[#15803d]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
          </span>
          <div className="min-w-0 flex items-baseline gap-1.5 truncate">
            <p className="text-[11px] font-extrabold leading-tight truncate">{title}</p>
            <p
              className={`text-[9.5px] leading-tight truncate hidden sm:block ${
                isDarkTheme ? 'text-[#9ec0ac]' : 'text-[#4b6355]'
              }`}
            >
              {subtitle}
            </p>
          </div>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close community group notification"
            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition ${
              isDarkTheme
                ? 'text-[#9ec0ac] hover:bg-white/10'
                : 'text-[#4b6355] hover:bg-black/5'
            }`}
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        {showWa && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={isPreview ? (e) => e.preventDefault() : undefined}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#22c55e] to-[#16a34a] border-b-[2.5px] border-[#14532d] active:translate-y-[1px] active:border-b text-white text-[10.5px] font-extrabold shadow-xs transition"
          >
            <MessageCircle className="w-3 h-3 shrink-0" />
            <span className="truncate">{t.whatsappGroup}</span>
            <ExternalLink className="w-2.5 h-2.5 opacity-85 shrink-0" />
          </a>
        )}
        {showTg && (
          <a
            href={tgUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={isPreview ? (e) => e.preventDefault() : undefined}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#38bdf8] to-[#0284c7] border-b-[2.5px] border-[#075985] active:translate-y-[1px] active:border-b text-white text-[10.5px] font-extrabold shadow-xs transition"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{t.telegramGroup}</span>
            <ExternalLink className="w-2.5 h-2.5 opacity-80 shrink-0" />
          </a>
        )}
        {isPreview && !showWa && !showTg && (
          <div className="w-full text-center text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl py-1.5 px-2">
            Both group buttons are hidden or missing a valid https:// URL
          </div>
        )}
      </div>
    </div>
  );
};

interface ThemeModePickerModalProps {
  isOpen: boolean;
  themeMode: ThemeModeId;
  onSelectTheme: (id: ThemeModeId) => void;
  onToggleCustomMode: () => void;
  onClose: () => void;
}

export const ThemeModePickerModal: React.FC<ThemeModePickerModalProps> = ({
  isOpen,
  themeMode,
  onSelectTheme,
  onToggleCustomMode,
  onClose
}) => {
  if (!isOpen) return null;
  const active = RGF_THEME_MODES.find((t) => t.id === themeMode) || RGF_THEME_MODES[0];
  const isCustomOn = themeMode !== 'sage';

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-[420px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto animate-pop-in border ${
          active.isDark
            ? 'bg-[#0e2219] border-[#254b39] text-[#ecfdf5]'
            : 'bg-white border-[#dce6de] text-[#132a1c]'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b pb-3 ${
            active.isDark ? 'border-[#1f3f2f]' : 'border-[#e4ece6]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-2xl flex items-center justify-center border shrink-0"
              style={{
                backgroundColor: active.isDark ? 'rgba(52,211,153,0.16)' : active.swatchOuter,
                borderColor: active.swatchBorder,
                color: active.swatchAccent
              }}
            >
              <Palette className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold leading-tight">
                Color Mode &amp; Background
              </h3>
              <p
                className={`text-[10.5px] leading-tight mt-0.5 ${
                  active.isDark ? 'text-[#9ec0ac]' : 'text-[#4b6355]'
                }`}
              >
                Preview filters &amp; switch your RGF atmosphere
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close color mode picker"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
              active.isDark
                ? 'bg-[#173627] text-[#cfe5d7] hover:bg-[#1f4734]'
                : 'bg-[#edf3ee] text-[#132a1c] hover:bg-[#dce8df]'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Color Mode Master ON / OFF Switch */}
        <div
          className={`flex items-center justify-between gap-3 p-3 rounded-2xl border ${
            active.isDark
              ? 'bg-[#132d21] border-[#254b39]'
              : 'bg-[#f7f9f5] border-[#dce6de]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Power
              className={`w-4 h-4 shrink-0 ${
                isCustomOn ? 'text-emerald-500' : 'text-slate-400'
              }`}
            />
            <div className="min-w-0">
              <p className="text-xs font-extrabold leading-tight">
                Custom Color Filter: {isCustomOn ? 'ON' : 'OFF'}
              </p>
              <p
                className={`text-[10px] leading-tight mt-0.5 ${
                  active.isDark ? 'text-[#9ec0ac]' : 'text-[#4b6355]'
                }`}
              >
                {isCustomOn
                  ? `Using ${active.name} (${active.filterLabel})`
                  : 'Default Classic Sage background is active'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleCustomMode}
            aria-label="Toggle custom color mode"
            className={`w-12 h-6.5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
              isCustomOn ? 'bg-[#15803d] justify-end' : 'bg-slate-300 justify-start'
            }`}
          >
            <span className="w-5.5 h-5.5 rounded-full bg-white shadow-sm block" />
          </button>
        </div>

        {/* 6 Live Swatch Filter Cards */}
        <div className="grid grid-cols-2 gap-2.5">
          {RGF_THEME_MODES.map((m) => {
            const selected = m.id === themeMode;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectTheme(m.id)}
                className={`text-left rounded-2xl border p-2.5 transition-all relative overflow-hidden ${
                  selected
                    ? 'ring-2 shadow-md'
                    : 'hover:opacity-95'
                }`}
                style={{
                  backgroundColor: m.swatchShell,
                  borderColor: selected ? m.swatchAccent : m.swatchBorder,
                  color: m.previewText,
                  ['--tw-ring-color' as string]: m.swatchAccent
                }}
              >
                {/* Mini App Chrome Preview */}
                <div
                  className="rounded-xl border p-2 space-y-1.5 mb-2"
                  style={{
                    backgroundColor: m.swatchOuter,
                    borderColor: m.swatchBorder
                  }}
                >
                  <div
                    className="h-3.5 rounded-md flex items-center justify-between px-1.5 border"
                    style={{
                      backgroundColor: m.swatchHeader,
                      borderColor: m.swatchBorder
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: m.swatchAccent }}
                    />
                    <span className="flex items-center gap-0.5">
                      <span
                        className="w-3 h-1 rounded-full opacity-50"
                        style={{ backgroundColor: m.previewText }}
                      />
                      {m.isDark ? (
                        <Moon className="w-2 h-2 opacity-80" />
                      ) : (
                        <Sun className="w-2 h-2 opacity-70" />
                      )}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <div
                      className="h-5 rounded-md border"
                      style={{
                        backgroundColor: m.swatchHeader,
                        borderColor: m.swatchBorder
                      }}
                    />
                    <div
                      className="h-5 rounded-md"
                      style={{ backgroundColor: m.swatchAccent }}
                    />
                  </div>
                </div>

                <div className="flex items-start justify-between gap-1">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-extrabold leading-tight truncate">
                      {m.name}
                    </p>
                    <p
                      className="text-[9.5px] leading-tight mt-0.5 truncate opacity-80"
                    >
                      {m.tagline}
                    </p>
                  </div>
                  {selected && (
                    <span
                      className="w-4.5 h-4.5 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: m.swatchAccent,
                        color: m.isDark ? '#062015' : '#ffffff'
                      }}
                    >
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <p
            className={`text-[10px] leading-snug ${
              active.isDark ? 'text-[#9ec0ac]' : 'text-[#556e5f]'
            }`}
          >
            Tap the palette icon in the header anytime to switch colors.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 transition active:scale-[0.98]"
            style={{
              backgroundColor: active.swatchAccent,
              color: active.isDark ? '#062015' : '#ffffff'
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
