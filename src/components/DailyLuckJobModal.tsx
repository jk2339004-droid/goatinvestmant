import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Briefcase,
  Award,
  BookOpen,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  Lock,
  Clock,
  ShieldCheck,
  Users,
  ArrowUpRight,
  UserCheck,
  Copy,
  Send,
  AlertCircle,
  Gift,
  Calendar
} from 'lucide-react';
import {
  InvestmentTier,
  ManagedUser,
  ManagementRankRule,
  ModeratorApplication,
  SiteConfig,
  UserProfile,
  WalletTransaction,
  LOGOS,
  RANK_ROLE_AVATARS
} from '../types/rgf';
import { PromotionProgressCard } from './PromotionProgressCard';
import { ManagementRankInsignia, getRankTeamGoal } from './RankInsigniaBadge';

interface DailyLuckJobModalProps {
  isOpen: boolean;
  onClose: () => void;
  siteConfig: SiteConfig;
  userProfile: UserProfile;
  activePlan: InvestmentTier | null;
  tiers: InvestmentTier[];
  managedUsers: ManagedUser[];
  managementRanks: ManagementRankRule[];
  moderatorApplications: ModeratorApplication[];
  hasDeposited: boolean;
  walletBalance: number;
  livestockValue: number;
  totalEarnings: number;
  transactions: WalletTransaction[];
  checkedInToday: boolean;
  checkInStreak: number;
  lastSpinAt: number | null;
  spinCredits: number;
  totalSpinsUsed: number;
  lastLuckBonus: number | null;
  onSpinDailyLuck: (prizeAmount: number) => void;
  onSelectTierAction: (tier: InvestmentTier) => void;
  onOpenDeposit: (presetAmount?: number) => void;
  onOpenRanch: () => void;
  onSubmitModeratorApplication: (input: {
    targetRankId: string;
    targetRankTitle: string;
    contactHandle: string;
    experienceNote: string;
  }) => boolean;
  onShowToast: (msg: string) => void;
}

type ModalTab = 'position' | 'jobs' | 'story';
type JobSubTab = 'farm' | 'moderator';

interface DaySpinTier {
  day: number;
  multiplier: number;
  isMilestone: boolean;
  milestoneLabel?: string;
  minPrize: number;
  wheelSegments: number[];
}

function getDayBonusCalculation(
  day: number,
  spinMinWin: number,
  displayPrizes: number[]
): DaySpinTier {
  const safeBase = Math.max(0, Number(spinMinWin) || 2.0);
  let multiplier = 1.0;
  let isMilestone = false;
  let milestoneLabel: string | undefined;

  if (day === 7) {
    isMilestone = true;
    milestoneLabel = 'Week 1';
  } else if (day === 14) {
    isMilestone = true;
    milestoneLabel = 'Week 2';
  } else if (day === 21) {
    isMilestone = true;
    milestoneLabel = 'Week 3';
  } else if (day === 30) {
    isMilestone = true;
    milestoneLabel = 'Day 30 VIP';
  }

  const minPrize = Number(safeBase.toFixed(2));
  return { day, multiplier, isMilestone, milestoneLabel, minPrize, wheelSegments: displayPrizes };
}

function formatCooldownTimer(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const DailyLuckJobModal: React.FC<DailyLuckJobModalProps> = ({
  isOpen,
  onClose,
  siteConfig,
  userProfile,
  activePlan,
  tiers,
  managedUsers,
  managementRanks,
  moderatorApplications,
  hasDeposited,
  walletBalance,
  totalEarnings,
  transactions,
  checkedInToday,
  checkInStreak,
  lastSpinAt,
  spinCredits,
  totalSpinsUsed,
  lastLuckBonus,
  onSpinDailyLuck,
  onSelectTierAction,
  onOpenDeposit,
  onOpenRanch,
  onSubmitModeratorApplication,
  onShowToast
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('position');
  const [jobSubTab, setJobSubTab] = useState<JobSubTab>('moderator');
  const [showMemberList, setShowMemberList] = useState<boolean>(false);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [wheelAngle, setWheelAngle] = useState<number>(0);
  const [winningSliceIdx, setWinningSliceIdx] = useState<number | null>(null);
  const [showSpinPopup, setShowSpinPopup] = useState<boolean>(false);
  const [spinPopupWonAmount, setSpinPopupWonAmount] = useState<number | null>(null);
  const [nowTs, setNowTs] = useState<number>(() => Date.now());
  const wasOpenRef = useRef<boolean>(false);

  const spinEnabled = siteConfig.dailySpinEnabled !== false;
  const vipOnly = siteConfig.dailySpinVipOnly !== false;
  const allowDailyMode = siteConfig.dailySpinAllowDailyMode === true;
  const spinMode =
    siteConfig.dailySpinMode === 'daily_vip' && allowDailyMode ? 'daily_vip' : 'per_plan';
  const spinsPerPlan = Math.max(1, Math.floor(Number(siteConfig.spinsPerPlanPurchase ?? 1) || 1));
  const isVipMember = Boolean(hasDeposited && activePlan && activePlan.minAmount > 0);
  const cooldownHours = Math.max(1, Number(siteConfig.dailySpinCooldownHours ?? 24) || 24);
  const cooldownMs = cooldownHours * 60 * 60 * 1000;

  const realPrizes = useMemo(() => {
    const raw = siteConfig.dailySpinRealPrizes;
    if (Array.isArray(raw) && raw.length > 0 && raw.every((n) => typeof n === 'number' && !isNaN(n) && n >= 0)) {
      return raw.slice(0, 6);
    }
    return [1, 2, 3, 4, 5];
  }, [siteConfig.dailySpinRealPrizes]);

  const spinMinWin = useMemo(() => Math.min(...realPrizes), [realPrizes]);
  const spinMaxWin = useMemo(() => Math.max(...realPrizes), [realPrizes]);

  const displayPrizes = useMemo(() => {
    const raw = siteConfig.dailySpinDisplayPrizes;
    if (Array.isArray(raw) && raw.length > 0 && raw.every((n) => typeof n === 'number' && !isNaN(n) && n >= 0)) {
      return raw.slice(0, 6);
    }
    return [200, 500, 800, 1000, 1200];
  }, [siteConfig.dailySpinDisplayPrizes]);

  // Build alternating wheel: real RM 1-5 prizes interleaved between high showcase prizes
  const wheelSlices = useMemo(() => {
    const slices: { amount: number; isReal: boolean }[] = [];
    const maxLen = Math.max(realPrizes.length, displayPrizes.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < displayPrizes.length) {
        slices.push({ amount: displayPrizes[i], isReal: false });
      }
      if (i < realPrizes.length) {
        slices.push({ amount: realPrizes[i], isReal: true });
      }
    }
    // Keep clean max of 12 wedges so labels stay sharp and readable
    return slices.slice(0, 12);
  }, [realPrizes, displayPrizes]);

  const sliceCount = Math.max(2, wheelSlices.length);
  const sliceDeg = 360 / sliceCount;

  const remainingSpinMs =
    spinMode === 'daily_vip'
      ? lastSpinAt !== null
        ? Math.max(0, lastSpinAt + cooldownMs - nowTs)
        : checkedInToday
        ? cooldownMs
        : 0
      : 0;
  const isSpinCoolingDown = spinMode === 'daily_vip' && remainingSpinMs > 0;
  const effectiveSpinCredits = isVipMember ? spinCredits : 0;
  const noCreditsLeft = spinMode === 'per_plan' && effectiveSpinCredits <= 0;
  const cooldownLabel = formatCooldownTimer(remainingSpinMs);

  // Tick every second while modal is open so the 24-hour cooldown countdown updates live
  useEffect(() => {
    if (!isOpen) return;
    setNowTs(Date.now());
    const timer = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  const completedCycleDays = useMemo(() => {
    if (checkInStreak <= 0) return 0;
    return isSpinCoolingDown ? ((checkInStreak - 1) % 30) + 1 : checkInStreak % 30;
  }, [checkInStreak, isSpinCoolingDown]);

  const currentCycleDay = useMemo(() => {
    if (isSpinCoolingDown) return Math.max(1, completedCycleDays);
    return Math.min(30, completedCycleDays + 1);
  }, [isSpinCoolingDown, completedCycleDays]);

  const thirtyDaySchedule = useMemo(
    () =>
      Array.from({ length: 30 }, (_, idx) =>
        getDayBonusCalculation(idx + 1, spinMinWin, displayPrizes)
      ),
    [spinMinWin, displayPrizes]
  );

  const todayCalculation = useMemo(
    () =>
      thirtyDaySchedule[currentCycleDay - 1] ||
      getDayBonusCalculation(currentCycleDay, spinMinWin, displayPrizes),
    [thirtyDaySchedule, currentCycleDay, spinMinWin, displayPrizes]
  );

  const thirtyDayMinTotal = useMemo(
    () => Number((spinMinWin * 30).toFixed(2)),
    [spinMinWin]
  );

  // Automatically open the VIP Bonus Spin Popup when Daily Try Luck + Job opens
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setShowSpinPopup(true);
      setSpinPopupWonAmount(
        (spinMode === 'daily_vip' && isSpinCoolingDown) || (spinMode === 'per_plan' && lastLuckBonus !== null)
          ? lastLuckBonus
          : null
      );
      if (lastLuckBonus === null) {
        setWinningSliceIdx(null);
      }
    }
    if (!isOpen) {
      setShowSpinPopup(false);
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, spinMode, isSpinCoolingDown, lastLuckBonus]);

  // Moderator application form state
  const enabledRanks = useMemo(
    () => managementRanks.filter((r) => r.enabled),
    [managementRanks]
  );
  const [selectedRankId, setSelectedRankId] = useState<string>(
    () => enabledRanks[0]?.id || 'mod-intern'
  );
  const [contactHandle, setContactHandle] = useState<string>(
    () => userProfile.phone || ''
  );
  const [experienceNote, setExperienceNote] = useState<string>('');

  const currentManagedUser = useMemo(
    () => managedUsers.find((u) => u.id === userProfile.memberId) || null,
    [managedUsers, userProfile.memberId]
  );

  const validReferrals = currentManagedUser?.validReferralsCount ?? 0;
  const teamSizeCount = currentManagedUser?.teamSizeCount ?? validReferrals;
  const minRequiredReferrals = siteConfig.moderatorMinReferrals ?? 15;
  const minInviteBalance = siteConfig.moderatorMinInviteBalance ?? 150;
  const applicationsOpen = siteConfig.moderatorApplicationsEnabled !== false;
  const isEligibleForModerator = validReferrals >= minRequiredReferrals;

  const userModeratorApps = useMemo(
    () =>
      moderatorApplications.filter((a) => a.userId === userProfile.memberId),
    [moderatorApplications, userProfile.memberId]
  );
  const latestModeratorApp = userModeratorApps[0] || null;
  const hasPendingApp = latestModeratorApp?.status === 'pending';
  const isApprovedModerator =
    Boolean(currentManagedUser?.managementRole) ||
    latestModeratorApp?.status === 'approved';

  const userLevelCode =
    activePlan?.levelCode || (hasDeposited ? 'Member' : 'Intern Applicant');
  const userPositionTitle = activePlan
    ? `RGF ${activePlan.levelCode || 'Staff'} · ${activePlan.name}`
    : hasDeposited
    ? 'RGF Verified Member (Select Position)'
    : 'RS New Employee · Intern Applicant';

  const dailySalary = activePlan
    ? Number((activePlan.maxRounds * activePlan.taskReward).toFixed(2))
    : 0;

  const totalWithdrawnAmount = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'Withdraw' && t.status !== 'Rejected')
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );

  // Dynamic level distribution across managedUsers + current user
  const levelBreakdown = useMemo(() => {
    const keys = ['Intern', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6'];
    const counts: Record<string, number> = {
      Intern: 0,
      R1: 0,
      R2: 0,
      R3: 0,
      R4: 0,
      R5: 0,
      R6: 0
    };

    const tierById = new Map(tiers.map((t) => [t.id, t]));
    managedUsers.forEach((u) => {
      const plan = u.activePlanId ? tierById.get(u.activePlanId) : null;
      const code = plan?.levelCode || 'Intern';
      if (code === 'Intern' || code === 'intern') {
        counts.Intern += 1;
      } else if (code in counts) {
        counts[code] += 1;
      } else if (code.startsWith('R') || code.startsWith('G')) {
        counts.R6 += 1;
      } else {
        counts.Intern += 1;
      }
    });

    return keys.map((key) => ({
      code: key,
      count: counts[key] || 0,
      isCurrent:
        activePlan?.levelCode === key ||
        (key === 'R6' &&
          Boolean(activePlan?.levelCode) &&
          ['R6', 'G1', 'G2', 'G3'].includes(activePlan!.levelCode!))
    }));
  }, [managedUsers, tiers, activePlan]);

  const enabledTiers = useMemo(() => tiers.filter((t) => t.enabled), [tiers]);

  if (!isOpen) return null;

  const canTryLuckNow = spinEnabled && isVipMember;
  const canSpinRightNow = canTryLuckNow && !isSpinCoolingDown && !noCreditsLeft && !isSpinning;

  const handleTryYourLuck = () => {
    if (!spinEnabled) {
      onShowToast('VIP Bonus Spin is currently paused by Admin.');
      return;
    }
    if (!isVipMember) {
      onShowToast('Deposit & Paid Plan Required! Buy a paid plan (R1–R3) to unlock 1 Bonus Spin.');
      return;
    }
    if (spinMode === 'per_plan' && effectiveSpinCredits <= 0) {
      onShowToast('No spin ticket left! Buy or upgrade a paid plan to earn another spin.');
      return;
    }
    if (isSpinning || isSpinCoolingDown) return;

    // Pick ONLY from REAL winnable slices (never high showcase display-only slices)
    const realIndices = wheelSlices
      .map((s, idx) => (s.isReal ? idx : -1))
      .filter((idx) => idx >= 0);
    if (realIndices.length === 0) return;

    const chosenIndex = realIndices[Math.floor(Math.random() * realIndices.length)];
    const chosenPrize = Number(wheelSlices[chosenIndex].amount.toFixed(2));

    setIsSpinning(true);
    setWinningSliceIdx(null);
    setSpinPopupWonAmount(null);

    // Align exact wedge center beneath top center pointer (0 deg)
    const sliceCenterDeg = chosenIndex * sliceDeg + sliceDeg / 2;
    const desiredMod = ((360 - sliceCenterDeg) % 360 + 360) % 360;
    const currentMod = ((wheelAngle % 360) + 360) % 360;
    const deltaMod = (desiredMod - currentMod + 360) % 360;
    const targetAngle = wheelAngle + 1800 + deltaMod;
    setWheelAngle(targetAngle);

    window.setTimeout(() => {
      setIsSpinning(false);
      setNowTs(Date.now());
      setWinningSliceIdx(chosenIndex);
      setSpinPopupWonAmount(chosenPrize);
      onSpinDailyLuck(chosenPrize);
    }, 2850);
  };

  const handleApplyModeratorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetRank =
      enabledRanks.find((r) => r.id === selectedRankId) || enabledRanks[0];
    if (!targetRank) return;
    const ok = onSubmitModeratorApplication({
      targetRankId: targetRank.id,
      targetRankTitle: targetRank.title,
      contactHandle: contactHandle.trim(),
      experienceNote: experienceNote.trim()
    });
    if (ok) {
      setExperienceNote('');
    }
  };

  const referralPct = Math.min(
    100,
    Math.round((validReferrals / Math.max(1, minRequiredReferrals)) * 100)
  );

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-[460px] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-pop-in">
        {/* Top Modal Header (Bright Pastel Glossy 3D) */}
        <div className="px-3.5 py-3 bg-gradient-to-r from-[#ecfdf5] via-white to-[#fefce8] border-b-2 border-[#86efac] text-[#064e3b] flex items-center justify-between gap-2 shrink-0 relative overflow-hidden">
          <span className="rgf-sheen-fast" aria-hidden="true" />
          <div className="relative z-10 flex items-center gap-2.5 min-w-0 flex-1">
            <img
              src={LOGOS.darkGreenGold}
              alt="RGF Royal Goat Farm"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover border-2 border-[#fbbf24] shadow-xs shrink-0"
            />
            <div className="min-w-0 flex-1">
              <h3 className="text-[14px] font-black leading-tight truncate text-[#065f46]">
                {siteConfig.jobBoardTitle || 'Daily Try Luck + Job'}
              </h3>
              <p className="text-[10.5px] text-[#15803d] font-semibold truncate">
                {siteConfig.jobBoardSubtitle || 'My Position · Partner Career & Avatars · Story'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Try Luck + Job modal"
            className="relative z-10 w-9 h-9 min-w-[36px] min-h-[36px] rounded-full bg-[#f0fdf4] hover:bg-[#dcfce7] border border-[#86efac] flex items-center justify-center text-[#065f46] shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Option Tabs Switcher inside Box (Bright Pastel 3D tabs matching Home menu) */}
        <div className="px-3 pt-2.5 pb-2 bg-gradient-to-r from-[#f0fdf4] via-white to-[#fefce8] border-b border-[#d4e6d9] shrink-0">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-white border border-[#d6e5d9] rounded-2xl shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('position')}
              className={`min-w-0 min-h-[38px] px-1.5 py-1.5 rounded-xl text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 transition-all border border-b-[3.5px] active:translate-y-[1px] ${
                activeTab === 'position'
                  ? 'bg-gradient-to-b from-white via-[#dcfce7] to-[#86efac] border-[#4ade80] border-b-[#16a34a] text-[#065f46] shadow-2xs'
                  : 'bg-[#f8fafc] border-[#e2e8f0] border-b-[#cbd5e1] text-[#475569] hover:bg-[#f0fdf4]'
              }`}
            >
              <Award className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">1. Position</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('jobs')}
              className={`min-w-0 min-h-[38px] px-1.5 py-1.5 rounded-xl text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 transition-all border border-b-[3.5px] active:translate-y-[1px] ${
                activeTab === 'jobs'
                  ? 'bg-gradient-to-b from-white via-[#eff6ff] to-[#bfdbfe] border-[#60a5fa] border-b-[#2563eb] text-[#1e3a8a] shadow-2xs'
                  : 'bg-[#f8fafc] border-[#e2e8f0] border-b-[#cbd5e1] text-[#475569] hover:bg-[#eff6ff]'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">2. Job Ranks</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('story')}
              className={`min-w-0 min-h-[38px] px-1.5 py-1.5 rounded-xl text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 transition-all border border-b-[3.5px] active:translate-y-[1px] ${
                activeTab === 'story'
                  ? 'bg-gradient-to-b from-white via-[#fefce8] to-[#fde68a] border-[#fbbf24] border-b-[#d97706] text-[#78350f] shadow-2xs'
                  : 'bg-[#f8fafc] border-[#e2e8f0] border-b-[#cbd5e1] text-[#475569] hover:bg-[#fefce8]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">3. Story</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-[#f4fbf6] via-[#f8fafc] to-[#f5f3ff]/40">
          {/* ==================== TAB 1: MY POSITION DETAILS + DAILY TRY LUCK ==================== */}
          {activeTab === 'position' && (
            <div className="space-y-3.5">
              {/* Page 1 Visual Banner (Above Page Content) */}
              <div className="relative rounded-2xl overflow-hidden border border-[#166534]/40 shadow-sm h-28 bg-[#0f3d21]">
                <img
                  src={LOGOS.emeraldMeadowCrest}
                  alt="RGF Position & Career Telemetry Banner"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#052e16]/90 via-[#14532d]/75 to-transparent" />
                <div className="absolute inset-0 p-3.5 flex items-center justify-between gap-3 text-white">
                  <div className="min-w-0 space-y-1">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#facc15] text-[#451a03] text-[10px] font-black">
                      MY POSITION HUB
                    </span>
                    <h4 className="text-sm font-extrabold leading-tight truncate">
                      {userPositionTitle}
                    </h4>
                    <p className="text-[11px] text-emerald-100/90 tabular-nums truncate">
                      Daily Salary: RM {dailySalary.toFixed(2)}/day · Invites: {validReferrals}/{minRequiredReferrals}
                    </p>
                  </div>
                  <img
                    src={userProfile.avatarLogo || LOGOS.darkGreenGold}
                    alt="User Badge"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border-2 border-[#facc15] shrink-0 shadow-md"
                  />
                </div>
              </div>

              {/* Current Position & Employee Level Overview */}
              <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3 shadow-2xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#5c7264]">Current Position</p>
                    <h4 className="text-[14px] font-extrabold text-[#132a1c] leading-snug">
                      {userPositionTitle}
                    </h4>
                    <p className="text-[11px] text-[#4b6355] mt-0.5 tabular-nums">
                      ID: {userProfile.memberId} · Total People: <strong>{managedUsers.length}</strong>
                    </p>
                    {currentManagedUser?.managementRole && (
                      <p className="text-[11px] font-extrabold text-[#b45309] mt-1 inline-flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>Official Role: {currentManagedUser.managementRole}</span>
                      </p>
                    )}
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#14532d] text-[#fef08a] text-[11px] font-extrabold whitespace-nowrap shrink-0">
                    {userLevelCode}
                  </span>
                </div>

                {/* Live Promotion Progress Card (Matches Story job description + 3-level A/B/C medallions + X/15 progress) */}
                <PromotionProgressCard
                  ranks={managementRanks}
                  currentRoleTitle={currentManagedUser?.managementRole}
                  validReferrals={validReferrals}
                  teamSizeCount={teamSizeCount}
                  minDirectRequired={minRequiredReferrals}
                  minInviteBalance={minInviteBalance}
                  hasApprovedModerator={isApprovedModerator}
                  hasPendingApplication={hasPendingApp}
                  onOpenStory={() => setActiveTab('story')}
                  onOpenApplyModerator={(targetRankId) => {
                    if (targetRankId) setSelectedRankId(targetRankId);
                    setActiveTab('jobs');
                    setJobSubTab('moderator');
                  }}
                />

                {/* All Career Levels Breakdown (Intern, R1..R6) */}
                <div className="pt-2 border-t border-[#e4ece6]">
                  <div className="flex items-center justify-between text-[11px] mb-2">
                    <span className="font-bold text-[#3f5949]">Staff Levels Directory</span>
                    <span className="text-[#5c7264] tabular-nums">{enabledTiers.length} Job Tiers</span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 text-center">
                    {levelBreakdown.map((lvl) => (
                      <div
                        key={lvl.code}
                        className={`rounded-xl py-1.5 px-1 border transition ${
                          lvl.isCurrent
                            ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                            : 'bg-[#f7f9f5] border-[#dce6de] text-[#3f5949]'
                        }`}
                      >
                        <span className="text-[10.5px] font-extrabold block leading-tight">
                          {lvl.code}
                        </span>
                        <span className="text-[11px] font-extrabold tabular-nums block mt-0.5">
                          {lvl.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Class 1 Split-Tone Summary Card */}
              <div className="relative overflow-hidden rounded-2xl border border-[#cde0d1] bg-white shadow-2xs">
                <div
                  className="absolute inset-y-0 left-0 w-[52%] bg-[#eaf3ec] pointer-events-none"
                  style={{ clipPath: 'polygon(0 0, 100% 0, 82% 100%, 0% 100%)' }}
                />
                <div className="relative p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-extrabold text-[#132a1c]">Class 1</h4>
                      <p className="text-[10.5px] text-[#5c7264]">
                        Position Salary Cap:{' '}
                        <strong className="text-[#14532d] tabular-nums">
                          RM {dailySalary.toFixed(2)}/day
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowMemberList((prev) => !prev)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white border border-[#cde0d1] hover:bg-[#edf6ef] text-[11px] font-extrabold text-[#14532d] inline-flex items-center gap-1 whitespace-nowrap shrink-0 shadow-2xs transition"
                    >
                      <span>{showMemberList ? 'Hide Members' : 'Member List'}</span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 transition-transform ${
                          showMemberList ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-center pt-1 tabular-nums">
                    <div>
                      <strong className="text-lg font-extrabold text-[#132a1c] block leading-tight">
                        {managedUsers.length}
                      </strong>
                      <span className="text-[11px] font-semibold text-[#5c7264]">Total People</span>
                    </div>
                    <div>
                      <strong className="text-lg font-extrabold text-[#15803d] block leading-tight">
                        RM {totalEarnings.toFixed(2)}
                      </strong>
                      <span className="text-[11px] font-semibold text-[#5c7264]">Total Revenue</span>
                    </div>
                    <div>
                      <strong className="text-lg font-extrabold text-[#132a1c] block leading-tight">
                        RM {totalWithdrawnAmount.toFixed(2)}
                      </strong>
                      <span className="text-[11px] font-semibold text-[#5c7264]">Withdrawal Amount</span>
                    </div>
                    <div>
                      <strong className="text-lg font-extrabold text-[#14532d] block leading-tight">
                        RM {walletBalance.toFixed(2)}
                      </strong>
                      <span className="text-[11px] font-semibold text-[#5c7264]">Wallet Balance</span>
                    </div>
                  </div>

                  {showMemberList && (
                    <div className="pt-2.5 border-t border-[#dce6de] space-y-1.5">
                      <p className="text-[11px] font-extrabold text-[#14532d] flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        <span>Active Staff &amp; Herd Members ({managedUsers.length})</span>
                      </p>
                      <div className="divide-y divide-[#e4ece6] bg-white/95 border border-[#dce6de] rounded-xl px-3 max-h-36 overflow-y-auto">
                        {managedUsers.map((member) => {
                          const mPlan = member.activePlanId
                            ? tiers.find((t) => t.id === member.activePlanId)
                            : null;
                          return (
                            <div
                              key={member.id}
                              className="py-2 flex items-center justify-between gap-2 text-[11px]"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-[#132a1c] block truncate">
                                  {member.fullName} ({member.id})
                                </span>
                                <span className="text-[10px] text-[#5c7264]">
                                  Position: {mPlan?.levelCode || 'Intern'} · Herd RM{' '}
                                  {member.walletBalance.toFixed(2)}
                                </span>
                              </div>
                              <span className="font-extrabold text-[#15803d] tabular-nums whitespace-nowrap shrink-0">
                                RM {member.totalEarnings.toFixed(2)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive VIP Bonus Spin Summary Card */}
              <div className="rounded-2xl border-2 border-[#eab308]/80 bg-gradient-to-br from-[#0f3d21] via-[#14532d] to-[#1a5c34] p-4 space-y-3 shadow-sm text-white">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 rounded bg-[#facc15] text-[#451a03] text-[9.5px] font-black uppercase">
                        {vipOnly ? 'VIP EXCLUSIVE' : 'BONUS SPIN'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/15 text-[#fef08a] text-[9.5px] font-extrabold tabular-nums">
                        {spinMode === 'per_plan'
                          ? `${effectiveSpinCredits} Spin${effectiveSpinCredits === 1 ? '' : 's'} Ready`
                          : `Every ${cooldownHours}h`}
                      </span>
                    </div>
                    <p className="text-xs font-extrabold text-white tabular-nums">
                      {!spinEnabled
                        ? 'Spin Temporarily Paused by Admin'
                        : !canTryLuckNow
                        ? 'Buy a Paid Plan (R1–R6) to Unlock'
                        : noCreditsLeft
                        ? `0 Spins Left · Buy Plan (+${spinsPerPlan} Spin)`
                        : isSpinCoolingDown
                        ? `Next Spin in ${cooldownLabel}`
                        : `Win RM ${spinMinWin.toFixed(0)} – RM ${spinMaxWin.toFixed(0)} Guaranteed`}
                    </p>
                    <p className="text-[10.5px] text-emerald-100/85 tabular-nums">
                      {spinMode === 'per_plan'
                        ? `1 Plan Buy = ${spinsPerPlan} Spin · Used: ${totalSpinsUsed}`
                        : `30-Day Est. Min: RM ${thirtyDayMinTotal.toFixed(2)}`}
                    </p>
                  </div>

                  {/* Mini Alternating Wheel Icon */}
                  <button
                    type="button"
                    onClick={() => setShowSpinPopup(true)}
                    aria-label="Open VIP Bonus Spin Wheel"
                    className="relative w-16 h-16 shrink-0 flex items-center justify-center group"
                  >
                    <svg
                      viewBox="0 0 80 80"
                      className="w-16 h-16 drop-shadow-md group-hover:scale-105 transition-transform"
                      style={{
                        transform: `rotate(${wheelAngle}deg)`,
                        transition: 'transform 2.85s cubic-bezier(0.12, 0.85, 0.2, 1)'
                      }}
                    >
                      <circle cx="40" cy="40" r="37" fill="#052e16" stroke="#facc15" strokeWidth="3" />
                      {wheelSlices.map((s, idx) => {
                        const start = idx * sliceDeg - 90;
                        const end = start + sliceDeg;
                        const toRad = (d: number) => (d * Math.PI) / 180;
                        const x1 = 40 + 34 * Math.cos(toRad(start));
                        const y1 = 40 + 34 * Math.sin(toRad(start));
                        const x2 = 40 + 34 * Math.cos(toRad(end));
                        const y2 = 40 + 34 * Math.sin(toRad(end));
                        return (
                          <path
                            key={idx}
                            d={`M40 40 L${x1.toFixed(2)} ${y1.toFixed(2)} A34 34 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`}
                            fill={s.isReal ? '#22c55e' : '#b45309'}
                            stroke="#ffffff"
                            strokeWidth="0.7"
                          />
                        );
                      })}
                      <circle cx="40" cy="40" r="11" fill="#052e16" stroke="#fde047" strokeWidth="2.5" />
                      <text
                        x="40"
                        y="43"
                        textAnchor="middle"
                        fontSize="8"
                        fontWeight="900"
                        fill="#fef08a"
                      >
                        {effectiveSpinCredits > 0 ? `${effectiveSpinCredits}×` : 'VIP'}
                      </text>
                    </svg>
                    <div className="w-0 h-0 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[9px] border-t-[#facc15] absolute -top-1 left-1/2 -translate-x-1/2" />
                  </button>
                </div>

                {/* Real Winnable Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-emerald-200">Real Prizes:</span>
                  {realPrizes.map((amt, idx) => (
                    <span
                      key={`${amt}-${idx}`}
                      className="px-2 py-0.5 rounded-lg bg-[#22c55e]/25 border border-[#4ade80]/60 text-[10.5px] font-extrabold text-[#dcfce7] tabular-nums"
                    >
                      RM {Number(amt).toFixed(0)}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowSpinPopup(true)}
                  className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#facc15] via-[#eab308] to-[#f59e0b] hover:brightness-105 text-[#451a03] text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-xs transition"
                >
                  {!canTryLuckNow || noCreditsLeft ? (
                    <Lock className="w-4 h-4 shrink-0" />
                  ) : (
                    <Sparkles className="w-4 h-4 shrink-0" />
                  )}
                  <span className="tabular-nums">
                    {!spinEnabled
                      ? 'Spin Currently Paused'
                      : !canTryLuckNow
                      ? 'Unlock VIP Bonus Spin (Paid Plan Required)'
                      : noCreditsLeft
                      ? `Open Spin Wheel (0 Left · Buy Plan for +${spinsPerPlan})`
                      : isSpinCoolingDown
                      ? `Next Spin in ${cooldownLabel}`
                      : spinMode === 'per_plan'
                      ? `Spin Now (${effectiveSpinCredits} Ticket${effectiveSpinCredits === 1 ? '' : 's'} Ready)`
                      : `Open VIP Bonus Spin`}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ==================== TAB 2: JOB POSITION DETAILS + ONLINE MODERATOR APPLY ==================== */}
          {activeTab === 'jobs' && (
            <div className="space-y-3">
              {/* Page 2 Visual Banner (Above Job Position Content) */}
              <div className="relative rounded-2xl overflow-hidden border border-[#eab308]/50 shadow-sm h-28 bg-[#0f3d21]">
                <img
                  src={LOGOS.goatFarmWide}
                  alt="RGF Job Positions & Partner Ranks Banner"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#052e16]/90 via-[#14532d]/75 to-transparent" />
                <div className="absolute inset-0 p-3.5 flex items-center justify-between gap-3 text-white">
                  <div className="min-w-0 space-y-1">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#facc15] text-[#451a03] text-[10px] font-black">
                      JOB POSITIONS &amp; RANKS
                    </span>
                    <h4 className="text-sm font-extrabold leading-tight truncate">
                      Herd Levels &amp; Online Moderator Career
                    </h4>
                    <p className="text-[11px] text-emerald-100/90 tabular-nums truncate">
                      Complete milestones to auto-unlock rank application &amp; RM 600–RM 100k+/mo
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/15 border border-[#facc15]/60 flex items-center justify-center shrink-0">
                    <Briefcase className="w-6 h-6 text-[#fef08a]" />
                  </div>
                </div>
              </div>

              {/* Sub-Category Switcher inside Job Position (Online Moderator First, Farm Job Levels Second) */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#e5efe7] rounded-xl">
                <button
                  type="button"
                  onClick={() => setJobSubTab('moderator')}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 transition ${
                    jobSubTab === 'moderator'
                      ? 'bg-[#14532d] text-[#fef08a] shadow-xs'
                      : 'text-[#14532d] hover:bg-white/60'
                  }`}
                >
                  Online Moderator ({minRequiredReferrals}+ Ref)
                </button>
                <button
                  type="button"
                  onClick={() => setJobSubTab('farm')}
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold whitespace-nowrap shrink-0 transition ${
                    jobSubTab === 'farm'
                      ? 'bg-white text-[#14532d] shadow-xs'
                      : 'text-[#4b6355] hover:text-[#132a1c]'
                  }`}
                >
                  Farm Job Levels ({enabledTiers.length})
                </button>
              </div>

              {jobSubTab === 'farm' && (
                <>
                  {/* Highlight Recruitment Banner to Online Moderator Job */}
                  <div className="rounded-2xl bg-gradient-to-r from-[#0f3f22] via-[#14532d] to-[#166534] border-2 border-[#eab308]/60 p-3.5 text-white flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#fef08a]">
                        RGF Online Moderator Recruitment
                      </p>
                      <p className="text-[11px] text-emerald-100/90 mt-0.5 leading-snug">
                        Invite {minRequiredReferrals}+ valid RM {minInviteBalance}+ members to apply for monthly Moderator salary (RM 600 – RM 100,000+).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setJobSubTab('moderator')}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#451a03] text-[11px] font-extrabold whitespace-nowrap shrink-0 transition"
                    >
                      Apply Now
                    </button>
                  </div>

                  <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-xs font-extrabold text-[#132a1c]">
                        All RGF Farm Job Positions ({enabledTiers.length} Levels)
                      </h4>
                      <p className="text-[11px] text-[#5c7264] mt-0.5">
                        Activate free Intern training or upgrade to higher daily salary.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenRanch();
                      }}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#edf6ef] border border-[#cde0d1] text-[11px] font-extrabold text-[#14532d] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <span>Ranch</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {enabledTiers.map((tier) => {
                      const isCurrent = activePlan?.id === tier.id;
                      const isIntern = tier.minAmount === 0;
                      const dailyPay = Number((tier.maxRounds * tier.taskReward).toFixed(2));
                      const canAfford = walletBalance >= tier.minAmount;

                      return (
                        <div
                          key={tier.id}
                          className={`rounded-2xl border p-3.5 transition ${
                            isCurrent
                              ? 'bg-[#edf8ef] border-[#16a34a] shadow-xs'
                              : 'bg-white border-[#cde0d1]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={tier.logoSrc}
                                alt={tier.name}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-xl object-cover border border-[#cde0d1] shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded bg-[#14532d] text-white text-[10px] font-extrabold">
                                    {tier.levelCode || tier.id.toUpperCase()}
                                  </span>
                                  <h5 className="text-xs font-extrabold text-[#132a1c] truncate">
                                    {tier.name}
                                  </h5>
                                </div>
                                <p className="text-[10.5px] text-[#5c7264] mt-0.5 truncate">
                                  {tier.stockLabel} · {tier.durationDays}d contract
                                </p>
                              </div>
                            </div>

                            {isCurrent ? (
                              <span className="text-[11px] font-extrabold text-[#15803d] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Current</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  if (!canAfford && !isIntern) {
                                    onOpenDeposit(tier.minAmount);
                                  } else {
                                    onSelectTierAction(tier);
                                  }
                                }}
                                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] font-extrabold whitespace-nowrap shrink-0 transition ${
                                  isIntern || canAfford
                                    ? 'bg-[#16a34a] hover:bg-[#15803d] text-white'
                                    : 'bg-[#edf6ef] hover:bg-[#dcfce7] text-[#14532d] border border-[#cde0d1]'
                                }`}
                              >
                                {isIntern
                                  ? 'Join Free'
                                  : canAfford
                                  ? 'Select Level'
                                  : `Deposit RM ${tier.minAmount.toLocaleString()}`}
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-4 gap-2 mt-3 pt-2.5 border-t border-[#e4ece6] text-center text-[10.5px] tabular-nums">
                            <div>
                              <span className="text-[#5c7264] block">Position Fee</span>
                              <strong className="text-[#132a1c]">
                                {isIntern ? 'Free' : `RM ${tier.minAmount.toLocaleString()}`}
                              </strong>
                            </div>
                            <div>
                              <span className="text-[#5c7264] block">Daily Tasks</span>
                              <strong className="text-[#132a1c]">{tier.maxRounds}</strong>
                            </div>
                            <div>
                              <span className="text-[#5c7264] block">Per Task</span>
                              <strong className="text-[#132a1c]">RM {tier.taskReward.toFixed(2)}</strong>
                            </div>
                            <div>
                              <span className="text-[#5c7264] block">Daily Salary</span>
                              <strong className="text-[#15803d]">RM {dailyPay.toLocaleString()}</strong>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* ==================== ONLINE MODERATOR & MANAGEMENT PARTNER CAREERS ==================== */}
              {jobSubTab === 'moderator' && (
                <div className="space-y-3.5">
                  {/* Hero Qualification & Progress Card */}
                  <div className="rounded-2xl bg-gradient-to-br from-[#0d3b20] via-[#14532d] to-[#166534] border-2 border-[#eab308]/60 p-4 text-white space-y-3 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-[#fef08a] block">
                          RGF · Royal Goat Farm Management Career
                        </span>
                        <h4 className="text-sm font-extrabold leading-snug mt-0.5">
                          Online Moderator &amp; Partner Job
                        </h4>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold whitespace-nowrap shrink-0 ${
                          isApprovedModerator
                            ? 'bg-[#facc15] text-[#451a03]'
                            : isEligibleForModerator
                            ? 'bg-[#dcfce7] text-[#14532d]'
                            : 'bg-white/15 text-white'
                        }`}
                      >
                        {isApprovedModerator
                          ? 'Active Moderator ✓'
                          : isEligibleForModerator
                          ? 'Eligible ✓'
                          : `${validReferrals}/${minRequiredReferrals} Referrals`}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] tabular-nums">
                        <span>
                          Tier-1 Valid Referrals (Balance ≥ RM {minInviteBalance})
                        </span>
                        <strong className="text-[#fef08a]">
                          {validReferrals} / {minRequiredReferrals}
                        </strong>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-black/30 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#facc15] to-[#4ade80] transition-all duration-300"
                          style={{ width: `${referralPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] text-emerald-100/90 tabular-nums">
                        <span>Level 1–3 Team Size: <strong>{teamSizeCount}</strong> members</span>
                        <span>Eval 1st · Payout 15th</span>
                      </div>
                    </div>

                    {/* Invite Code Copy Bar */}
                    <div className="bg-black/25 border border-white/15 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] text-emerald-100/80 block">
                          Your Official Referral Invite Code
                        </span>
                        <span className="font-mono text-xs font-extrabold text-[#fef08a]">
                          {siteConfig.referralCode}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(siteConfig.referralCode).catch(() => {});
                          onShowToast(`Copied referral code ${siteConfig.referralCode}!`);
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#facc15] hover:bg-[#fde047] text-[#451a03] text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Promotion Progress Tracker inside Online Moderator Hub */}
                  <PromotionProgressCard
                    ranks={managementRanks}
                    currentRoleTitle={currentManagedUser?.managementRole}
                    validReferrals={validReferrals}
                    teamSizeCount={teamSizeCount}
                    minDirectRequired={minRequiredReferrals}
                    minInviteBalance={minInviteBalance}
                    hasApprovedModerator={isApprovedModerator}
                    hasPendingApplication={hasPendingApp}
                    onOpenStory={() => setActiveTab('story')}
                    onOpenApplyModerator={(targetRankId) => {
                      if (targetRankId) setSelectedRankId(targetRankId);
                      const formEl = document.getElementById('rgf-moderator-apply-form');
                      formEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                  />

                  {/* Application Status Banner if user already applied or appointed */}
                  {latestModeratorApp && (
                    <div
                      className={`rounded-2xl border p-3.5 text-xs space-y-1 ${
                        latestModeratorApp.status === 'approved'
                          ? 'bg-[#dcfce7] border-[#4ade80] text-[#14532d]'
                          : latestModeratorApp.status === 'pending'
                          ? 'bg-[#fffbeb] border-[#fcd34d] text-[#92400e]'
                          : 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="font-extrabold">
                          {latestModeratorApp.status === 'approved'
                            ? `Approved: ${latestModeratorApp.targetRankTitle}`
                            : latestModeratorApp.status === 'pending'
                            ? `Application Under Admin Review (${latestModeratorApp.targetRankTitle})`
                            : `Application ${latestModeratorApp.status.toUpperCase()}`}
                        </strong>
                        <span className="text-[10.5px] font-semibold">
                          {latestModeratorApp.appliedAt}
                        </span>
                      </div>
                      {latestModeratorApp.adminRemark && (
                        <p className="text-[11px] leading-snug">
                          Admin Note: {latestModeratorApp.adminRemark}
                        </p>
                      )}
                    </div>
                  )}

                  {/* AUTO-UNLOCK GATE: Apply Form ONLY appears automatically once promotion tasks are completed! */}
                  {!applicationsOpen ? (
                    <div className="bg-[#fef2f2] border border-[#fecaca] rounded-2xl p-4 text-xs font-bold text-[#991b1b] flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>Online Moderator applications are currently paused by RGF Admin.</span>
                    </div>
                  ) : isApprovedModerator ? (
                    <div className="rounded-2xl bg-gradient-to-r from-[#14532d] to-[#15803d] border-2 border-[#facc15] p-4 text-white space-y-1.5 shadow-sm">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-[#fef08a] shrink-0" />
                        <h5 className="text-xs font-extrabold text-[#fef08a]">
                          Active RGF Rank: {currentManagedUser?.managementRole || latestModeratorApp?.targetRankTitle}
                        </h5>
                      </div>
                      <p className="text-[11px] text-emerald-100/90 leading-snug">
                        Your Online Moderator position is active. Continue growing your A/B/C team to unlock higher monthly partner salary tiers!
                      </p>
                    </div>
                  ) : isEligibleForModerator ? (
                    <form
                      id="rgf-moderator-apply-form"
                      onSubmit={handleApplyModeratorSubmit}
                      className="bg-white border-2 border-[#16a34a] rounded-2xl p-4 space-y-3 shadow-md animate-pop-in"
                    >
                      <div className="rounded-xl bg-[#dcfce7] border border-[#86efac] px-3 py-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CheckCircle2 className="w-4 h-4 text-[#15803d] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-extrabold text-[#14532d] truncate">
                              Tasks Completed — Apply Form Auto-Unlocked!
                            </p>
                            <p className="text-[10px] text-[#166534] tabular-nums">
                              Verified {validReferrals}/{minRequiredReferrals} invites · Team {teamSizeCount} members
                            </p>
                          </div>
                        </div>
                        <Sparkles className="w-4 h-4 text-[#ca8a04] shrink-0" />
                      </div>

                      <div className="flex items-center justify-between gap-2 border-b border-[#e4ece6] pb-2">
                        <div>
                          <h5 className="text-xs font-extrabold text-[#14532d]">
                            Apply for RGF Online Moderator Position
                          </h5>
                          <p className="text-[10.5px] text-[#5c7264]">
                            Select an unlocked rank below and submit for Admin approval
                          </p>
                        </div>
                        <UserCheck className="w-4 h-4 text-[#ca8a04] shrink-0" />
                      </div>

                      <div className="space-y-2.5 text-xs">
                        <div>
                          <label className="font-bold text-[#3f5949] block mb-1">
                            Select Unlocked Target Position
                          </label>
                          <select
                            value={selectedRankId}
                            onChange={(e) => setSelectedRankId(e.target.value)}
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
                          >
                            {enabledRanks.map((rank) => {
                              const directNeed =
                                rank.rankNumber === 1
                                  ? minRequiredReferrals
                                  : rank.minValidReferrals || minRequiredReferrals;
                              const teamNeed = getRankTeamGoal(rank.rankNumber);
                              const rankUnlocked =
                                validReferrals >= directNeed && teamSizeCount >= teamNeed;
                              return (
                                <option key={rank.id} value={rank.id} disabled={!rankUnlocked}>
                                  #{rank.rankNumber} · {rank.title} ({rank.maxSalaryLabel})
                                  {rankUnlocked ? ' — UNLOCKED ✓' : ` — Need ${teamNeed} Team`}
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        <div>
                          <label className="font-bold text-[#3f5949] block mb-1">
                            WhatsApp / Telegram Handle
                          </label>
                          <input
                            type="text"
                            value={contactHandle}
                            onChange={(e) => setContactHandle(e.target.value)}
                            placeholder="+60 1X-XXXX XXXX or @telegram_username"
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-semibold outline-none focus:border-[#16a34a]"
                          />
                        </div>

                        <div>
                          <label className="font-bold text-[#3f5949] block mb-1">
                            Team Growth Plan / Moderation Experience
                          </label>
                          <textarea
                            rows={2}
                            value={experienceNote}
                            onChange={(e) => setExperienceNote(e.target.value)}
                            placeholder="Describe your team support & daily online availability..."
                            className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] outline-none focus:border-[#16a34a]"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={hasPendingApp}
                        className="w-full min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-[#14532d] via-[#16a34a] to-[#15803d] disabled:from-[#dce6de] disabled:to-[#dce6de] disabled:text-[#5c7264] border-b-[3px] border-[#052e16] disabled:border-[#c3d3c6] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition"
                      >
                        <Send className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {hasPendingApp
                            ? 'Application Submitted · Awaiting Admin'
                            : 'Submit Online Moderator Application'}
                        </span>
                      </button>
                    </form>
                  ) : (
                    <div className="bg-white border border-dashed border-[#cbd5e1] rounded-2xl p-4 space-y-2.5 text-center">
                      <div className="w-10 h-10 rounded-full bg-[#fef3c7] border border-[#fde68a] text-[#b45309] mx-auto flex items-center justify-center">
                        <Lock className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <h5 className="text-xs font-extrabold text-[#132a1c]">
                          Apply Form Unlocks Automatically After Tasks Complete
                        </h5>
                        <p className="text-[11px] text-[#5c7264] leading-relaxed">
                          Complete <strong>{minRequiredReferrals} valid Tier-1 invites</strong> (each with RM {minInviteBalance}+ balance). As soon as your count hits{' '}
                          <strong className="text-[#14532d] tabular-nums">{minRequiredReferrals}/{minRequiredReferrals}</strong>, the Apply form opens here automatically.
                        </p>
                      </div>
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#f7f9f5] border border-[#dce6de] text-[11px] font-extrabold text-[#14532d] tabular-nums">
                        <span>Current Progress:</span>
                        <span>{validReferrals} / {minRequiredReferrals} Completed</span>
                      </div>
                    </div>
                  )}

                  {/* RGF Management Position Ladder with Custom Crest Logos & Rank Insignia */}
                  <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3">
                    <div className="border-b border-[#e4ece6] pb-2">
                      <h5 className="text-xs font-extrabold text-[#14532d]">
                        RGF Partner Ranks &amp; Insignia Guide ({enabledRanks.length} Levels)
                      </h5>
                      <p className="text-[11px] text-[#5c7264] mt-0.5">
                        Each rank crest unlocks automatically when its invite &amp; team tasks are met · Eval 1st · Payout 15th.
                      </p>
                    </div>

                    <div className="space-y-2.5">
                      {enabledRanks.map((rank) => {
                        const directNeed =
                          rank.rankNumber === 1
                            ? minRequiredReferrals
                            : rank.minValidReferrals || minRequiredReferrals;
                        const teamNeed = getRankTeamGoal(rank.rankNumber);
                        const rankDirectDone = validReferrals >= directNeed;
                        const rankTeamDone = teamNeed === 0 ? true : teamSizeCount >= teamNeed;
                        const rankUnlocked = rankDirectDone && rankTeamDone;
                        const rankProgressPct =
                          teamNeed === 0
                            ? Math.min(100, Math.round((validReferrals / Math.max(1, directNeed)) * 100))
                            : Math.min(
                                100,
                                Math.round(
                                  ((Math.min(1, validReferrals / Math.max(1, directNeed)) +
                                    Math.min(1, teamSizeCount / Math.max(1, teamNeed))) /
                                    2) *
                                    100
                                )
                              );
                        const formattedRankNum =
                          rank.rankNumber < 10 ? `0${rank.rankNumber}` : `${rank.rankNumber}`;
                        const rankStyleByNum: Record<
                          number,
                          { ring: string; chipBg: string; roleTag: string; cardTint: string }
                        > = {
                          1: {
                            ring: 'from-[#4ade80] via-[#16a34a] to-[#065f46]',
                            chipBg: 'bg-[#dcfce7] text-[#14532d] border-[#86efac]',
                            roleTag: 'Chat Moderator',
                            cardTint: 'from-[#f0fdf4] to-white border-[#bbf7d0]',
                          },
                          2: {
                            ring: 'from-[#2dd4bf] via-[#0d9488] to-[#0f766e]',
                            chipBg: 'bg-[#ccfbf1] text-[#115e59] border-[#5eead4]',
                            roleTag: 'Lead Moderator',
                            cardTint: 'from-[#f0fdfa] to-white border-[#99f6e4]',
                          },
                          3: {
                            ring: 'from-[#60a5fa] via-[#2563eb] to-[#0f766e]',
                            chipBg: 'bg-[#dbeafe] text-[#1e40af] border-[#93c5fd]',
                            roleTag: 'Team Manager',
                            cardTint: 'from-[#eff6ff] to-white border-[#bfdbfe]',
                          },
                          4: {
                            ring: 'from-[#fcd34d] via-[#d97706] to-[#14532d]',
                            chipBg: 'bg-[#fef3c7] text-[#92400e] border-[#fcd34d]',
                            roleTag: 'Senior Strategist',
                            cardTint: 'from-[#fffbeb] to-white border-[#fde68a]',
                          },
                          5: {
                            ring: 'from-[#a5b4fc] via-[#4f46e5] to-[#0c4a6e]',
                            chipBg: 'bg-[#e0e7ff] text-[#3730a3] border-[#a5b4fc]',
                            roleTag: 'Regional Director',
                            cardTint: 'from-[#eef2ff] to-white border-[#c7d2fe]',
                          },
                          6: {
                            ring: 'from-[#fde047] via-[#b45309] to-[#064e3b]',
                            chipBg: 'bg-[#14532d] text-[#fde047] border-[#ca8a04]',
                            roleTag: 'Founding Exec',
                            cardTint: 'from-[#fefce8] via-[#f0fdf4] to-white border-[#eab308]',
                          },
                        };
                        const rankStyle =
                          rankStyleByNum[rank.rankNumber] || rankStyleByNum[1];
                        const avatarSrc =
                          rank.logoSrc || RANK_ROLE_AVATARS[rank.id] || '';

                        return (
                          <div
                            key={rank.id}
                            className={`rounded-2xl border border-b-[3px] p-3.5 space-y-2.5 bg-gradient-to-br transition ${
                              rankUnlocked
                                ? 'from-[#dcfce7] via-[#f0fdf4] to-white border-[#16a34a] shadow-sm'
                                : rankStyle.cardTint
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                <div className="relative shrink-0 flex flex-col items-center gap-1">
                                  {avatarSrc ? (
                                    <div
                                      className={`rgf-char-frame relative w-[64px] h-[64px] rounded-2xl p-[3px] bg-gradient-to-br ${
                                        rankUnlocked
                                          ? 'from-[#fde047] via-[#16a34a] to-[#064e3b]'
                                          : rankStyle.ring
                                      }`}
                                    >
                                      <img
                                        src={avatarSrc}
                                        alt={rank.title}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full rounded-[13px] object-cover object-top bg-[#eef3ec]"
                                      />
                                      <div className="absolute -bottom-1.5 -right-1.5 scale-[0.58] origin-bottom-right">
                                        <ManagementRankInsignia
                                          rankNumber={rank.rankNumber}
                                          unlocked={rankUnlocked}
                                          size="sm"
                                        />
                                      </div>
                                    </div>
                                  ) : (
                                    <ManagementRankInsignia
                                      rankNumber={rank.rankNumber}
                                      unlocked={rankUnlocked}
                                      size="md"
                                    />
                                  )}
                                  <span
                                    className={`px-1.5 py-0.5 rounded-md border text-[8.5px] font-black tracking-tight whitespace-nowrap leading-none ${rankStyle.chipBg}`}
                                  >
                                    {rankStyle.roleTag}
                                  </span>
                                </div>
                                <div className="min-w-0 flex-1 space-y-0.5 text-[11px]">
                                  <p className="text-[12.5px] font-extrabold rgf-dyn-heading leading-snug">
                                    {formattedRankNum}. {rank.title}
                                  </p>
                                  <p className="rgf-dyn-muted">
                                    <strong className="rgf-dyn-body">Team:</strong> {rank.teamSizeLabel}
                                  </p>
                                  <p className="rgf-dyn-muted">
                                    <strong className="rgf-dyn-body">Task:</strong> {rank.requirementLabel}
                                  </p>
                                  <p className="rgf-dyn-accent font-semibold">
                                    <strong>Salary:</strong> {rank.rateLabel}
                                  </p>
                                  <p className="font-extrabold text-[#b45309]">
                                    {rank.maxSalaryLabel}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`px-2 py-1 rounded-lg text-[10px] font-extrabold whitespace-nowrap shrink-0 tabular-nums ${
                                  rankUnlocked
                                    ? 'bg-[#16a34a] text-white'
                                    : 'bg-[#e5efe7] text-[#4b6355]'
                                }`}
                              >
                                {rankUnlocked ? 'Unlocked ✓' : `${rankProgressPct}%`}
                              </span>
                            </div>

                            {/* Individual Rank Milestone Bar + Auto Apply Button when Completed */}
                            <div className="pt-1 border-t border-[#e4ece6] flex items-center justify-between gap-2">
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="w-full h-2 rounded-full bg-[#e2e8f0] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      rankUnlocked ? 'bg-[#16a34a]' : 'bg-[#2563eb]'
                                    }`}
                                    style={{ width: `${Math.max(4, rankProgressPct)}%` }}
                                  />
                                </div>
                                <p className="text-[10px] text-[#5c7264] tabular-nums">
                                  Direct: {validReferrals}/{directNeed}
                                  {teamNeed > 0 ? ` · Team: ${teamSizeCount}/${teamNeed}` : ''}
                                </p>
                              </div>

                              {rankUnlocked ? (
                                <button
                                  type="button"
                                  disabled={isApprovedModerator || hasPendingApp}
                                  onClick={() => {
                                    setSelectedRankId(rank.id);
                                    const formEl = document.getElementById('rgf-moderator-apply-form');
                                    formEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                  }}
                                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#14532d] hover:bg-[#166534] disabled:bg-[#dce6de] disabled:text-[#5c7264] text-[#fef08a] text-[10.5px] font-extrabold whitespace-nowrap shrink-0 transition"
                                >
                                  {isApprovedModerator
                                    ? 'Appointed'
                                    : hasPendingApp
                                    ? 'Pending'
                                    : 'Apply Position →'}
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#dce6de] text-[10px] font-bold text-[#64748b] whitespace-nowrap shrink-0">
                                  <Lock className="w-3 h-3" />
                                  <span>Locked</span>
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Salary Calculation Rules & Examples */}
                  <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-2.5 text-[11px]">
                    <h5 className="text-xs font-extrabold text-[#14532d] border-b border-[#e4ece6] pb-2">
                      Management Salary Calculation Rules &amp; Examples
                    </h5>

                    <div className="bg-[#f7f9f5] border border-[#dce6de] rounded-xl p-2.5 space-y-1">
                      <p className="font-extrabold text-[#132a1c]">Example 1: Intern Partner (Online Moderator)</p>
                      <p className="text-[#4b6355]">
                        You meet the promotion requirement (15 Tier-1 valid referrals) and reach 100 team members in January. After Admin approval: <strong>100 × RM 6 = RM 600</strong>.
                      </p>
                    </div>

                    <div className="bg-[#f7f9f5] border border-[#dce6de] rounded-xl p-2.5 space-y-1">
                      <p className="font-extrabold text-[#132a1c]">Example 2: Junior Partner</p>
                      <p className="text-[#4b6355]">
                        Team reaches 300 members and promoted to Junior Partner: <strong>(100 × RM 6) + (200 × RM 7) = RM 2,000</strong>.
                      </p>
                    </div>

                    <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-2.5 space-y-1">
                      <p className="font-extrabold text-[#92400e]">Friendly Reminder (Monthly New Member Rule)</p>
                      <p className="text-[#78350f] leading-relaxed">
                        Monthly management salary counts new qualified members added that month (evaluated on the <strong>1st</strong>, disbursed on the <strong>15th</strong>). If not promoted to Junior Partner at 300 members, salary stays at Intern rate (300 × RM 6 = RM 1,800).
                      </p>
                    </div>
                  </div>

                  {/* 5 Official Requirements */}
                  <div className="bg-[#edf6ef] border border-[#cfe3d3] rounded-2xl p-4 space-y-2 text-[11px] text-[#14532d]">
                    <div className="flex items-center gap-1.5 font-extrabold">
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>RGF Online Moderator Position Requirements</span>
                    </div>
                    <ol className="list-decimal pl-4 space-y-1.5 text-[#3f5949] leading-snug">
                      <li>All moderator &amp; management roles must be applied for and approved by RGF Admin first.</li>
                      <li>Applicants must have at least <strong>{minRequiredReferrals} Tier-1 direct subordinates</strong>.</li>
                      <li>Only invited friends with wallet/investment balance <strong>≥ RM {minInviteBalance}</strong> count as valid members (trial accounts excluded).</li>
                      <li>Moderators must assist their team responsibly and promote stable long-term growth.</li>
                      <li>If a team adds zero new valid members for 30 consecutive days, demotion or cancellation may apply.</li>
                    </ol>
                  </div>
                </div>
              )}

              {/* Bottom 2 Official RGF Farm & Partner Recruitment Banners */}
              <div className="grid grid-cols-1 gap-2.5 pt-2 border-t border-[#dce6de]">
                <div className="relative rounded-2xl overflow-hidden border border-[#166534]/45 shadow-sm h-28 bg-[#0f3d21]">
                  <img
                    src={LOGOS.digitalFarmPanorama}
                    alt="Boer & Saanen Automated Herd Logistics"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-60"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#052e16]/90 via-[#14532d]/70 to-transparent" />
                  <div className="absolute inset-0 p-3.5 flex items-center justify-between gap-2 text-white">
                    <div className="min-w-0 space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded bg-[#4ade80] text-[#052e16] text-[9.5px] font-black">
                        RG ROYAL GOAT FARM
                      </span>
                      <h5 className="text-xs font-extrabold leading-tight truncate">
                        Boer &amp; Saanen Automated Herd Logistics
                      </h5>
                      <p className="text-[10.5px] text-emerald-100/90 leading-snug line-clamp-2">
                        Verified dairy &amp; breeding operations settled daily directly to member wallets.
                      </p>
                    </div>
                    <img
                      src={LOGOS.goatFarmWide}
                      alt="Herd Seal"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover border border-[#facc15]/70 shrink-0"
                    />
                  </div>
                </div>

                <div className="relative rounded-2xl overflow-hidden border border-[#eab308]/60 shadow-sm h-28 bg-[#14532d]">
                  <img
                    src={LOGOS.vibrantBanner}
                    alt="6-Tier Partner Recruitment & Monthly Salary"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-50"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#052e16]/92 via-[#14532d]/75 to-transparent" />
                  <div className="absolute inset-0 p-3.5 flex items-center justify-between gap-2 text-white">
                    <div className="min-w-0 space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded bg-[#facc15] text-[#451a03] text-[9.5px] font-black">
                        CAREER &amp; SALARY RULE
                      </span>
                      <h5 className="text-xs font-extrabold leading-tight truncate">
                        {enabledRanks.length}-Tier Partner Career · Eval 1st · Payout 15th
                      </h5>
                      <p className="text-[10.5px] text-emerald-100/90 leading-snug line-clamp-2">
                        Earn RM 600 to RM 100,000+/month leading valid RGF Tier 1–3 teams.
                      </p>
                    </div>
                    <img
                      src={LOGOS.darkGreenGold}
                      alt="RGF Crown Crest"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-full object-cover border-2 border-[#facc15] shrink-0"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 3: RGF STORY & OFFICIAL JOB DESCRIPTION ==================== */}
          {activeTab === 'story' && (
            <div className="space-y-3.5">
              {/* Page 3 Hero Visual Banner — Bright & Crystal Clear */}
              <div className="bg-white border border-[#4ade80] border-b-[4px] border-b-[#16a34a] rounded-3xl overflow-hidden shadow-sm">
                <div className="relative h-48 sm:h-52 w-full bg-[#e8f5e9]">
                  <img
                    src={LOGOS.digitalFarmPanorama}
                    alt="RG Digital Farm Panorama — Automated Dairy & Solar Barn"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-gradient-to-b from-[#fef9c3] to-[#fde047] border border-[#f59e0b] text-[#78350f] text-[9.5px] font-black shadow-sm tracking-wide">
                    ★ STORY &amp; JOB
                  </span>
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 rounded-2xl bg-white/92 backdrop-blur-xs border border-[#86efac] px-3 py-2 flex items-center gap-2.5 shadow-sm">
                    <img
                      src={LOGOS.darkGreenGold}
                      alt="RGF Crest"
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover border-2 border-[#fbbf24] shadow-xs shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-[13.5px] font-black leading-snug text-[#065f46]">
                        RGF Royal Digital Farm Story
                      </h4>
                      <p className="text-[10px] text-[#3f5949] font-semibold leading-snug">
                        Sustainable Boer &amp; Saanen Dairy Operations across Malaysia
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 space-y-3 bg-gradient-to-b from-white to-[#f0fdf4]">
                  <div className="space-y-2 text-[11.5px] text-[#1d3b29] leading-relaxed">
                    <p>
                      <strong className="rgf-magic-emerald font-black">Royal Goat Farm (RGF)</strong> is Malaysia&apos;s next-generation digital livestock ecosystem built to connect everyday agricultural partners directly with licensed, commercial-scale Boer breeding and Saanen dairy ranches.
                    </p>
                    <p>
                      Powered by solar-roofed climate barns, automated hygienic milking bays, chilled stainless collection silos, and a dedicated cold-chain delivery fleet, our operations turn traditional goat farming into a transparent, trackable daily income partnership. Every registered member — from <strong>Intern</strong> starter partners all the way to <strong>R6 Imperial Dairy</strong> directors — oversees assigned goat units, confirms daily Suapan feeding and barn sanitation logs, and receives predictable rewards settled straight to their RM Wallet.
                    </p>
                    <p>
                      Beyond personal farm returns, RGF builds long-term community leadership through a 6-tier Moderator &amp; Partner career ladder. Active team leaders earn monthly management salaries evaluated on the 1st and disbursed on the 15th, backed by official farm licensing (<strong>RGF-2030-001</strong>) and published staff withdrawal schedules (<strong>RGF-FN-2027-001</strong>).
                    </p>
                  </div>

                  {/* 3 Colorful Operational Metric Tiles */}
                  <div className="grid grid-cols-3 gap-2 text-center pt-1">
                    <div className="rounded-xl bg-gradient-to-b from-[#dcfce7] to-[#f0fdf4] border border-[#86efac] border-b-[3px] py-2 px-1.5">
                      <strong className="text-[13px] font-black text-[#14532d] block tabular-nums">
                        24,500+
                      </strong>
                      <span className="text-[9.5px] font-bold text-[#166534]">Active Goats</span>
                    </div>
                    <div className="rounded-xl bg-gradient-to-b from-[#e0f2fe] to-[#f0f9ff] border border-[#7dd3fc] border-b-[3px] py-2 px-1.5">
                      <strong className="text-[12.5px] font-black text-[#0c4a6e] block">
                        Solar Auto
                      </strong>
                      <span className="text-[9.5px] font-bold text-[#0369a1]">Milking Hub</span>
                    </div>
                    <div className="rounded-xl bg-gradient-to-b from-[#fef3c7] to-[#fffbeb] border border-[#fcd34d] border-b-[3px] py-2 px-1.5">
                      <strong className="text-[13px] font-black text-[#78350f] block tabular-nums">
                        10+ Vans
                      </strong>
                      <span className="text-[9.5px] font-bold text-[#b45309]">Cold Delivery</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Extra Bright Pastel Banner 2: Farm Quality & Breeding Excellence */}
              <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-white via-[#eef2ff] to-[#bfdbfe] border border-[#60a5fa] border-b-[4px] border-b-[#2563eb] p-3.5 text-[#1e3a8a] shadow-2xs">
                <span className="rgf-sheen-fast" aria-hidden="true" />
                <div className="relative z-10 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#dbeafe] border border-[#60a5fa] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-[#1d4ed8]" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] font-black uppercase tracking-wider text-[#2563eb]">
                      Sustainable Breeding Standard
                    </span>
                    <h5 className="text-[12.5px] font-black leading-tight text-[#1e3a8a]">
                      Pedigree Boer &amp; Saanen Certified Herds
                    </h5>
                    <p className="text-[10.5px] text-[#334155] font-semibold leading-snug mt-0.5">
                      Daily herbal silage nutrition, veterinary health logs &amp; fresh Grade-A milk testing.
                    </p>
                  </div>
                </div>
              </div>

              {/* Extra Bright Pastel Banner 3: Transparent Member Protection & Payouts */}
              <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-white via-[#fefce8] to-[#fde68a] border border-[#fbbf24] border-b-[4px] border-b-[#d97706] p-3.5 text-[#78350f] shadow-2xs">
                <span className="rgf-sheen-fast" aria-hidden="true" />
                <div className="relative z-10 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#fef9c3] border border-[#fbbf24] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-[#b45309]" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] font-black uppercase tracking-wider text-[#b45309]">
                      Member Trust &amp; Security
                    </span>
                    <h5 className="text-[12.5px] font-black leading-tight text-[#78350f]">
                      Verified Malaysian Banking &amp; DuitNow QR
                    </h5>
                    <p className="text-[10.5px] text-[#451a03]/85 font-semibold leading-snug mt-0.5">
                      Fund-PIN protected withdrawals, locked bank binding &amp; 24/7 live support assistance.
                    </p>
                  </div>
                </div>
              </div>

              {/* Official Daily Job Duties (Colorful Cards) */}
              <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-4 space-y-2.5 shadow-2xs">
                <h4 className="text-[12.5px] font-black rgf-magic-emerald border-b border-[#e4ece6] pb-2">
                  Daily Staff Job Description &amp; Ranch Tasks
                </h4>
                <div className="space-y-2 text-[11.5px]">
                  {[
                    {
                      num: '01',
                      title: 'Morning Goat Feeding Verification',
                      desc: 'Check Boer & Saanen paddock feed distribution and submit daily feeding confirmation rounds in Daily Task or Working Hall.',
                      bg: 'bg-gradient-to-r from-[#f0fdf4] to-white border-[#86efac]',
                      badge: 'bg-[#16a34a] text-white',
                      heading: 'text-[#14532d]'
                    },
                    {
                      num: '02',
                      title: 'Milking Barn Hygiene Audit',
                      desc: 'Confirm dairy sanitation checks for active goat stalls so fresh milk collection meets quality grade.',
                      bg: 'bg-gradient-to-r from-[#eff6ff] to-white border-[#93c5fd]',
                      badge: 'bg-[#2563eb] text-white',
                      heading: 'text-[#1e3a8a]'
                    },
                    {
                      num: '03',
                      title: 'Fresh Milk Yield Settlement',
                      desc: 'Collect daily yield output based strictly on your active staff level (Intern RM 5/day up to R6 RM 1,200/day).',
                      bg: 'bg-gradient-to-r from-[#fffbeb] to-white border-[#fcd34d]',
                      badge: 'bg-[#d97706] text-white',
                      heading: 'text-[#78350f]'
                    },
                    {
                      num: '04',
                      title: 'Evening Silage & Health Log',
                      desc: 'Complete final herbal fodder inspection to ensure your full daily salary cap is unlocked and withdrawable.',
                      bg: 'bg-gradient-to-r from-[#f5f3ff] to-white border-[#c4b5fd]',
                      badge: 'bg-[#7c3aed] text-white',
                      heading: 'text-[#4c1d95]'
                    }
                  ].map((duty) => (
                    <div
                      key={duty.num}
                      className={`border border-b-[2.5px] rounded-xl p-2.5 flex items-start gap-2.5 ${duty.bg}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg text-[10.5px] font-black flex items-center justify-center shrink-0 shadow-2xs ${duty.badge}`}
                      >
                        {duty.num}
                      </span>
                      <div className="min-w-0">
                        <p className={`font-extrabold ${duty.heading}`}>{duty.title}</p>
                        <p className="text-[10.5px] text-[#3f5949] mt-0.5 leading-snug">{duty.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Schedule, Salary Cap & Withdrawal Policy */}
              <div className="bg-gradient-to-r from-[#ecfdf5] via-[#f0f9ff] to-[#fefce8] border border-[#86efac] border-b-[3px] rounded-2xl p-4 space-y-2 text-[11px] text-[#14532d]">
                <div className="flex items-center gap-1.5 font-extrabold">
                  <Clock className="w-3.5 h-3.5 shrink-0 text-[#0284c7]" />
                  <span className="rgf-magic-emerald">Working Hours &amp; Withdrawal Schedule</span>
                </div>
                <p className="text-[#1f3d2b] leading-relaxed">
                  <strong>Work Days:</strong> Interns (Monday – Sunday) · R1–R6 Staff (Monday – Friday)
                  <br />
                  <strong>Withdrawal Window:</strong> 10:00 AM to 5:00 PM · Minimum RM{' '}
                  {siteConfig.minWithdraw.toFixed(0)} MYR · 1 withdrawal per day.
                </p>
                <div className="flex items-center gap-1.5 pt-1 text-[10.5px] font-bold text-[#15803d]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Licensed RGF Farm Operation · Support: {siteConfig.supportHotline}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================== UNIQUE VIP BONUS SPIN WHEEL POPUP ==================== */}
      {showSpinPopup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="VIP Plan Bonus Spin Wheel"
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3"
        >
          <div className="bg-gradient-to-b from-[#062e18] via-[#0c3f22] to-[#082b16] w-full max-w-[420px] rounded-3xl border-2 border-[#facc15] shadow-2xl overflow-hidden animate-pop-in flex flex-col max-h-[92vh] text-white">
            {/* Popup Header */}
            <div className="px-4 py-3 bg-[#042111]/80 border-b border-[#facc15]/30 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#fef08a] to-[#eab308] text-[#451a03] flex items-center justify-center shrink-0 shadow-xs">
                  <Gift className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {vipOnly && (
                      <span className="px-1.5 py-0.5 rounded bg-[#f59e0b] text-white text-[9.5px] font-black uppercase">
                        VIP ONLY
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-[#16a34a] text-[#dcfce7] text-[9.5px] font-black uppercase tabular-nums">
                      {spinMode === 'per_plan'
                        ? `${effectiveSpinCredits} SPIN${effectiveSpinCredits === 1 ? '' : 'S'} LEFT`
                        : `EVERY ${cooldownHours}H`}
                    </span>
                  </div>
                  <h4 className="text-[13.5px] font-extrabold leading-tight truncate mt-0.5 text-[#fef08a]">
                    RGF Lucky Reward Wheel
                  </h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSpinPopup(false)}
                aria-label="Close VIP Bonus Spin Wheel"
                className="w-10 h-10 min-w-[44px] min-h-[44px] -mr-1.5 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Popup Body */}
            <div className="p-4 space-y-3.5 overflow-y-auto">
              {/* Ticket & Rule Status Strip */}
              <div className="bg-white/10 border border-white/15 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs tabular-nums">
                <div>
                  <span className="text-[10px] font-bold text-emerald-200/90 block uppercase tracking-wide">
                    Spin Tickets
                  </span>
                  <strong className="text-base font-black text-[#fef08a]">
                    {spinMode === 'per_plan'
                      ? `${effectiveSpinCredits} Available`
                      : isSpinCoolingDown
                      ? 'Cooling Down'
                      : '1 Ready'}
                  </strong>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-emerald-200/90 block uppercase tracking-wide">
                    {spinMode === 'per_plan' ? 'Unlock Rule' : 'Interval'}
                  </span>
                  <strong className="text-xs font-extrabold text-white">
                    {spinMode === 'per_plan'
                      ? `1 Plan Buy = ${spinsPerPlan} Spin`
                      : isSpinCoolingDown
                      ? cooldownLabel
                      : `Every ${cooldownHours}h`}
                  </strong>
                </div>
              </div>

              {/* Large Unique Alternating Wheel (Showcase High Values + Real RM 1–5) */}
              <div className="flex flex-col items-center justify-center py-1">
                <div className="relative w-[264px] h-[264px] flex items-center justify-center">
                  {/* Soft ambient ring glow */}
                  <div className="absolute inset-2 rounded-full bg-[#facc15]/15 blur-lg pointer-events-none" />

                  {/* Top Precision Pointer Needle */}
                  <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center drop-shadow-lg pointer-events-none">
                    <div className="w-4 h-4 rounded-full bg-[#facc15] border-2 border-[#7f1d1d] -mb-2 shadow-xs" />
                    <div className="w-0 h-0 border-l-[11px] border-l-transparent border-r-[11px] border-r-transparent border-t-[20px] border-t-[#ef4444]" />
                  </div>

                  {/* Rotating SVG Wheel */}
                  <svg
                    viewBox="0 0 240 240"
                    className="w-[264px] h-[264px] drop-shadow-2xl relative z-10"
                    style={{
                      transform: `rotate(${wheelAngle}deg)`,
                      transition: isSpinning
                        ? 'transform 2.85s cubic-bezier(0.12, 0.85, 0.2, 1)'
                        : 'none'
                    }}
                  >
                    {/* Outer Brushed Gold Rim */}
                    <circle cx="120" cy="120" r="116" fill="#14532d" stroke="#facc15" strokeWidth="6" />
                    <circle cx="120" cy="120" r="108" fill="#052e16" stroke="#fde047" strokeWidth="1.5" />

                    {/* Decorative Marquee Lights around the Bezel */}
                    {Array.from({ length: 16 }).map((_, i) => {
                      const a = ((i * 360) / 16 - 90) * (Math.PI / 180);
                      const lx = 120 + 112 * Math.cos(a);
                      const ly = 120 + 112 * Math.sin(a);
                      return (
                        <circle
                          key={`bulb-${i}`}
                          cx={lx.toFixed(2)}
                          cy={ly.toFixed(2)}
                          r={i % 2 === 0 ? '2.6' : '1.9'}
                          fill={i % 2 === 0 ? '#fef08a' : '#f97316'}
                          opacity={isSpinning ? '1' : '0.9'}
                        />
                      );
                    })}

                    {/* Alternating Prize Wedges */}
                    {wheelSlices.map((slice, idx) => {
                      const startDeg = idx * sliceDeg - 90;
                      const endDeg = startDeg + sliceDeg;
                      const midDeg = startDeg + sliceDeg / 2;
                      const toRad = (d: number) => (d * Math.PI) / 180;
                      const outerR = 104;
                      const x1 = 120 + outerR * Math.cos(toRad(startDeg));
                      const y1 = 120 + outerR * Math.sin(toRad(startDeg));
                      const x2 = 120 + outerR * Math.cos(toRad(endDeg));
                      const y2 = 120 + outerR * Math.sin(toRad(endDeg));
                      const tx = 120 + 70 * Math.cos(toRad(midDeg));
                      const ty = 120 + 70 * Math.sin(toRad(midDeg));
                      const largeArc = sliceDeg > 180 ? 1 : 0;

                      const isWinner = winningSliceIdx === idx;
                      const hasFinishedWin = winningSliceIdx !== null && !isSpinning;

                      // High-value display slices = warm royal amber/crimson; Real RM 1–5 slices = crisp mint/emerald
                      const fillColor = isWinner
                        ? '#22c55e'
                        : slice.isReal
                        ? idx % 4 === 1
                          ? '#ecfdf5'
                          : '#dcfce7'
                        : idx % 4 === 0
                        ? '#991b1b'
                        : '#b45309';

                      const textColor = isWinner
                        ? '#ffffff'
                        : slice.isReal
                        ? '#065f46'
                        : '#fef08a';

                      const labelText = `RM ${Number(slice.amount).toFixed(
                        Number.isInteger(slice.amount) ? 0 : 1
                      )}`;

                      return (
                        <g
                          key={`slice-${idx}`}
                          style={{
                            opacity: hasFinishedWin && !isWinner ? 0.52 : 1,
                            transition: 'opacity 300ms ease'
                          }}
                        >
                          <path
                            d={`M120 120 L${x1.toFixed(2)} ${y1.toFixed(2)} A${outerR} ${outerR} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`}
                            fill={fillColor}
                            stroke={isWinner ? '#fef08a' : '#f8fafc'}
                            strokeWidth={isWinner ? '3.2' : '1.4'}
                          />
                          <text
                            x={tx.toFixed(2)}
                            y={ty.toFixed(2)}
                            textAnchor="middle"
                            dominantBaseline="central"
                            transform={`rotate(${midDeg + 90}, ${tx.toFixed(2)}, ${ty.toFixed(2)})`}
                            fontSize={slice.isReal ? '11.5' : '10.5'}
                            fontWeight="900"
                            fill={textColor}
                          >
                            {labelText}
                          </text>
                        </g>
                      );
                    })}

                    {/* Center 3D Hub Cap Backing (rotates invisibly; upright label overlaid below) */}
                    <circle cx="120" cy="120" r="29" fill="#042111" stroke="#facc15" strokeWidth="4" />
                    <circle cx="120" cy="120" r="22" fill="#14532d" stroke="#fde047" strokeWidth="1.5" />
                  </svg>

                  {/* Non-rotating Upright Center Hub Button */}
                  <button
                    type="button"
                    disabled={!canSpinRightNow}
                    onClick={handleTryYourLuck}
                    aria-label={canSpinRightNow ? 'Spin the wheel now' : 'VIP spin locked'}
                    className={`absolute w-[54px] h-[54px] rounded-full z-20 flex flex-col items-center justify-center border-2 border-[#fde047] bg-[#14532d] shadow-inner transition ${
                      canSpinRightNow
                        ? 'cursor-pointer hover:bg-[#166534] active:scale-95'
                        : 'cursor-default'
                    }`}
                  >
                    <span className="text-[11px] font-black text-[#fef08a] leading-none">
                      {isSpinning ? '···' : canSpinRightNow ? 'SPIN' : 'VIP'}
                    </span>
                    <span className="text-[7.5px] font-extrabold text-[#bbf7d0] leading-none mt-1">
                      {spinMode === 'per_plan' ? `${effectiveSpinCredits} LEFT` : 'DAILY'}
                    </span>
                  </button>
                </div>

                {/* Winning Result Banner (Highlights Exact Real Amount Won) */}
                {spinPopupWonAmount !== null && !isSpinning && (
                  <div className="mt-3 w-full px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#16a34a] to-[#15803d] border-2 border-[#fef08a] text-center shadow-lg animate-pop-in">
                    <p className="text-[11px] font-bold text-[#fef08a] uppercase tracking-wider">
                      Congratulations! Pointer Landed On
                    </p>
                    <p className="text-xl font-black text-white tabular-nums mt-0.5">
                      +RM {spinPopupWonAmount.toFixed(2)} Credited!
                    </p>
                    <p className="text-[10.5px] font-semibold text-emerald-100 mt-0.5">
                      {spinMode === 'per_plan'
                        ? effectiveSpinCredits > 0
                          ? `${effectiveSpinCredits} spin ticket(s) remaining.`
                          : `Used your plan spin! Buy another plan to unlock +${spinsPerPlan} spin.`
                        : `Next spin unlocks in ${cooldownLabel}`}
                    </p>
                  </div>
                )}
              </div>

              {/* Real Winnable Amount Chips (Shows Which Exact Value Was Selected) */}
              <div className="bg-white/5 border border-white/15 rounded-2xl p-3 space-y-2">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="font-extrabold text-[#bbf7d0] inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-[#facc15]" />
                    <span>Real Instant Cash Prizes</span>
                  </span>
                  <span className="text-emerald-200/80 font-bold tabular-nums">
                    RM {spinMinWin.toFixed(0)} – RM {spinMaxWin.toFixed(0)}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {realPrizes.map((amt, idx) => {
                    const isWonChip =
                      spinPopupWonAmount !== null &&
                      !isSpinning &&
                      Math.abs(spinPopupWonAmount - amt) < 0.01;
                    return (
                      <div
                        key={`chip-${idx}-${amt}`}
                        className={`py-1.5 rounded-xl text-center text-[11px] font-black tabular-nums border transition ${
                          isWonChip
                            ? 'bg-[#facc15] text-[#451a03] border-white scale-105 shadow-md'
                            : 'bg-[#14532d] text-[#dcfce7] border-[#22c55e]/50'
                        }`}
                      >
                        RM {Number(amt).toFixed(0)}
                      </div>
                    );
                  })}
                </div>
                <p className="text-[10px] text-emerald-100/75 text-center leading-snug">
                  High-value gold/red slots ({displayPrizes.map((n) => `RM ${n}`).join(', ')}) are Grand Event showcase tiers.
                </p>
              </div>

              {/* Action CTA */}
              {!spinEnabled ? (
                <div className="space-y-2">
                  <div className="bg-white/10 border border-white/20 rounded-xl px-3 py-2.5 text-[11px] font-bold text-emerald-100 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-[#facc15] shrink-0" />
                    <span>VIP Bonus Spin is temporarily paused by Admin.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSpinPopup(false)}
                    className="w-full min-h-[42px] rounded-xl bg-white/15 hover:bg-white/20 text-white text-xs font-extrabold"
                  >
                    Close
                  </button>
                </div>
              ) : !canTryLuckNow || noCreditsLeft ? (
                <div className="space-y-2">
                  <div className="bg-[#f59e0b]/20 border border-[#facc15]/60 rounded-xl px-3 py-2.5 text-[11px] font-bold text-[#fef08a] flex items-start gap-2">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#facc15]" />
                    <span>
                      {!canTryLuckNow
                        ? `Premium Users Only: Buy an unlocked paid plan (R1–R3) to unlock +${spinsPerPlan} Bonus Spin ticket.`
                        : `You have 0 spins left! Every paid plan purchase unlocks +${spinsPerPlan} new Premium spin ticket.`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSpinPopup(false);
                      setActiveTab('jobs');
                      setJobSubTab('farm');
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#facc15] via-[#eab308] to-[#f59e0b] hover:brightness-105 text-[#451a03] text-xs font-black shadow-md"
                  >
                    Buy Plan to Unlock +{spinsPerPlan} Spin →
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleTryYourLuck}
                    disabled={isSpinCoolingDown || isSpinning}
                    className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#facc15] via-[#eab308] to-[#f59e0b] disabled:from-white/15 disabled:to-white/15 disabled:text-white/60 text-[#451a03] text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-lg transition"
                  >
                    {isSpinCoolingDown ? (
                      <Clock className="w-4 h-4 shrink-0" />
                    ) : (
                      <Sparkles className="w-4 h-4 shrink-0" />
                    )}
                    <span className="tabular-nums">
                      {isSpinCoolingDown
                        ? `Next Spin in ${cooldownLabel}`
                        : isSpinning
                        ? 'Spinning Wheel...'
                        : spinMode === 'per_plan'
                        ? `SPIN NOW (${effectiveSpinCredits} Ticket${effectiveSpinCredits === 1 ? '' : 's'} Left)`
                        : 'SPIN VIP BONUS NOW'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSpinPopup(false)}
                    className="w-full min-h-[38px] rounded-xl bg-white/10 hover:bg-white/15 text-emerald-100 text-[11.5px] font-bold transition"
                  >
                    Back to My Position &amp; Job Hub
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
