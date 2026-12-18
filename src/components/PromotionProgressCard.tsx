import React, { useMemo, useState } from 'react';
import {
  FileText,
  CheckCircle2,
  Sparkles,
  Lock,
  ChevronLeft,
  ChevronRight,
  Award,
  ArrowUpRight
} from 'lucide-react';
import { ManagementRankRule } from '../types/rgf';

interface PromotionProgressCardProps {
  ranks: ManagementRankRule[];
  currentRoleTitle?: string | null;
  validReferrals: number;
  teamSizeCount: number;
  minDirectRequired: number;
  minInviteBalance: number;
  hasApprovedModerator: boolean;
  hasPendingApplication: boolean;
  onOpenStory: () => void;
  onOpenApplyModerator: (targetRankId?: string) => void;
}

const RANK_MIN_TEAM_BY_NUMBER: Record<number, number> = {
  1: 0,
  2: 100,
  3: 300,
  4: 800,
  5: 2000,
  6: 5000
};

const RANK_SUB_PARTNER_LABEL: Record<number, string> = {
  1: 'Level A Direct Valid Subordinates',
  2: 'Tier A/B/C Team + 3 Intern Partners',
  3: 'Tier A/B/C Team + 3 Junior Partners',
  4: 'Tier A/B/C Team + 3 Mid-Level Partners',
  5: 'Tier A/B/C Team + 3 Senior Partners',
  6: 'Tier A/B/C Team + 5 Regional Partners'
};

/**
 * Custom gold-rimmed farm partner character medallions (Tier A, Tier B, Tier C)
 * rendered cleanly as crisp SVG portraits with live unlocked/active states.
 */
const PartnerTierAvatar: React.FC<{
  tier: 'A' | 'B' | 'C';
  unlocked: boolean;
  countText: string;
}> = ({ tier, unlocked, countText }) => {
  const palette =
    tier === 'A'
      ? { bg: '#d97706', shirt: '#dc2626', hat: '#92400e', skin: '#f5cfa0', accent: '#fde047' }
      : tier === 'B'
      ? { bg: '#15803d', shirt: '#2563eb', hat: '#78350f', skin: '#f4c794', accent: '#86efac' }
      : { bg: '#0f766e', shirt: '#ea580c', hat: '#14532d', skin: '#f6d2a7', accent: '#fef08a' };

  return (
    <div className="flex flex-col items-center gap-1 min-w-[68px]">
      <div
        className={`relative w-14 h-14 rounded-full p-[3px] transition-all duration-300 ${
          unlocked
            ? 'bg-gradient-to-b from-[#fde047] via-[#eab308] to-[#b45309] shadow-md scale-[1.03]'
            : 'bg-gradient-to-b from-[#cbd5e1] to-[#94a3b8] opacity-85'
        }`}
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-[#f0fdf4] relative">
          <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id={`tier-bg-${tier}`} cx="50%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="100%" stopColor={unlocked ? '#86efac' : '#cbd5e1'} />
              </radialGradient>
            </defs>
            <rect width="64" height="64" fill={`url(#tier-bg-${tier})`} />
            {/* Pasture hills */}
            <path d="M0 48 Q24 38 64 46 L64 64 L0 64 Z" fill={unlocked ? '#16a34a' : '#64748b'} />
            {/* Farmer / Partner shoulders */}
            <path d="M13 64 C14 48 50 48 51 64 Z" fill={palette.shirt} />
            <path d="M23 51 L26 64 M41 51 L38 64" stroke="#1e3a8a" strokeWidth="4" strokeLinecap="round" />
            {/* Neck & Face */}
            <rect x="27" y="42" width="10" height="8" rx="4" fill={palette.skin} />
            <circle cx="32" cy="33" r="11" fill={palette.skin} />
            {/* Eyes & Friendly Smile */}
            <circle cx="28.5" cy="32" r="1.4" fill="#1e293b" />
            <circle cx="35.5" cy="32" r="1.4" fill="#1e293b" />
            <path d="M28.5 37 Q32 40 35.5 37" fill="none" stroke="#9a3412" strokeWidth="1.6" strokeLinecap="round" />
            {/* Hat / Hijab / Rancher Cap */}
            {tier === 'C' ? (
              <>
                <path
                  d="M19 34 C19 20 45 20 45 34 L47 49 L17 49 Z"
                  fill={palette.hat}
                  opacity="0.92"
                />
                <circle cx="32" cy="33" r="9.5" fill={palette.skin} />
                <circle cx="28.8" cy="32.2" r="1.35" fill="#1e293b" />
                <circle cx="35.2" cy="32.2" r="1.35" fill="#1e293b" />
                <path d="M29 36.8 Q32 39.4 35 36.8" fill="none" stroke="#9a3412" strokeWidth="1.5" strokeLinecap="round" />
              </>
            ) : (
              <>
                <ellipse cx="32" cy="24" rx="16" ry="3.8" fill={palette.hat} />
                <path d="M22 24 C22 14 42 14 42 24 Z" fill={palette.hat} />
                <rect x="22" y="21.5" width="20" height="2.6" rx="1" fill={palette.accent} />
              </>
            )}
          </svg>
        </div>

        {/* Tier Badge Pill */}
        <span
          className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white text-[9.5px] font-black flex items-center justify-center shadow-xs ${
            unlocked ? 'bg-[#16a34a] text-white' : 'bg-[#64748b] text-white'
          }`}
        >
          {unlocked ? '✓' : tier}
        </span>
      </div>
      <span className="text-[10px] font-extrabold text-[#3f5949] tabular-nums whitespace-nowrap">
        Tier {tier} · {countText}
      </span>
    </div>
  );
};

export const PromotionProgressCard: React.FC<PromotionProgressCardProps> = ({
  ranks,
  currentRoleTitle,
  validReferrals,
  teamSizeCount,
  minDirectRequired,
  minInviteBalance,
  hasApprovedModerator,
  hasPendingApplication,
  onOpenStory,
  onOpenApplyModerator
}) => {
  const enabledRanks = useMemo(() => ranks.filter((r) => r.enabled), [ranks]);

  // Determine the user's current active rank index & default next promotion target
  const defaultTargetIndex = useMemo(() => {
    if (enabledRanks.length === 0) return 0;
    if (!currentRoleTitle) return 0;
    const matchIdx = enabledRanks.findIndex(
      (r) =>
        r.title.toLowerCase() === currentRoleTitle.toLowerCase() ||
        currentRoleTitle.toLowerCase().includes(r.title.split('(')[0].trim().toLowerCase())
    );
    if (matchIdx === -1) return 0;
    return Math.min(enabledRanks.length - 1, matchIdx + 1);
  }, [enabledRanks, currentRoleTitle]);

  const [manualRankOffset, setManualRankOffset] = useState<number | null>(null);
  const activeRankIndex =
    manualRankOffset !== null
      ? Math.max(0, Math.min(enabledRanks.length - 1, manualRankOffset))
      : defaultTargetIndex;

  const targetRank = enabledRanks[activeRankIndex] || enabledRanks[0];

  if (!targetRank) return null;

  const rankNum = targetRank.rankNumber;
  const directGoal = Math.max(1, rankNum === 1 ? minDirectRequired : targetRank.minValidReferrals || minDirectRequired);
  const teamGoal = RANK_MIN_TEAM_BY_NUMBER[rankNum] ?? 0;

  // Estimate A / B / C 3-level breakdown consistently from direct & total team counts
  const tierACount = validReferrals;
  const remainingTeam = Math.max(0, teamSizeCount - tierACount);
  const tierBCount = Math.ceil(remainingTeam * 0.6);
  const tierCCount = Math.max(0, remainingTeam - tierBCount);

  const directMet = tierACount >= directGoal;
  const teamMet = teamGoal === 0 ? true : teamSizeCount >= teamGoal;
  const allTasksCompleted = directMet && teamMet;

  // Progress bar percentage for direct Level A subordinates
  const directPct = Math.min(100, Math.round((tierACount / directGoal) * 100));
  const teamPct =
    teamGoal === 0 ? 100 : Math.min(100, Math.round((teamSizeCount / teamGoal) * 100));

  const tierAUnlocked = tierACount > 0;
  const tierBUnlocked = directMet || tierBCount > 0;
  const tierCUnlocked = allTasksCompleted || tierCCount > 0;

  const displayRankSubtitle =
    rankNum === 1
      ? 'Rakan Kongsi Praktikum · Intern Partner'
      : targetRank.title;

  return (
    <div className="space-y-2.5">
      {/* Top Green "Story job description" Bar */}
      <button
        type="button"
        onClick={onOpenStory}
        className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0f5132] via-[#157347] to-[#14532d] hover:brightness-105 active:translate-y-[1px] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm transition"
      >
        <FileText className="w-4 h-4 text-[#fef08a] shrink-0" />
        <span>Story job description</span>
        <ArrowUpRight className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
      </button>

      {/* Main Promotion Progress Card */}
      <div
        className={`rounded-2xl border p-4 space-y-3.5 shadow-2xs transition ${
          allTasksCompleted
            ? 'bg-gradient-to-b from-[#f0fdf4] to-white border-[#16a34a]'
            : 'bg-white border-[#dbe7de]'
        }`}
      >
        {/* Header + Prev/Next Rank Switcher */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="text-[13.5px] font-extrabold text-[#111827] leading-snug">
              Progress of promotion ({displayRankSubtitle}) :
            </h4>
            <p className="text-[11px] text-[#4b5563] mt-1 leading-relaxed">
              At least (<strong className="text-[#14532d] tabular-nums">{teamGoal}</strong>) members in the three-level team (A/B/C){' '}
              {teamGoal === 0 ? 'for starter qualification' : `must be qualified (Current: ${teamSizeCount})`}
              .
            </p>
          </div>

          {enabledRanks.length > 1 && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                aria-label="Previous rank target"
                disabled={activeRankIndex === 0}
                onClick={() => setManualRankOffset(Math.max(0, activeRankIndex - 1))}
                className="w-7 h-7 rounded-lg border border-[#d1ddd4] bg-[#f7f9f5] disabled:opacity-40 flex items-center justify-center text-[#14532d]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="Next rank target"
                disabled={activeRankIndex >= enabledRanks.length - 1}
                onClick={() =>
                  setManualRankOffset(Math.min(enabledRanks.length - 1, activeRankIndex + 1))
                }
                className="w-7 h-7 rounded-lg border border-[#d1ddd4] bg-[#f7f9f5] disabled:opacity-40 flex items-center justify-center text-[#14532d]"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Three Circular Gold-Framed Partner Medallions (Level A / B / C) */}
        <div className="flex items-center justify-center gap-3 sm:gap-5 py-1.5">
          <PartnerTierAvatar
            tier="A"
            unlocked={tierAUnlocked}
            countText={`${tierACount}`}
          />
          <PartnerTierAvatar
            tier="B"
            unlocked={tierBUnlocked}
            countText={`${tierBCount}`}
          />
          <PartnerTierAvatar
            tier="C"
            unlocked={tierCUnlocked}
            countText={`${tierCCount}`}
          />
        </div>

        {/* Direct Level A Subordinates Requirement + Sleek Progress Track */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <span className="text-[#1f2937] font-semibold">
              At least (<strong className="text-[#14532d] tabular-nums">{directGoal}</strong>) direct level A subordinates.
            </span>
            <span
              className={`font-extrabold tabular-nums whitespace-nowrap shrink-0 ${
                directMet ? 'text-[#15803d]' : 'text-[#2563eb]'
              }`}
            >
              {directPct}%
            </span>
          </div>

          {/* Rounded Progress Track with Integrated Counter Chip (matches screenshot style) */}
          <div className="w-full h-8 rounded-full bg-[#e5e7eb] p-1 relative overflow-hidden flex items-center">
            <div
              className={`h-full rounded-full flex items-center justify-center px-3 transition-all duration-500 shadow-xs ${
                directMet
                  ? 'bg-gradient-to-r from-[#16a34a] to-[#15803d]'
                  : 'bg-[#1d6ef2]'
              }`}
              style={{
                width: `${Math.max(20, directPct)}%`
              }}
            >
              <span className="text-[11px] font-extrabold text-white tabular-nums whitespace-nowrap">
                {Math.min(tierACount, directGoal)} / {directGoal}
              </span>
            </div>
            {tierACount > directGoal && (
              <span className="ml-2 text-[10.5px] font-extrabold text-[#14532d] tabular-nums">
                +{tierACount - directGoal} extra
              </span>
            )}
          </div>
        </div>

        {/* Team A/B/C Progress Bar when rank requires >0 team members */}
        {teamGoal > 0 && (
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#4b5563] font-semibold">
                {RANK_SUB_PARTNER_LABEL[rankNum] || 'Level 1–3 Qualified Team'}
              </span>
              <span className="font-extrabold text-[#14532d] tabular-nums">
                {teamSizeCount} / {teamGoal}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#e5e7eb] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  teamMet ? 'bg-[#16a34a]' : 'bg-[#eab308]'
                }`}
                style={{ width: `${Math.max(6, teamPct)}%` }}
              />
            </div>
          </div>
        )}

        {/* Live Promotion Tasks Checklist */}
        <div className="rounded-xl bg-[#f7f9f5] border border-[#dce6de] p-3 space-y-2 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-extrabold text-[#14532d] inline-flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#ca8a04] shrink-0" />
              <span>Promotion Task Checklist</span>
            </span>
            <span className="font-extrabold text-[#4b6355] tabular-nums">
              {(directMet ? 1 : 0) + (teamMet ? 1 : 0)} / 2 Tasks Done
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[#1f2937]">
                {directMet ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
                )}
                <span>
                  Task 1: {directGoal} Direct Valid Invites (RM {minInviteBalance}+ balance)
                </span>
              </span>
              <span
                className={`font-extrabold tabular-nums whitespace-nowrap shrink-0 ${
                  directMet ? 'text-[#15803d]' : 'text-[#64748b]'
                }`}
              >
                {tierACount}/{directGoal}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[#1f2937]">
                {teamMet ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-[#9ca3af] shrink-0" />
                )}
                <span>
                  Task 2: 3-Level Team A/B/C ({teamGoal === 0 ? 'Starter Open' : `${teamGoal} Members`})
                </span>
              </span>
              <span
                className={`font-extrabold tabular-nums whitespace-nowrap shrink-0 ${
                  teamMet ? 'text-[#15803d]' : 'text-[#64748b]'
                }`}
              >
                {teamGoal === 0 ? 'Ready ✓' : `${teamSizeCount}/${teamGoal}`}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Status / Action CTA */}
        {allTasksCompleted ? (
          <div className="rounded-xl bg-[#dcfce7] border border-[#4ade80] p-3 flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#14532d] flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#ca8a04] shrink-0" />
                <span>
                  {hasApprovedModerator
                    ? `Promoted: ${currentRoleTitle || targetRank.title}`
                    : hasPendingApplication
                    ? 'Promotion Application Submitted!'
                    : 'Promotion Tasks Completed!'}
                </span>
              </p>
              <p className="text-[10.5px] text-[#166534] mt-0.5 leading-snug">
                {hasApprovedModerator
                  ? 'Salary evaluated on the 1st & credited on the 15th of each month.'
                  : hasPendingApplication
                  ? 'RGF Admin is verifying your 15+ team promotion submission.'
                  : `You unlocked ${targetRank.title} (${targetRank.maxSalaryLabel}).`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenApplyModerator(targetRank.id)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#14532d] hover:bg-[#166534] text-[#fef08a] text-[11px] font-extrabold whitespace-nowrap shrink-0 transition"
            >
              {hasApprovedModerator
                ? 'View Rank'
                : hasPendingApplication
                ? 'Status'
                : 'Apply Promotion'}
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
            <span className="text-[#5c7264]">
              Invite <strong className="text-[#14532d] tabular-nums">{Math.max(0, directGoal - tierACount)}</strong> more valid members to unlock <strong>{targetRank.title.split('(')[0].trim()}</strong>.
            </span>
            <button
              type="button"
              onClick={() => onOpenApplyModerator(targetRank.id)}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#edf6ef] border border-[#cde0d1] hover:bg-[#dcfce7] text-[#14532d] font-extrabold whitespace-nowrap shrink-0 transition"
            >
              View Rules
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
