import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Maximize2,
  QrCode,
  Share2,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import {
  InvestmentTier,
  LOGOS,
  ManagedUser,
  SiteConfig,
  UserProfile,
  WalletTransaction
} from '../types/rgf';
import { safeFormatMoney } from '../utils/safeRuntime';

interface TeamReferralModalProps {
  isOpen: boolean;
  onClose: () => void;
  siteConfig: SiteConfig;
  userProfile: UserProfile;
  managedUsers: ManagedUser[];
  tiers: InvestmentTier[];
  transactions: WalletTransaction[];
  showToast: (msg: string) => void;
}

type LevelFilter = 'all' | 'l1' | 'l2' | 'l3';

const REFERRAL_COMMISSION_TABLE = [
  { level: 'R1', l1: 15, l2: 4.5, l3: 1.5 },
  { level: 'R2', l1: 45, l2: 13.5, l3: 4.5 },
  { level: 'R3', l1: 135, l2: 40.5, l3: 13.5 },
  { level: 'R4', l1: 448, l2: 134.4, l3: 44.8 },
  { level: 'R5', l1: 1344, l2: 403.2, l3: 134.4 },
  { level: 'R6', l1: 3240, l2: 972, l3: 324 },
  { level: 'R7', l1: 6500, l2: 1950, l3: 650 },
  { level: 'R8', l1: 13000, l2: 3900, l3: 1300 },
  { level: 'R9', l1: 25920, l2: 7776, l3: 2592 }
];

function formatRmCompact(value: number): string {
  return Number.isInteger(value) ? `RM ${value.toLocaleString()}` : `RM ${value.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 2 })}`;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const TeamReferralModal: React.FC<TeamReferralModalProps> = ({
  isOpen,
  onClose,
  siteConfig,
  userProfile,
  managedUsers,
  tiers,
  transactions,
  showToast
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [showZoomTable, setShowZoomTable] = useState<boolean>(false);
  const [calcLevel, setCalcLevel] = useState<string>('R1');

  // Unique invite code per account (primary account keeps siteConfig.referralCode)
  const myReferralCode = useMemo(() => {
    const isPrimary =
      userProfile.memberId === 'RGF-5647' ||
      userProfile.memberId === managedUsers[managedUsers.length - 1]?.id;
    return (isPrimary && siteConfig.referralCode?.trim()) || userProfile.memberId;
  }, [userProfile.memberId, siteConfig.referralCode, managedUsers]);

  const inviteLink = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://royalgoatfarm.app';
    return `${origin}/?ref=${encodeURIComponent(myReferralCode)}`;
  }, [myReferralCode]);

  // Generate crisp scannable referral QR when modal opens or link changes
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    QRCode.toDataURL(inviteLink, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f3f22',
        light: '#ffffff'
      }
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [isOpen, inviteLink]);

  // Compute real 3-level referral tree from managedUsers
  const referralTree = useMemo(() => {
    const myKeys = new Set(
      [myReferralCode.toLowerCase(), userProfile.memberId.toLowerCase()].filter(Boolean)
    );
    const matchesAny = (code: string | undefined, keys: Set<string>) => {
      const clean = (code || '').trim().toLowerCase();
      return Boolean(clean && keys.has(clean));
    };

    const l1Users = managedUsers.filter(
      (u) => u.id !== userProfile.memberId && matchesAny(u.referralCode, myKeys)
    );
    const l1Keys = new Set(l1Users.map((u) => u.id.toLowerCase()));

    const l2Users = managedUsers.filter(
      (u) =>
        u.id !== userProfile.memberId &&
        !l1Keys.has(u.id.toLowerCase()) &&
        matchesAny(u.referralCode, l1Keys)
    );
    const l2Keys = new Set(l2Users.map((u) => u.id.toLowerCase()));

    const l3Users = managedUsers.filter(
      (u) =>
        u.id !== userProfile.memberId &&
        !l1Keys.has(u.id.toLowerCase()) &&
        !l2Keys.has(u.id.toLowerCase()) &&
        matchesAny(u.referralCode, l2Keys)
    );

    const selfRecord = managedUsers.find((u) => u.id === userProfile.memberId);
    const adminDirectCount = selfRecord?.validReferralsCount ?? 0;
    const adminTeamCount = selfRecord?.teamSizeCount ?? 0;

    const l1Count = Math.max(l1Users.length, adminDirectCount);
    const l2Count = l2Users.length;
    const l3Count = l3Users.length;
    const totalTeamCount = Math.max(l1Count + l2Count + l3Count, adminTeamCount);

    const taggedMembers = [
      ...l1Users.map((u) => ({ user: u, level: 'L1' as const, rate: '10%' })),
      ...l2Users.map((u) => ({ user: u, level: 'L2' as const, rate: '3%' })),
      ...l3Users.map((u) => ({ user: u, level: 'L3' as const, rate: '1%' }))
    ];

    return {
      l1Users,
      l2Users,
      l3Users,
      l1Count,
      l2Count,
      l3Count,
      totalTeamCount,
      taggedMembers
    };
  }, [managedUsers, myReferralCode, userProfile.memberId]);

  const filteredMembers = useMemo(() => {
    if (levelFilter === 'all') return referralTree.taggedMembers;
    const target = levelFilter.toUpperCase();
    return referralTree.taggedMembers.filter((m) => m.level === target);
  }, [referralTree.taggedMembers, levelFilter]);

  const totalReferralEarnings = useMemo(() => {
    return transactions
      .filter((tx) => {
        const m = (tx.method || '').toLowerCase();
        return (
          tx.status !== 'Rejected' &&
          (tx.type === 'Moderator Salary' ||
            m.includes('referral') ||
            m.includes('commission') ||
            m.includes('team bonus'))
        );
      })
      .reduce((sum, tx) => sum + tx.amount, 0);
  }, [transactions]);

  const tierById = useMemo(() => new Map(tiers.map((t) => [t.id, t])), [tiers]);
  const modGoal = Math.max(1, siteConfig.moderatorMinReferrals ?? 15);
  const goalPct = Math.min(100, Math.round((referralTree.l1Count / modGoal) * 100));
  const selectedCalcRow =
    REFERRAL_COMMISSION_TABLE.find((r) => r.level === calcLevel) || REFERRAL_COMMISSION_TABLE[0];

  if (!isOpen) return null;

  const handleCopyCode = async () => {
    const ok = await copyTextSafe(myReferralCode);
    if (ok) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    }
    showToast(`Referral code ${myReferralCode} copied!`);
  };

  const handleCopyLink = async () => {
    const ok = await copyTextSafe(inviteLink);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
    showToast('Invite link copied! Share it with friends to build your team.');
  };

  const handleShareInvite = async () => {
    const shareText = `Join Royal Goat Farm (RGF) using my invite code ${myReferralCode} and unlock daily farm rewards!`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'RGF · Royal Goat Farm Invite',
          text: shareText,
          url: inviteLink
        });
        return;
      } catch {
        // user cancelled or unavailable -> fallback to copy
      }
    }
    await handleCopyLink();
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    const w = 520;
    const h = 640;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw clean branded invite card PNG
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0f3f22');
    grad.addColorStop(1, '#14532d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RGF · ROYAL GOAT FARM', w / 2, 74);

    ctx.fillStyle = '#dcfce7';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText('SCAN QR TO REGISTER & JOIN MY TEAM', w / 2, 108);

    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(90, 140, 340, 340);
      ctx.drawImage(qrImg, 104, 154, 312, 312);

      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('INVITE CODE', w / 2, 522);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 30px monospace';
      ctx.fillText(myReferralCode, w / 2, 560);

      ctx.fillStyle = '#bbf7d0';
      ctx.font = '14px sans-serif';
      ctx.fillText('3-Level Commission: 10% (L1) · 3% (L2) · 1% (L3)', w / 2, 598);

      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `rgf-referral-${myReferralCode}.png`;
      a.click();
      showToast('Referral QR invite card saved!');
    };
    qrImg.src = qrDataUrl;
  };

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-[#f5f8f3] w-full sm:max-w-[460px] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] animate-pop-in">
        {/* Top Modal Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#0f3f22] via-[#14532d] to-[#15803d] text-white flex items-center justify-between gap-2 shrink-0 border-b border-[#facc15]/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#fef08a] to-[#eab308] text-[#451a03] flex items-center justify-center shrink-0 shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold leading-tight truncate">
                Team &amp; Referral Hub
              </h3>
              <p className="text-[11px] text-emerald-100/90 truncate">
                10% / 3% / 1% Rewards · Invite Link &amp; QR
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Team & Referral Hub"
            className="w-10 h-10 min-w-[44px] min-h-[44px] -mr-1.5 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-3.5 space-y-3.5 overflow-y-auto">
          {/* ==================== 1. UPLOADED R1–R9 REFERRAL COMMISSION TABLE ==================== */}
          <div className="bg-white border-2 border-[#16a34a]/50 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#14532d] to-[#166534] text-white flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold leading-tight truncate">
                  Official R1–R9 Referral Commission Table
                </p>
                <p className="text-[10px] text-emerald-100/85">
                  3-Level Bonus Rate: L1 10% · L2 3% · L3 1%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowZoomTable(true)}
                className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-[10px] font-extrabold inline-flex items-center gap-1 shrink-0 transition"
              >
                <Maximize2 className="w-3 h-3" />
                <span>Zoom</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowZoomTable(true)}
              aria-label="Tap to zoom R1-R9 commission table"
              className="w-full block bg-[#f7faf5] hover:opacity-95 transition"
            >
              <img
                src={LOGOS.referralCommissionTableImg}
                alt="RGF R1-R9 3-Level Referral Commission Table (10% / 3% / 1%)"
                className="w-full h-auto object-contain block"
              />
            </button>

            {/* Quick Interactive Level Lookup Strip */}
            <div className="p-2.5 bg-[#f0fdf4] border-t border-[#bbf7d0] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold text-[#14532d] uppercase tracking-wide inline-flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-[#16a34a]" />
                  <span>Quick Earning Preview</span>
                </span>
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
                  {REFERRAL_COMMISSION_TABLE.map((row) => (
                    <button
                      key={row.level}
                      type="button"
                      onClick={() => setCalcLevel(row.level)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 transition ${
                        calcLevel === row.level
                          ? 'bg-[#14532d] text-[#fef08a]'
                          : 'bg-white border border-[#bbf7d0] text-[#14532d]'
                      }`}
                    >
                      {row.level}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center text-[10.5px]">
                <div className="bg-white border border-[#86efac] rounded-xl py-1.5 px-1">
                  <span className="block text-[9.5px] font-bold text-[#15803d]">Level 1 (10%)</span>
                  <strong className="font-black text-[#14532d] tabular-nums">
                    {formatRmCompact(selectedCalcRow.l1)}
                  </strong>
                </div>
                <div className="bg-white border border-[#93c5fd] rounded-xl py-1.5 px-1">
                  <span className="block text-[9.5px] font-bold text-[#1d4ed8]">Level 2 (3%)</span>
                  <strong className="font-black text-[#1e3a8a] tabular-nums">
                    {formatRmCompact(selectedCalcRow.l2)}
                  </strong>
                </div>
                <div className="bg-white border border-[#fde047] rounded-xl py-1.5 px-1">
                  <span className="block text-[9.5px] font-bold text-[#b45309]">Level 3 (1%)</span>
                  <strong className="font-black text-[#78350f] tabular-nums">
                    {formatRmCompact(selectedCalcRow.l3)}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== 2. UNIQUE REFERRAL QR, CODE & LINK CARD ==================== */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0f3f22] via-[#14532d] to-[#166534] border-2 border-[#facc15]/80 p-4 text-white space-y-3 shadow-md">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#facc15] text-[#451a03] text-[9.5px] font-black uppercase">
                  <QrCode className="w-3 h-3" />
                  <span>Personal Invite Pass</span>
                </span>
                <h4 className="text-sm font-extrabold text-white mt-1 truncate">
                  Share Your QR or Invite Link
                </h4>
              </div>
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={!qrDataUrl}
                className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-50 border border-white/20 text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0 transition"
              >
                <Download className="w-3.5 h-3.5 text-[#fef08a]" />
                <span>Save QR</span>
              </button>
            </div>

            {/* Scannable Branded QR Container */}
            <div className="flex flex-col sm:flex-row items-center gap-3 bg-white/10 border border-white/15 rounded-2xl p-3">
              <div className="rgf-qr-safe bg-white p-2 rounded-2xl border-2 border-[#facc15] shadow-sm shrink-0 flex flex-col items-center">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`Referral QR for ${myReferralCode}`}
                    className="w-28 h-28 object-contain"
                  />
                ) : (
                  <div className="w-28 h-28 flex items-center justify-center bg-[#f1f5f9] rounded-xl text-[#475569] text-[10px] font-bold">
                    Generating QR...
                  </div>
                )}
                <span className="text-[9px] font-black text-[#14532d] tracking-wider mt-1 uppercase">
                  Scan to Join
                </span>
              </div>

              <div className="flex-1 min-w-0 w-full space-y-2">
                {/* Referral Code Box */}
                <div className="bg-black/25 border border-white/15 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[9.5px] text-emerald-200 font-bold uppercase block">
                      Invite Code
                    </span>
                    <span className="font-mono font-black text-sm text-[#fef08a] tracking-wide truncate block">
                      {myReferralCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="px-2.5 py-1.5 rounded-lg bg-[#facc15] hover:bg-[#eab308] text-[#451a03] text-[10.5px] font-black inline-flex items-center gap-1 shrink-0 transition"
                  >
                    {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                {/* Full Invite Link Box */}
                <div className="bg-black/25 border border-white/15 rounded-xl px-3 py-2 space-y-1.5">
                  <span className="text-[9.5px] text-emerald-200 font-bold uppercase block">
                    Direct Referral Link
                  </span>
                  <p className="font-mono text-[10px] text-white/95 truncate bg-white/10 rounded-lg px-2 py-1">
                    {inviteLink}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 transition"
                    >
                      {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleShareInvite}
                      className="py-1.5 rounded-lg bg-white text-[#14532d] hover:bg-[#dcfce7] text-[10.5px] font-extrabold inline-flex items-center justify-center gap-1 transition"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>Share Now</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== 3. UNIQUE LEVEL-WISE REFERRAL STATS ==================== */}
          <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold text-[#132a1c] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>My Team &amp; Level Breakdown</span>
              </h4>
              <span className="text-[11px] font-black text-[#15803d] tabular-nums">
                Total: {referralTree.totalTeamCount} Members
              </span>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-2.5">
                <span className="text-[10px] font-bold text-[#3f5949] block">
                  Total Referral Bonus
                </span>
                <strong className="text-base font-black text-[#14532d] tabular-nums">
                  RM {safeFormatMoney(totalReferralEarnings)}
                </strong>
              </div>
              <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-2.5">
                <span className="text-[10px] font-bold text-[#78350f] block">
                  Partner Rank Progress
                </span>
                <strong className="text-base font-black text-[#b45309] tabular-nums">
                  {referralTree.l1Count} / {modGoal} Direct
                </strong>
              </div>
            </div>

            {/* Progress Bar toward Moderator/Partner Rank */}
            <div className="space-y-1">
              <div className="w-full h-2 rounded-full bg-[#e5efe7] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#16a34a] to-[#eab308] transition-all duration-500"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
              <p className="text-[10px] text-[#5c7264] font-semibold">
                {referralTree.l1Count >= modGoal
                  ? 'Qualified for Online Moderator monthly salary!'
                  : `${modGoal - referralTree.l1Count} more direct Level 1 invites to unlock Moderator Partner salary.`}
              </p>
            </div>

            {/* 3-Level Count Cards */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setLevelFilter(levelFilter === 'l1' ? 'all' : 'l1')}
                className={`rounded-xl p-2.5 border text-left transition ${
                  levelFilter === 'l1'
                    ? 'bg-[#dcfce7] border-[#16a34a] ring-1 ring-[#16a34a]'
                    : 'bg-[#f7faf5] border-[#dce6de] hover:border-[#86efac]'
                }`}
              >
                <span className="text-[9.5px] font-black text-[#15803d] uppercase block">
                  Level 1 · 10%
                </span>
                <strong className="text-lg font-black text-[#14532d] tabular-nums block leading-tight mt-0.5">
                  {referralTree.l1Count}
                </strong>
                <span className="text-[9.5px] text-[#4b6355] font-semibold">Direct</span>
              </button>

              <button
                type="button"
                onClick={() => setLevelFilter(levelFilter === 'l2' ? 'all' : 'l2')}
                className={`rounded-xl p-2.5 border text-left transition ${
                  levelFilter === 'l2'
                    ? 'bg-[#dbeafe] border-[#2563eb] ring-1 ring-[#2563eb]'
                    : 'bg-[#f7faf5] border-[#dce6de] hover:border-[#93c5fd]'
                }`}
              >
                <span className="text-[9.5px] font-black text-[#1d4ed8] uppercase block">
                  Level 2 · 3%
                </span>
                <strong className="text-lg font-black text-[#1e3a8a] tabular-nums block leading-tight mt-0.5">
                  {referralTree.l2Count}
                </strong>
                <span className="text-[9.5px] text-[#4b6355] font-semibold">Sub-Team</span>
              </button>

              <button
                type="button"
                onClick={() => setLevelFilter(levelFilter === 'l3' ? 'all' : 'l3')}
                className={`rounded-xl p-2.5 border text-left transition ${
                  levelFilter === 'l3'
                    ? 'bg-[#fef3c7] border-[#d97706] ring-1 ring-[#d97706]'
                    : 'bg-[#f7faf5] border-[#dce6de] hover:border-[#fde047]'
                }`}
              >
                <span className="text-[9.5px] font-black text-[#b45309] uppercase block">
                  Level 3 · 1%
                </span>
                <strong className="text-lg font-black text-[#78350f] tabular-nums block leading-tight mt-0.5">
                  {referralTree.l3Count}
                </strong>
                <span className="text-[9.5px] text-[#4b6355] font-semibold">Network</span>
              </button>
            </div>

            {/* Referred Members List */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-extrabold text-[#3f5949]">
                  Referred Members ({filteredMembers.length})
                </span>
                <div className="flex items-center gap-1">
                  {(['all', 'l1', 'l2', 'l3'] as LevelFilter[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setLevelFilter(f)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase transition ${
                        levelFilter === f
                          ? 'bg-[#14532d] text-white'
                          : 'bg-[#edf4ee] text-[#4b6355] hover:bg-[#dcebe0]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {filteredMembers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#c3d3c6] bg-[#f7faf5] p-4 text-center space-y-1">
                  <UserPlus className="w-5 h-5 text-[#16a34a] mx-auto" />
                  <p className="text-[11px] font-extrabold text-[#132a1c]">
                    No members in this level yet
                  </p>
                  <p className="text-[10px] text-[#5c7264]">
                    Share your personal QR code or referral link above to grow your{' '}
                    {levelFilter === 'all' ? 'team' : levelFilter.toUpperCase()} list!
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {filteredMembers.map(({ user, level, rate }) => {
                    const plan = user.activePlanId ? tierById.get(user.activePlanId) : null;
                    const levelBadge =
                      level === 'L1'
                        ? 'bg-[#dcfce7] text-[#14532d] border-[#86efac]'
                        : level === 'L2'
                        ? 'bg-[#dbeafe] text-[#1e40af] border-[#93c5fd]'
                        : 'bg-[#fef3c7] text-[#92400e] border-[#fde047]';
                    return (
                      <div
                        key={user.id}
                        className="flex items-center justify-between gap-2 bg-[#f7faf5] border border-[#dce6de] rounded-xl px-2.5 py-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={user.avatarLogo || LOGOS.darkGreenGold}
                            alt={user.fullName}
                            className="w-8 h-8 rounded-full object-cover border border-[#86efac] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-extrabold text-[#132a1c] truncate">
                              {user.fullName}
                            </p>
                            <p className="text-[9.5px] text-[#5c7264] font-mono truncate">
                              {user.id} · {plan ? `${plan.levelCode || plan.name}` : 'Free'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded-md border text-[9.5px] font-black ${levelBadge}`}
                          >
                            {level} · {rate}
                          </span>
                          <p className="text-[9.5px] font-bold text-[#15803d] tabular-nums mt-0.5">
                            RM {safeFormatMoney(user.walletBalance, 0)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] bg-[#14532d] hover:bg-[#0f3f22] text-white font-extrabold text-xs rounded-xl transition"
          >
            Done
          </button>
        </div>
      </div>

      {/* Fullscreen Zoom Viewer for R1–R9 Commission Table */}
      {showZoomTable && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed R1-R9 Commission Table"
          onClick={() => setShowZoomTable(false)}
          className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-[540px] w-full bg-white rounded-2xl overflow-hidden shadow-2xl border-2 border-[#facc15]"
          >
            <button
              type="button"
              onClick={() => setShowZoomTable(false)}
              aria-label="Close zoomed commission table"
              className="absolute top-2.5 right-2.5 w-9 h-9 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black transition z-10"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={LOGOS.referralCommissionTableImg}
              alt="RGF R1-R9 3-Level Referral Commission Table"
              className="w-full h-auto object-contain block"
            />
          </div>
        </div>
      )}
    </div>
  );
};
