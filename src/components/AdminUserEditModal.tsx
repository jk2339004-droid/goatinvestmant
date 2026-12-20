import React, { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  LogIn,
  MessageCircle,
  Sparkles,
  Trash2,
  User,
  Users,
  Wallet,
  X
} from 'lucide-react';
import {
  InvestmentTier,
  LOGOS,
  ManagedUser,
  ManagementRankRule
} from '../types/rgf';

export interface AdminUserFullPatch {
  fullName: string;
  email: string;
  phone: string;
  walletBalance: number;
  totalEarnings: number;
  activePlanId: string | null;
  status: 'active' | 'banned';
  banReason?: string;
  loginPassword?: string;
  fundPassword?: string;
  referralCode?: string;
  validReferralsCount: number;
  teamSizeCount: number;
  managementRole?: string | null;
  spinCredits: number;
  totalSpinsUsed: number;
}

interface AdminUserEditModalProps {
  user: ManagedUser | null;
  tiers: InvestmentTier[];
  managementRanks: ManagementRankRule[];
  isActiveSession: boolean;
  onClose: () => void;
  onSave: (userId: string, patch: AdminUserFullPatch) => void;
  onLoginAsUser: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onDeleteUser: (userId: string) => void;
}

export const AdminUserEditModal: React.FC<AdminUserEditModalProps> = ({
  user,
  tiers,
  managementRanks,
  isActiveSession,
  onClose,
  onSave,
  onLoginAsUser,
  onOpenChat,
  onDeleteUser
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [walletBalance, setWalletBalance] = useState('0');
  const [totalEarnings, setTotalEarnings] = useState('0');
  const [quickAdjustAmt, setQuickAdjustAmt] = useState('100');
  const [activePlanId, setActivePlanId] = useState<string>('');
  const [status, setStatus] = useState<'active' | 'banned'>('active');
  const [banReason, setBanReason] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [fundPassword, setFundPassword] = useState('');
  const [showPass, setShowPass] = useState(true);
  const [referralCode, setReferralCode] = useState('');
  const [validReferrals, setValidReferrals] = useState('0');
  const [teamSize, setTeamSize] = useState('0');
  const [managementRole, setManagementRole] = useState('');
  const [spinCredits, setSpinCredits] = useState('0');
  const [totalSpinsUsed, setTotalSpinsUsed] = useState('0');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName || '');
    setEmail(user.email || '');
    setPhone(user.phone || '+60');
    setWalletBalance(String(Number((user.walletBalance ?? 0).toFixed(2))));
    setTotalEarnings(String(Number((user.totalEarnings ?? 0).toFixed(2))));
    setQuickAdjustAmt('100');
    setActivePlanId(user.activePlanId || '');
    setStatus(user.status === 'banned' ? 'banned' : 'active');
    setBanReason(user.banReason || '');
    setLoginPassword(user.loginPassword || '123456');
    setFundPassword(user.fundPassword || '');
    setReferralCode(user.referralCode || '');
    setValidReferrals(String(user.validReferralsCount ?? 0));
    setTeamSize(String(user.teamSizeCount ?? 0));
    setManagementRole(user.managementRole || '');
    setSpinCredits(String(user.spinCredits ?? 0));
    setTotalSpinsUsed(String(user.totalSpinsUsed ?? 0));
    setConfirmDelete(false);
  }, [user]);

  if (!user) return null;

  const parseSafeNum = (val: string) => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  const handleAdjustBalance = (delta: number) => {
    const next = Math.max(0, Number((parseSafeNum(walletBalance) + delta).toFixed(2)));
    setWalletBalance(String(next));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim() || user.fullName || 'RGF Member';
    onSave(user.id, {
      fullName: cleanName,
      email: email.trim(),
      phone: phone.trim(),
      walletBalance: Number(parseSafeNum(walletBalance).toFixed(2)),
      totalEarnings: Number(parseSafeNum(totalEarnings).toFixed(2)),
      activePlanId: activePlanId || null,
      status,
      banReason: status === 'banned' ? banReason.trim() || 'Account restricted by Admin' : undefined,
      loginPassword: loginPassword.trim() || '123456',
      fundPassword: fundPassword.trim(),
      referralCode: referralCode.trim(),
      validReferralsCount: Math.max(0, Math.floor(parseSafeNum(validReferrals))),
      teamSizeCount: Math.max(0, Math.floor(parseSafeNum(teamSize))),
      managementRole: managementRole.trim() || null,
      spinCredits: Math.max(0, Math.floor(parseSafeNum(spinCredits))),
      totalSpinsUsed: Math.max(0, Math.floor(parseSafeNum(totalSpinsUsed)))
    });
    onClose();
  };

  const selectedPlanObj = tiers.find((t) => t.id === activePlanId) || null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Edit user ${user.id}`}
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-[#f4f8f3] w-full sm:max-w-[680px] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-pop-in"
      >
        {/* Sticky Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#0f3f22] via-[#14532d] to-[#166534] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={user.avatarLogo || LOGOS.darkGreenGold}
              alt={user.fullName}
              className="w-10 h-10 rounded-full object-cover border-2 border-[#facc15] shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-mono text-xs font-black text-[#fef08a]">{user.id}</span>
                {isActiveSession && (
                  <span className="px-1.5 py-0.5 rounded bg-white/20 text-[9.5px] font-extrabold">
                    LIVE
                  </span>
                )}
                <span
                  className={`px-1.5 py-0.5 rounded text-[9.5px] font-black uppercase ${
                    status === 'banned'
                      ? 'bg-[#ef4444] text-white'
                      : 'bg-[#22c55e] text-[#052e16]'
                  }`}
                >
                  {status}
                </span>
              </div>
              <h3 className="text-sm font-extrabold truncate">
                All-in-One Control · {fullName || user.fullName}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close user editor"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Top Action Strip */}
        <div className="px-4 sm:px-5 py-2.5 bg-white border-b border-[#d5e3d7] flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onLoginAsUser(user.id);
              onClose();
            }}
            className="px-3 py-1.5 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Login as User</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenChat(user.id);
              onClose();
            }}
            className="px-3 py-1.5 rounded-xl bg-[#edf6ef] hover:bg-[#dcfce7] border border-[#b8dfc0] text-[#14532d] text-xs font-extrabold inline-flex items-center gap-1.5 transition"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Live Chat</span>
          </button>

          <button
            type="button"
            onClick={() => setStatus((prev) => (prev === 'banned' ? 'active' : 'banned'))}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
              status === 'banned'
                ? 'bg-[#dcfce7] text-[#15803d] border border-[#86efac]'
                : 'bg-[#fee2e2] text-[#b91c1c] border border-[#fca5a5]'
            }`}
          >
            {status === 'banned' ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Unban Account</span>
              </>
            ) : (
              <>
                <Ban className="w-3.5 h-3.5" />
                <span>Ban Account</span>
              </>
            )}
          </button>
        </div>

        {/* Scrollable All-in-One Controls Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto text-xs">
          {/* 1. Balance & Earnings Control */}
          <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-[#edf3ee] pb-2">
              <span className="font-extrabold text-[#132a1c] inline-flex items-center gap-1.5">
                <Wallet className="w-4 h-4 text-[#16a34a]" />
                <span>Balance &amp; Earnings Control (RM)</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-[#15803d] tabular-nums">
                RM {parseSafeNum(walletBalance).toFixed(2)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-[#3f5949] block mb-1">
                  Wallet Balance (RM)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={walletBalance}
                  onChange={(e) => setWalletBalance(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#86efac] bg-[#f0fdf4] font-black text-sm text-[#14532d] tabular-nums"
                />
              </div>
              <div>
                <label className="font-bold text-[#3f5949] block mb-1">
                  Total Earnings (RM)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={totalEarnings}
                  onChange={(e) => setTotalEarnings(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-white font-bold text-sm text-[#132a1c] tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10.5px] font-bold text-[#5c7264] mr-1">Quick Add:</span>
              {[50, 100, 500, 1000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleAdjustBalance(amt)}
                  className="px-2.5 py-1 rounded-lg bg-[#dcfce7] hover:bg-[#bbf7d0] text-[#14532d] font-extrabold text-[10.5px] tabular-nums transition"
                >
                  +{amt}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setWalletBalance('0')}
                className="px-2.5 py-1 rounded-lg bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] font-extrabold text-[10.5px] transition"
              >
                Set 0
              </button>
              <div className="flex items-center gap-1 ml-auto">
                <input
                  type="number"
                  min={0}
                  value={quickAdjustAmt}
                  onChange={(e) => setQuickAdjustAmt(e.target.value)}
                  className="w-20 px-2 py-1 rounded-lg border border-[#cde0d1] text-[11px] font-bold tabular-nums"
                  placeholder="RM"
                />
                <button
                  type="button"
                  onClick={() => handleAdjustBalance(parseSafeNum(quickAdjustAmt))}
                  className="px-2 py-1 rounded-lg bg-[#16a34a] text-white font-extrabold text-[10.5px]"
                >
                  +Add
                </button>
                <button
                  type="button"
                  onClick={() => handleAdjustBalance(-parseSafeNum(quickAdjustAmt))}
                  className="px-2 py-1 rounded-lg bg-[#dc2626] text-white font-extrabold text-[10.5px]"
                >
                  -Sub
                </button>
              </div>
            </div>
          </div>

          {/* 2. Active Investment Plan Control */}
          <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 border-b border-[#edf3ee] pb-2 font-extrabold text-[#132a1c]">
              <Layers className="w-4 h-4 text-[#16a34a]" />
              <span>Active Plan / VIP Level Control</span>
            </div>
            <select
              value={activePlanId}
              onChange={(e) => setActivePlanId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] bg-[#f7faf5] font-bold text-[#132a1c]"
            >
              <option value="">No Active Plan (Free / Locked)</option>
              {tiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.levelCode ? `${t.levelCode} · ` : ''}{t.name} — RM {t.minAmount.toLocaleString()} (Daily RM {(t.maxRounds * t.taskReward).toFixed(2)})
                </option>
              ))}
            </select>
            {selectedPlanObj && (
              <div className="bg-[#edf6ef] border border-[#b8dfc0] rounded-xl px-3 py-2 text-[10.5px] font-bold text-[#14532d] flex flex-wrap justify-between gap-2 tabular-nums">
                <span>Capital: RM {selectedPlanObj.minAmount.toLocaleString()}</span>
                <span>Rounds: {selectedPlanObj.maxRounds}/day</span>
                <span>Daily Return: RM {(selectedPlanObj.maxRounds * selectedPlanObj.taskReward).toFixed(2)}</span>
              </div>
            )}
          </div>

          {/* 3. Profile Info & Ban Reason */}
          <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 border-b border-[#edf3ee] pb-2 font-extrabold text-[#132a1c]">
              <User className="w-4 h-4 text-[#16a34a]" />
              <span>Profile Info &amp; Account Status</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="font-bold text-[#3f5949] block mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] font-semibold"
                />
              </div>
              <div>
                <label className="font-bold text-[#3f5949] block mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] font-mono"
                />
              </div>
              <div>
                <label className="font-bold text-[#3f5949] block mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#cde0d1]"
                />
              </div>
            </div>

            {status === 'banned' && (
              <div>
                <label className="font-bold text-[#b91c1c] block mb-1">Ban Reason (Shown to User)</label>
                <input
                  type="text"
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
                  placeholder="Policy violation / suspicious activity"
                  className="w-full px-3 py-2 rounded-xl border border-[#fca5a5] bg-[#fef2f2] font-semibold text-[#991b1b]"
                />
              </div>
            )}
          </div>

          {/* 4. Spin Tickets & Referral / Team Control */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-[#fffbeb] border border-[#fde68a] rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 font-extrabold text-[#92400e]">
                <Sparkles className="w-4 h-4 text-[#d97706]" />
                <span>VIP Spin Tickets</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[#78350f] block mb-1 text-[10.5px]">
                    Tickets Left
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={spinCredits}
                    onChange={(e) => setSpinCredits(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#fcd34d] bg-white font-black tabular-nums text-[#14532d]"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#78350f] block mb-1 text-[10.5px]">
                    Spins Used
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={totalSpinsUsed}
                    onChange={(e) => setTotalSpinsUsed(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#fcd34d] bg-white font-bold tabular-nums"
                  />
                </div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setSpinCredits(String(Math.floor(parseSafeNum(spinCredits)) + 1))}
                  className="flex-1 py-1.5 rounded-lg bg-[#16a34a] text-white font-extrabold text-[10.5px]"
                >
                  +1 Spin
                </button>
                <button
                  type="button"
                  onClick={() => setSpinCredits(String(Math.floor(parseSafeNum(spinCredits)) + 3))}
                  className="flex-1 py-1.5 rounded-lg bg-[#14532d] text-white font-extrabold text-[10.5px]"
                >
                  +3 Spins
                </button>
                <button
                  type="button"
                  onClick={() => setSpinCredits('0')}
                  className="px-2.5 py-1.5 rounded-lg bg-[#fee2e2] text-[#991b1b] font-extrabold text-[10.5px]"
                >
                  0
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 font-extrabold text-[#132a1c]">
                <Users className="w-4 h-4 text-[#16a34a]" />
                <span>Referral &amp; Partner Role</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-[#3f5949] block mb-1 text-[10.5px]">
                    Direct L1 Refs
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={validReferrals}
                    onChange={(e) => setValidReferrals(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#cde0d1] font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#3f5949] block mb-1 text-[10.5px]">
                    Total Team
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={teamSize}
                    onChange={(e) => setTeamSize(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-[#cde0d1] font-bold tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value)}
                  placeholder="Sponsor Code"
                  className="px-2.5 py-1.5 rounded-lg border border-[#cde0d1] font-mono text-[10.5px]"
                />
                <select
                  value={managementRole}
                  onChange={(e) => setManagementRole(e.target.value)}
                  className="px-2 py-1.5 rounded-lg border border-[#cde0d1] text-[10.5px] font-bold"
                >
                  <option value="">No Partner Role</option>
                  {managementRanks.map((r) => (
                    <option key={r.id} value={r.title}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 5. Login & Fund Password Reset */}
          <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#edf3ee] pb-2">
              <span className="font-extrabold text-[#132a1c] inline-flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-[#16a34a]" />
                <span>Login &amp; Fund Passwords</span>
              </span>
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                className="text-[10.5px] font-bold text-[#14532d] inline-flex items-center gap-1"
              >
                {showPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPass ? 'Hide' : 'Show'}</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="font-bold text-[#3f5949] block mb-1">Login Password</label>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] font-mono font-bold"
                />
              </div>
              <div>
                <label className="font-bold text-[#3f5949] block mb-1">Fund / Withdraw Password</label>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={fundPassword}
                  onChange={(e) => setFundPassword(e.target.value)}
                  placeholder="Optional withdraw PIN"
                  className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] font-mono font-bold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer Bar */}
        <div className="px-4 sm:px-5 py-3 bg-white border-t border-[#d5e3d7] flex flex-wrap items-center justify-between gap-2 shrink-0">
          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onDeleteUser(user.id);
                  onClose();
                }}
                className="px-3 py-2 rounded-xl bg-[#dc2626] text-white text-xs font-extrabold"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2.5 py-2 rounded-xl bg-[#f1f5f9] text-[#334155] text-xs font-bold"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="px-3 py-2 rounded-xl bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fecaca] text-[#b91c1c] text-xs font-extrabold inline-flex items-center gap-1.5 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete User</span>
            </button>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#edf4ee] hover:bg-[#dcebe0] text-[#14532d] text-xs font-extrabold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#14532d] hover:bg-[#0f3f22] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <Check className="w-4 h-4" />
              <span>Save All Changes</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
