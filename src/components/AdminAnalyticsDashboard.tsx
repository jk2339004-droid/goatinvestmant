import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Coins,
  Download,
  Layers,
  LogIn,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  TrendingUp,
  UserCheck,
  Users,
  Wallet
} from 'lucide-react';
import {
  CashCodeItem,
  DepositWithdrawRequest,
  InvestmentTier,
  LOGOS,
  ManagedUser,
  ManagementRankRule,
  ModeratorApplication,
  PaymentGateway,
  PlanUpgradeReturnRecord,
  SiteConfig,
  SupportChatMessage,
  WalletTransaction
} from '../types/rgf';

type RangeKey = 'daily' | 'week' | 'month' | 'all';
type ChartGranularity = 'daily' | 'weekly' | 'monthly';

interface AdminAnalyticsDashboardProps {
  siteConfig: SiteConfig;
  gateways: PaymentGateway[];
  tiers: InvestmentTier[];
  requests: DepositWithdrawRequest[];
  transactions: WalletTransaction[];
  managedUsers: ManagedUser[];
  supportMessages: SupportChatMessage[];
  cashCodes: CashCodeItem[];
  moderatorApplications: ModeratorApplication[];
  managementRanks: ManagementRankRule[];
  planUpgradeReturns: PlanUpgradeReturnRecord[];
  activeSessionUserId: string;
  walletBalance: number;
  livestockValue: number;
  totalEarnings: number;
  feedingRoundsDone: number;
  onJumpToTab: (
    tab:
      | 'system'
      | 'gateways'
      | 'plans'
      | 'finance'
      | 'tasks'
      | 'cashcodes'
      | 'moderators'
      | 'support'
      | 'cms'
  ) => void;
  onLoginAsUser: (userId: string) => void;
  onOpenUserChat: (userId: string) => void;
  showToast: (msg: string) => void;
}

function parseFlexibleDate(input?: string): Date | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed || trimmed.toLowerCase() === 'now' || trimmed.toLowerCase() === 'today') {
    return new Date();
  }
  const direct = Date.parse(trimmed);
  if (!Number.isNaN(direct)) {
    return new Date(direct);
  }
  // Handle "DD/MM, HH:mm" format used across the app
  const ddmmyyyyMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?:,\s*(\d{1,2}):(\d{2}))?/);
  if (ddmmyyyyMatch) {
    const now = new Date();
    const day = Number(ddmmyyyyMatch[1]);
    const month = Number(ddmmyyyyMatch[2]) - 1;
    const rawYear = ddmmyyyyMatch[3] ? Number(ddmmyyyyMatch[3]) : now.getFullYear();
    const year = rawYear < 100 ? 2000 + rawYear : rawYear;
    const hour = ddmmyyyyMatch[4] ? Number(ddmmyyyyMatch[4]) : 12;
    const minute = ddmmyyyyMatch[5] ? Number(ddmmyyyyMatch[5]) : 0;
    const dt = new Date(year, month, day, hour, minute);
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  return new Date();
}

function isWithinRange(date: Date | null, range: RangeKey): boolean {
  if (range === 'all' || !date) return true;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const time = date.getTime();
  if (range === 'daily') return time >= startOfToday;
  if (range === 'week') return time >= startOfToday - 6 * 86_400_000;
  return time >= startOfToday - 29 * 86_400_000;
}

function startOfDayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const AdminAnalyticsDashboard: React.FC<AdminAnalyticsDashboardProps> = ({
  siteConfig,
  gateways,
  tiers,
  requests,
  transactions,
  managedUsers,
  supportMessages,
  cashCodes,
  moderatorApplications,
  managementRanks,
  planUpgradeReturns,
  activeSessionUserId,
  livestockValue,
  totalEarnings,
  feedingRoundsDone,
  onJumpToTab,
  onLoginAsUser,
  onOpenUserChat,
  showToast
}) => {
  const [range, setRange] = useState<RangeKey>('month');
  const [chartMode, setChartMode] = useState<ChartGranularity>('daily');
  const [selectedBarIdx, setSelectedBarIdx] = useState<number | null>(null);
  const [userQuery, setUserQuery] = useState('');

  // ---------------- Core Metrics ----------------
  const metrics = useMemo(() => {
    const filteredReqs = requests.filter((r) => isWithinRange(parseFlexibleDate(r.date), range));
    const deposits = filteredReqs.filter((r) => r.type === 'deposit');
    const withdrawals = filteredReqs.filter((r) => r.type === 'withdraw');

    const approvedDepositsRm = deposits
      .filter((r) => r.status === 'approved')
      .reduce((s, r) => s + r.amount, 0);
    const pendingDepositsRm = deposits
      .filter((r) => r.status === 'pending')
      .reduce((s, r) => s + r.amount, 0);

    const approvedWithdrawRm = withdrawals
      .filter((r) => r.status === 'approved')
      .reduce((s, r) => s + r.amount, 0);
    const pendingWithdrawRm = withdrawals
      .filter((r) => r.status === 'pending')
      .reduce((s, r) => s + r.amount, 0);

    const activeUsers = managedUsers.filter((u) => u.status === 'active').length;
    const bannedUsers = managedUsers.filter((u) => u.status === 'banned').length;
    const vipUsers = managedUsers.filter((u) => Boolean(u.activePlanId)).length;
    const totalUserWallets = managedUsers.reduce((s, u) => s + (u.walletBalance || 0), 0);
    const totalMemberEarnings = managedUsers.reduce(
      (s, u) => s + (u.totalEarnings || 0),
      0
    );

    const totalPendingDeposits = requests.filter(
      (r) => r.type === 'deposit' && r.status === 'pending'
    ).length;
    const totalPendingWithdraws = requests.filter(
      (r) => r.type === 'withdraw' && r.status === 'pending'
    ).length;
    const unreadSupport = supportMessages.filter(
      (m) => m.sender === 'user' && !m.readByAdmin
    ).length;
    const pendingModApps = moderatorApplications.filter((a) => a.status === 'pending').length;
    const pendingPlanReturns = planUpgradeReturns.filter((p) => p.status === 'pending').length;
    const totalCashCodeUses = cashCodes.reduce((s, c) => s + (c.usedCount || 0), 0);

    return {
      approvedDepositsRm,
      pendingDepositsRm,
      depositCount: deposits.length,
      approvedWithdrawRm,
      pendingWithdrawRm,
      withdrawCount: withdrawals.length,
      netCashflow: approvedDepositsRm - approvedWithdrawRm,
      activeUsers,
      bannedUsers,
      vipUsers,
      totalUserWallets,
      totalMemberEarnings: Math.max(totalEarnings, totalMemberEarnings),
      totalPendingDeposits,
      totalPendingWithdraws,
      unreadSupport,
      pendingModApps,
      pendingPlanReturns,
      totalCashCodeUses
    };
  }, [
    requests,
    managedUsers,
    supportMessages,
    moderatorApplications,
    planUpgradeReturns,
    cashCodes,
    totalEarnings,
    range
  ]);

  // ---------------- Daily / Weekly / Monthly Chart Buckets ----------------
  const chartBuckets = useMemo(() => {
    const now = new Date();
    const buckets: Array<{
      key: string;
      label: string;
      deposits: number;
      withdrawals: number;
      startMs: number;
      endMs: number;
    }> = [];

    if (chartMode === 'daily') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const startMs = d.getTime();
        buckets.push({
          key: startOfDayKey(d),
          label: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
          deposits: 0,
          withdrawals: 0,
          startMs,
          endMs: startMs + 86_400_000 - 1
        });
      }
    } else if (chartMode === 'weekly') {
      for (let i = 3; i >= 0; i--) {
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 7, 23, 59, 59);
        const start = new Date(end.getTime() - 6 * 86_400_000);
        start.setHours(0, 0, 0, 0);
        buckets.push({
          key: `W-${i}`,
          label: i === 0 ? 'This Wk' : `${i}w ago`,
          deposits: 0,
          withdrawals: 0,
          startMs: start.getTime(),
          endMs: end.getTime()
        });
      }
    } else {
      for (let i = 5; i >= 0; i--) {
        const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
        buckets.push({
          key: `${start.getFullYear()}-${start.getMonth() + 1}`,
          label: start.toLocaleDateString('en-GB', { month: 'short' }),
          deposits: 0,
          withdrawals: 0,
          startMs: start.getTime(),
          endMs: end.getTime()
        });
      }
    }

    for (const r of requests) {
      if (r.status === 'rejected') continue;
      const dt = parseFlexibleDate(r.date);
      if (!dt) continue;
      const ts = dt.getTime();
      const target = buckets.find((b) => ts >= b.startMs && ts <= b.endMs);
      if (!target) continue;
      if (r.type === 'deposit') target.deposits += r.amount;
      else target.withdrawals += r.amount;
    }

    return buckets;
  }, [requests, chartMode]);

  const maxChartVal = useMemo(() => {
    const m = chartBuckets.reduce(
      (acc, b) => Math.max(acc, b.deposits, b.withdrawals),
      0
    );
    return Math.max(100, m);
  }, [chartBuckets]);

  const activeBar =
    selectedBarIdx !== null && chartBuckets[selectedBarIdx]
      ? chartBuckets[selectedBarIdx]
      : chartBuckets[chartBuckets.length - 1];

  // ---------------- Plan Distribution ----------------
  const planStats = useMemo(() => {
    const counts = new Map<string, number>();
    let noPlan = 0;
    for (const u of managedUsers) {
      if (u.activePlanId) {
        counts.set(u.activePlanId, (counts.get(u.activePlanId) || 0) + 1);
      } else {
        noPlan += 1;
      }
    }
    const rows = tiers.map((t) => ({
      id: t.id,
      name: t.name,
      count: counts.get(t.id) || 0
    }));
    rows.push({ id: 'none', name: 'No Active Plan', count: noPlan });
    return rows.sort((a, b) => b.count - a.count).slice(0, 6);
  }, [managedUsers, tiers]);

  // ---------------- Quick Users Table ----------------
  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return managedUsers;
    return managedUsers.filter(
      (u) =>
        u.id.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [managedUsers, userQuery]);

  // ---------------- Unified Live Activity Feed ----------------
  const activityFeed = useMemo(() => {
    const items: Array<{
      id: string;
      kind: 'deposit' | 'withdraw' | 'tx' | 'support' | 'mod' | 'return';
      title: string;
      detail: string;
      status: string;
      dateLabel: string;
      sortMs: number;
    }> = [];

    for (const r of requests.slice(0, 12)) {
      const dt = parseFlexibleDate(r.date);
      items.push({
        id: `req-${r.id}`,
        kind: r.type === 'deposit' ? 'deposit' : 'withdraw',
        title: `${r.type === 'deposit' ? 'Deposit' : 'Withdrawal'} · RM ${r.amount.toFixed(2)}`,
        detail: `${r.userId} · ${r.method}${r.reference ? ` · ${r.reference}` : ''}`,
        status: r.status,
        dateLabel: r.date,
        sortMs: dt?.getTime() || 0
      });
    }

    for (const tx of transactions.slice(0, 8)) {
      if (tx.type === 'Recharge' || tx.type === 'Withdraw') continue;
      const dt = parseFlexibleDate(tx.date);
      items.push({
        id: `tx-${tx.id}`,
        kind: 'tx',
        title: `${tx.type} · RM ${tx.amount.toFixed(2)}`,
        detail: `${tx.method}${tx.reference ? ` · ${tx.reference}` : ''}`,
        status: (tx.status || 'Approved').toLowerCase(),
        dateLabel: tx.date,
        sortMs: dt?.getTime() || 0
      });
    }

    for (const app of moderatorApplications.slice(0, 5)) {
      const dt = parseFlexibleDate(app.appliedAt);
      items.push({
        id: `mod-${app.id}`,
        kind: 'mod',
        title: `Partner Application · ${app.targetRankTitle}`,
        detail: `${app.fullName} (${app.userId})`,
        status: app.status,
        dateLabel: app.appliedAt,
        sortMs: dt?.getTime() || 0
      });
    }

    for (const ret of planUpgradeReturns.slice(0, 5)) {
      const dt = parseFlexibleDate(ret.createdAt);
      items.push({
        id: `ret-${ret.id}`,
        kind: 'return',
        title: `Plan Upgrade Return · RM ${ret.oldPlanAmount.toFixed(2)}`,
        detail: `${ret.userId} · ${ret.oldPlanName} → ${ret.newPlanName}`,
        status: ret.status,
        dateLabel: ret.createdAt,
        sortMs: dt?.getTime() || 0
      });
    }

    const recentUserChats = supportMessages
      .filter((m) => m.sender === 'user')
      .slice(-4);
    for (const msg of recentUserChats) {
      items.push({
        id: `chat-${msg.id}`,
        kind: 'support',
        title: `Support Message · ${msg.senderName}`,
        detail: msg.text.slice(0, 72),
        status: msg.readByAdmin ? 'read' : 'unread',
        dateLabel: msg.timestamp,
        sortMs: Date.now() - 1000
      });
    }

    return items.sort((a, b) => b.sortMs - a.sortMs).slice(0, 14);
  }, [requests, transactions, moderatorApplications, planUpgradeReturns, supportMessages]);

  const handleExportCsv = () => {
    const header = ['Type', 'OrderID', 'UserID', 'Amount_RM', 'Method', 'Status', 'Date', 'Reference'];
    const rows = requests.map((r) => [
      r.type,
      r.orderId || r.id,
      r.userId,
      r.amount.toFixed(2),
      `"${(r.method || '').replace(/"/g, '""')}"`,
      r.status,
      `"${(r.date || '').replace(/"/g, '""')}"`,
      `"${(r.reference || '').replace(/"/g, '""')}"`
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rgf-analytics-${range}-${startOfDayKey(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported Deposits & Withdrawals analytics CSV report.');
  };

  const rangeTabs: Array<{ id: RangeKey; label: string }> = [
    { id: 'daily', label: 'Today' },
    { id: 'week', label: '7 Days' },
    { id: 'month', label: '30 Days' },
    { id: 'all', label: 'All Time' }
  ];

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Range Switcher & Export */}
      <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#14532d] text-[#fef08a] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-[#132a1c] leading-tight truncate">
              Website Analytics &amp; Live Control
            </h2>
            <p className="text-[11px] text-[#5c7264] truncate">
              Daily to monthly deposits, withdrawals, users, plans &amp; live activity in one place
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-[#edf4ee] p-1 rounded-xl border border-[#dce6de]">
            {rangeTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRange(t.id)}
                className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-extrabold transition whitespace-nowrap ${
                  range === t.id
                    ? 'bg-[#14532d] text-white shadow-xs'
                    : 'text-[#3f5949] hover:text-[#14532d]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#fefce8] hover:bg-[#fef08a] border border-[#fde047] text-[#854d0e] text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* 6 Executive KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 tabular-nums">
        <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[#5c7264]">
            <span className="text-[11px] font-bold">Total Users</span>
            <Users className="w-4 h-4 text-[#16a34a]" />
          </div>
          <p className="text-xl font-extrabold text-[#132a1c]">{managedUsers.length}</p>
          <p className="text-[10.5px] text-[#4b6355]">
            {metrics.activeUsers} active · {metrics.vipUsers} VIP · {metrics.bannedUsers} banned
          </p>
        </div>

        <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[#5c7264]">
            <span className="text-[11px] font-bold">Deposits ({range})</span>
            <ArrowDownLeft className="w-4 h-4 text-[#15803d]" />
          </div>
          <p className="text-xl font-extrabold text-[#15803d]">
            RM {metrics.approvedDepositsRm.toFixed(2)}
          </p>
          <p className="text-[10.5px] text-[#4b6355]">
            Pending: <strong>RM {metrics.pendingDepositsRm.toFixed(2)}</strong> ({metrics.depositCount} orders)
          </p>
        </div>

        <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[#5c7264]">
            <span className="text-[11px] font-bold">Withdrawals ({range})</span>
            <ArrowUpRight className="w-4 h-4 text-[#d97706]" />
          </div>
          <p className="text-xl font-extrabold text-[#b45309]">
            RM {metrics.approvedWithdrawRm.toFixed(2)}
          </p>
          <p className="text-[10.5px] text-[#4b6355]">
            Pending: <strong>RM {metrics.pendingWithdrawRm.toFixed(2)}</strong> ({metrics.withdrawCount} reqs)
          </p>
        </div>

        <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[#5c7264]">
            <span className="text-[11px] font-bold">Net Cashflow</span>
            <TrendingUp className="w-4 h-4 text-[#14532d]" />
          </div>
          <p
            className={`text-xl font-extrabold ${
              metrics.netCashflow >= 0 ? 'text-[#14532d]' : 'text-[#b91c1c]'
            }`}
          >
            {metrics.netCashflow >= 0 ? '+' : ''}RM {metrics.netCashflow.toFixed(2)}
          </p>
          <p className="text-[10.5px] text-[#4b6355]">Approved Deposits − Withdrawals</p>
        </div>

        <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[#5c7264]">
            <span className="text-[11px] font-bold">User Wallets Total</span>
            <Wallet className="w-4 h-4 text-[#0284c7]" />
          </div>
          <p className="text-xl font-extrabold text-[#132a1c]">
            RM {metrics.totalUserWallets.toFixed(2)}
          </p>
          <p className="text-[10.5px] text-[#4b6355]">
            Active Livestock Value: RM {livestockValue.toFixed(0)}
          </p>
        </div>

        <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-1.5">
          <div className="flex items-center justify-between text-[#5c7264]">
            <span className="text-[11px] font-bold">Earnings &amp; Tasks</span>
            <Coins className="w-4 h-4 text-[#ca8a04]" />
          </div>
          <p className="text-xl font-extrabold text-[#132a1c]">
            RM {metrics.totalMemberEarnings.toFixed(2)}
          </p>
          <p className="text-[10.5px] text-[#4b6355]">
            {feedingRoundsDone} tasks today · {metrics.totalCashCodeUses} codes used
          </p>
        </div>
      </div>

      {/* Pending Action Quick-Jump Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {[
          {
            label: 'Pending Deposits',
            count: metrics.totalPendingDeposits,
            tab: 'finance' as const,
            tone: 'bg-[#ecfdf5] border-[#86efac] text-[#14532d]'
          },
          {
            label: 'Pending Withdraws',
            count: metrics.totalPendingWithdraws,
            tab: 'finance' as const,
            tone: 'bg-[#fffbeb] border-[#fde047] text-[#854d0e]'
          },
          {
            label: 'Unread Chats',
            count: metrics.unreadSupport,
            tab: 'support' as const,
            tone: 'bg-[#eff6ff] border-[#93c5fd] text-[#1e40af]'
          },
          {
            label: 'Partner Apps',
            count: metrics.pendingModApps,
            tab: 'moderators' as const,
            tone: 'bg-[#f5f3ff] border-[#c4b5fd] text-[#5b21b6]'
          },
          {
            label: 'Plan Returns',
            count: metrics.pendingPlanReturns,
            tab: 'plans' as const,
            tone: 'bg-[#fef2f2] border-[#fca5a5] text-[#991b1b]'
          }
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onJumpToTab(card.tab)}
            className={`rounded-2xl border p-3 text-left hover:brightness-95 transition ${card.tone}`}
          >
            <p className="text-lg font-extrabold tabular-nums leading-tight">{card.count}</p>
            <p className="text-[10.5px] font-bold leading-snug mt-0.5 truncate">{card.label}</p>
          </button>
        ))}
      </div>

      {/* Visual Deposits vs Withdrawals Bar Chart (Daily / Weekly / Monthly) */}
      <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4ece6] pb-2.5">
          <div>
            <h3 className="text-sm font-extrabold text-[#132a1c]">
              Deposits vs Withdrawals Trend
            </h3>
            <p className="text-[11px] text-[#5c7264]">
              Tap any bar to inspect exact daily, weekly, or monthly totals
            </p>
          </div>

          <div className="inline-flex bg-[#edf4ee] p-1 rounded-xl border border-[#dce6de]">
            {(['daily', 'weekly', 'monthly'] as ChartGranularity[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setChartMode(mode);
                  setSelectedBarIdx(null);
                }}
                className={`min-h-[30px] px-2.5 rounded-lg text-[10.5px] font-extrabold capitalize transition ${
                  chartMode === mode
                    ? 'bg-[#14532d] text-white'
                    : 'text-[#3f5949] hover:text-[#14532d]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Bar Readout */}
        {activeBar && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f7f9f5] border border-[#dce6de] px-3 py-2 text-xs tabular-nums">
            <span className="font-extrabold text-[#132a1c]">{activeBar.label}</span>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#15803d]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#16a34a]" />
                Deposit: RM {activeBar.deposits.toFixed(2)}
              </span>
              <span className="inline-flex items-center gap-1.5 font-bold text-[#b45309]">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#f59e0b]" />
                Withdraw: RM {activeBar.withdrawals.toFixed(2)}
              </span>
            </div>
          </div>
        )}

        {/* Responsive Grouped Bar Chart */}
        <div className="grid gap-2 pt-2 items-end h-44" style={{ gridTemplateColumns: `repeat(${chartBuckets.length}, minmax(0, 1fr))` }}>
          {chartBuckets.map((bucket, idx) => {
            const depPct = bucket.deposits > 0 ? Math.max(6, Math.round((bucket.deposits / maxChartVal) * 100)) : 2;
            const wdPct = bucket.withdrawals > 0 ? Math.max(6, Math.round((bucket.withdrawals / maxChartVal) * 100)) : 2;
            const isSelected = (selectedBarIdx ?? chartBuckets.length - 1) === idx;
            return (
              <button
                key={bucket.key}
                type="button"
                onClick={() => setSelectedBarIdx(idx)}
                className={`h-full flex flex-col items-center justify-end gap-1.5 p-1 rounded-xl transition ${
                  isSelected ? 'bg-[#eef7f0]' : 'hover:bg-[#f7f9f5]'
                }`}
              >
                <div className="w-full flex-1 flex items-end justify-center gap-1 px-0.5">
                  <div
                    className="w-3 sm:w-5 rounded-t-md bg-[#16a34a] transition-all duration-300"
                    style={{ height: `${depPct}%` }}
                    title={`Deposits: RM ${bucket.deposits.toFixed(2)}`}
                  />
                  <div
                    className="w-3 sm:w-5 rounded-t-md bg-[#f59e0b] transition-all duration-300"
                    style={{ height: `${wdPct}%` }}
                    title={`Withdrawals: RM ${bucket.withdrawals.toFixed(2)}`}
                  />
                </div>
                <span className={`text-[10px] font-bold truncate max-w-full ${isSelected ? 'text-[#14532d]' : 'text-[#5c7264]'}`}>
                  {bucket.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Column Insights: Plan Distribution + Platform Controls Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#e4ece6] pb-2">
            <h3 className="text-xs sm:text-sm font-extrabold text-[#132a1c] flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#16a34a]" />
              <span>Active Plan Distribution</span>
            </h3>
            <button
              type="button"
              onClick={() => onJumpToTab('plans')}
              className="text-[11px] font-extrabold text-[#15803d] hover:underline"
            >
              Manage Plans →
            </button>
          </div>
          <div className="space-y-2.5">
            {planStats.map((row) => {
              const pct =
                managedUsers.length > 0
                  ? Math.round((row.count / managedUsers.length) * 100)
                  : 0;
              return (
                <div key={row.id} className="space-y-1 text-xs tabular-nums">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#132a1c] truncate">{row.name}</span>
                    <span className="text-[11px] font-extrabold text-[#15803d] shrink-0">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#edf4ee] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#16a34a] transition-all"
                      style={{ width: `${Math.max(row.count > 0 ? 8 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#e4ece6] pb-2">
            <h3 className="text-xs sm:text-sm font-extrabold text-[#132a1c] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#16a34a]" />
              <span>Website Modules Snapshot</span>
            </h3>
            <button
              type="button"
              onClick={() => onJumpToTab('system')}
              className="text-[11px] font-extrabold text-[#15803d] hover:underline"
            >
              Settings →
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11.5px] tabular-nums">
            <div className="rounded-xl bg-[#f7f9f5] border border-[#dce6de] p-2.5">
              <p className="text-[#5c7264] font-semibold">Payment Gateways</p>
              <p className="font-extrabold text-[#132a1c] mt-0.5">
                {gateways.filter((g) => g.enabled).length} / {gateways.length} active
              </p>
            </div>
            <div className="rounded-xl bg-[#f7f9f5] border border-[#dce6de] p-2.5">
              <p className="text-[#5c7264] font-semibold">Deposit Approval</p>
              <p className="font-extrabold text-[#132a1c] mt-0.5">
                {siteConfig.requireDepositApproval ? 'Strict Review ON' : 'Auto Approve'}
              </p>
            </div>
            <div className="rounded-xl bg-[#f7f9f5] border border-[#dce6de] p-2.5">
              <p className="text-[#5c7264] font-semibold">Daily Spin Mode</p>
              <p className="font-extrabold text-[#132a1c] mt-0.5">
                {siteConfig.dailySpinEnabled
                  ? `${siteConfig.dailySpinVipOnly ? 'VIP Only' : 'All'} · RM ${siteConfig.dailySpinMinWin ?? 2}-${siteConfig.dailySpinMaxWin ?? 5}`
                  : 'Disabled'}
              </p>
            </div>
            <div className="rounded-xl bg-[#f7f9f5] border border-[#dce6de] p-2.5">
              <p className="text-[#5c7264] font-semibold">Partner Ranks</p>
              <p className="font-extrabold text-[#132a1c] mt-0.5">
                {managementRanks.filter((r) => r.enabled).length} ranks active
              </p>
            </div>
            <div className="rounded-xl bg-[#f7f9f5] border border-[#dce6de] p-2.5">
              <p className="text-[#5c7264] font-semibold">Cash Codes</p>
              <p className="font-extrabold text-[#132a1c] mt-0.5 flex items-center gap-1">
                <Ticket className="w-3.5 h-3.5 text-[#16a34a]" />
                {cashCodes.filter((c) => c.enabled).length} active
              </p>
            </div>
            <div className="rounded-xl bg-[#f7f9f5] border border-[#dce6de] p-2.5">
              <p className="text-[#5c7264] font-semibold">Limits (RM)</p>
              <p className="font-extrabold text-[#132a1c] mt-0.5">
                Dep {siteConfig.minDeposit} · Wd {siteConfig.minWithdraw}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick User Accounts Control with 1-Tap Login as User */}
      <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#e4ece6] pb-2.5">
          <div>
            <h3 className="text-sm font-extrabold text-[#132a1c] flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-[#16a34a]" />
              <span>User Accounts &amp; Direct Login ({managedUsers.length})</span>
            </h3>
            <p className="text-[11px] text-[#5c7264]">
              Inspect any member account, chat directly, or log straight into their account
            </p>
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#5c7264] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="Search ID, name, phone..."
              className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] text-xs outline-none focus:border-[#16a34a]"
            />
          </div>
        </div>

        <div className="max-h-[320px] overflow-y-auto space-y-2 pr-0.5">
          {filteredUsers.map((user) => {
            const isCurrent = user.id === activeSessionUserId;
            const tierName =
              tiers.find((t) => t.id === user.activePlanId)?.name || 'No Plan';
            return (
              <div
                key={user.id}
                className="rounded-xl border border-[#dce6de] bg-[#f7f9f5] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={user.avatarLogo || LOGOS.darkGreenGold}
                    alt={user.fullName}
                    className="w-9 h-9 rounded-full object-cover border border-[#86efac] shrink-0 bg-white"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-[#132a1c] truncate">
                        {user.fullName}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-[#5c7264]">
                        {user.id}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold ${
                          user.status === 'active'
                            ? 'bg-[#dcfce7] text-[#15803d]'
                            : 'bg-[#fee2e2] text-[#b91c1c]'
                        }`}
                      >
                        {user.status}
                      </span>
                      {isCurrent && (
                        <span className="px-1.5 py-0.5 rounded bg-[#14532d] text-[#fef08a] text-[9.5px] font-extrabold">
                          Active Preview
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#4b6355] tabular-nums truncate">
                      Wallet: <strong>RM {(user.walletBalance || 0).toFixed(2)}</strong> · {tierName} · Refs: {user.validReferralsCount ?? 0}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoginAsUser(user.id)}
                    className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#14532d] hover:bg-[#166534] text-white text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Login User</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenUserChat(user.id)}
                    className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-white border border-[#cde0d1] hover:bg-[#dcfce7] text-[#14532d] text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Chat</span>
                  </button>
                </div>
              </div>
            );
          })}
          {filteredUsers.length === 0 && (
            <p className="text-xs text-[#5c7264] text-center py-5">
              No users match &quot;{userQuery}&quot;.
            </p>
          )}
        </div>
      </div>

      {/* Unified Website Activity Feed */}
      <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-[#e4ece6] pb-2">
          <h3 className="text-sm font-extrabold text-[#132a1c] flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-[#16a34a]" />
            <span>Live Website Activity Feed</span>
          </h3>
          <span className="text-[11px] font-bold text-[#5c7264]">
            {activityFeed.length} recent events
          </span>
        </div>

        {activityFeed.length === 0 ? (
          <p className="text-xs text-[#5c7264] text-center py-5 bg-[#f7f9f5] rounded-xl border border-dashed border-[#cde0d1]">
            No activity recorded yet. Deposits, withdrawals, tasks, chats &amp; partner apps appear here automatically.
          </p>
        ) : (
          <div className="divide-y divide-[#edf4ee] max-h-[340px] overflow-y-auto pr-0.5">
            {activityFeed.map((item) => (
              <div key={item.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      item.kind === 'deposit'
                        ? 'bg-[#dcfce7] text-[#15803d]'
                        : item.kind === 'withdraw'
                        ? 'bg-[#fef3c7] text-[#b45309]'
                        : item.kind === 'support'
                        ? 'bg-[#eff6ff] text-[#1d4ed8]'
                        : item.kind === 'mod'
                        ? 'bg-[#f5f3ff] text-[#6d28d9]'
                        : 'bg-[#f1f5f9] text-[#334155]'
                    }`}
                  >
                    {item.kind === 'deposit' ? (
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                    ) : item.kind === 'withdraw' ? (
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    ) : item.kind === 'support' ? (
                      <MessageCircle className="w-3.5 h-3.5" />
                    ) : item.kind === 'return' ? (
                      <Sparkles className="w-3.5 h-3.5" />
                    ) : item.kind === 'mod' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#132a1c] truncate">{item.title}</p>
                    <p className="text-[11px] text-[#5c7264] truncate">{item.detail}</p>
                  </div>
                </div>
                <div className="text-right shrink-0 space-y-0.5">
                  <span className="inline-block px-1.5 py-0.5 rounded bg-[#edf4ee] text-[#14532d] text-[9.5px] font-extrabold capitalize">
                    {item.status}
                  </span>
                  <p className="text-[10px] text-[#64748b] whitespace-nowrap">{item.dateLabel}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
