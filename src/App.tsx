import React, { useState, useEffect } from 'react';
import {
  User,
  Bell,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Wallet,
  Check,
  X,
  Copy,
  ShieldCheck,
  Sparkles,
  Calendar,
  Clock,
  PhoneCall,
  Lock,
  Settings,
  AlertCircle,
  Eye,
  EyeOff,
  Send,
  Download,
  Smartphone,
  WifiOff,
  MessageCircle
} from 'lucide-react';
import {
  QuickActionIcon,
  WorkingHallIsometricIllustration,
  ProcessStepGoatIcon,
  StatVault2DIcon,
  StatClipboard2DIcon,
  BottomNav2DIcon,
  WalletStat2DIcon,
  Payment2DIcon,
  DailyTaskGoatMedallion2D
} from './components/Illustrations';
import { RealGoatHerdShowcase } from './components/RealGoatHerdShowcase';
import { AdminPanel } from './components/AdminPanel';
import { PaymentProcessPage } from './components/PaymentProcessPage';
import { usePWAInstall, useOnlineStatus } from './hooks/usePWAInstall';
import {
  LOGOS,
  ScreenView,
  SiteConfig,
  PaymentGateway,
  InvestmentTier,
  RanchTaskItem,
  WorkRecord,
  WalletTransaction,
  DepositWithdrawRequest,
  SupportChatMessage,
  DEFAULT_SITE_CONFIG,
  DEFAULT_GATEWAYS,
  DEFAULT_TIERS,
  DEFAULT_RANCH_TASKS,
  DEFAULT_SUPPORT_MESSAGES
} from './types/rgf';

const STORAGE_KEY = 'rgf_royal_goat_farm_state_v2';
const SYNC_CHANNEL_NAME = 'rgf_live_support_sync';

function isAdminDomainRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const cleanPath = window.location.pathname.replace(/\/+$/, '');
  return cleanPath === '/admin' || cleanPath.endsWith('/admin') || window.location.hash === '#admin';
}

const TIER_ART_VERSION = 2;

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface PersistedAppState {
  siteConfig: SiteConfig;
  gateways: PaymentGateway[];
  tiers: InvestmentTier[];
  ranchTasks: RanchTaskItem[];
  requests: DepositWithdrawRequest[];
  supportMessages: SupportChatMessage[];
  hasDeposited: boolean;
  activePlanId: string | null;
  walletBalance: number;
  livestockValue: number;
  totalEarnings: number;
  todayTaskIncome: number;
  feedingRoundsDone: number;
  workRecords: WorkRecord[];
  transactions: WalletTransaction[];
  earningsClaimedToday: boolean;
  checkedInToday: boolean;
  checkInStreak: number;
  lastTaskDate: string;
  tierArtVersion?: number;
}

function loadInitialState(): PersistedAppState {
  const todayKey = getTodayDateKey();
  const defaults: PersistedAppState = {
    siteConfig: DEFAULT_SITE_CONFIG,
    gateways: DEFAULT_GATEWAYS,
    tiers: DEFAULT_TIERS,
    ranchTasks: DEFAULT_RANCH_TASKS,
    requests: [],
    supportMessages: DEFAULT_SUPPORT_MESSAGES,
    hasDeposited: false,
    activePlanId: null,
    walletBalance: 0,
    livestockValue: 0,
    totalEarnings: 0,
    todayTaskIncome: 0,
    feedingRoundsDone: 0,
    workRecords: [],
    transactions: [],
    earningsClaimedToday: false,
    checkedInToday: false,
    checkInStreak: 0,
    lastTaskDate: todayKey,
    tierArtVersion: TIER_ART_VERSION
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const rawTiers =
      Array.isArray(parsed.tiers) && parsed.tiers.length > 0 ? parsed.tiers : DEFAULT_TIERS;
    const rawRanchTasks =
      Array.isArray(parsed.ranchTasks) && parsed.ranchTasks.length > 0
        ? parsed.ranchTasks
        : DEFAULT_RANCH_TASKS;

    // Upgrade built-in plan & task artwork cleanly once when new real goat package pics are added
    const needsArtRefresh = !parsed.tierArtVersion || parsed.tierArtVersion < TIER_ART_VERSION;
    const defaultTierArtMap = new Map(DEFAULT_TIERS.map((t) => [t.id, t.logoSrc]));
    const defaultTaskArtMap = new Map(DEFAULT_RANCH_TASKS.map((t) => [t.id, t.imgSrc]));

    const upgradedTiers = needsArtRefresh
      ? rawTiers.map((t) => ({
          ...t,
          logoSrc: defaultTierArtMap.get(t.id) || t.logoSrc
        }))
      : rawTiers;

    const upgradedTasks = needsArtRefresh
      ? rawRanchTasks.map((t) => ({
          ...t,
          imgSrc: defaultTaskArtMap.get(t.id) || t.imgSrc
        }))
      : rawRanchTasks;

    // Automatic new-day reset when calendar date advances
    const isNewDay = Boolean(parsed.lastTaskDate && parsed.lastTaskDate !== todayKey);
    const finalTasks = isNewDay
      ? upgradedTasks.map((t) =>
          t.status === 'completed'
            ? { ...t, status: 'ready' as const }
            : t
        )
      : upgradedTasks;

    return {
      ...defaults,
      ...parsed,
      siteConfig: { ...DEFAULT_SITE_CONFIG, ...(parsed.siteConfig || {}) },
      gateways:
        Array.isArray(parsed.gateways) && parsed.gateways.length > 0
          ? parsed.gateways
          : DEFAULT_GATEWAYS,
      tiers: upgradedTiers,
      ranchTasks: finalTasks,
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      supportMessages:
        Array.isArray(parsed.supportMessages) && parsed.supportMessages.length > 0
          ? parsed.supportMessages
          : DEFAULT_SUPPORT_MESSAGES,
      workRecords: Array.isArray(parsed.workRecords) ? parsed.workRecords : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      feedingRoundsDone: isNewDay ? 0 : (parsed.feedingRoundsDone ?? 0),
      todayTaskIncome: isNewDay ? 0 : (parsed.todayTaskIncome ?? 0),
      earningsClaimedToday: isNewDay ? false : Boolean(parsed.earningsClaimedToday),
      checkedInToday: isNewDay ? false : Boolean(parsed.checkedInToday),
      lastTaskDate: todayKey,
      tierArtVersion: TIER_ART_VERSION
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const [initialState] = useState<PersistedAppState>(() => loadInitialState());
  const { isInstallable, isInstalled, isIOS, install: triggerPwaInstall } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const [screen, setScreen] = useState<ScreenView>('home');
  const [previousScreen, setPreviousScreen] = useState<ScreenView>('home');

  // Admin CMS & System State
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(initialState.siteConfig);
  const [gateways, setGateways] = useState<PaymentGateway[]>(initialState.gateways);
  const [tiers, setTiers] = useState<InvestmentTier[]>(initialState.tiers);
  const [ranchTasks, setRanchTasks] = useState<RanchTaskItem[]>(initialState.ranchTasks);
  const [requests, setRequests] = useState<DepositWithdrawRequest[]>(initialState.requests);
  const [supportMessages, setSupportMessages] = useState<SupportChatMessage[]>(
    initialState.supportMessages
  );
  const [userChatInput, setUserChatInput] = useState<string>('');
  const chatEndRef = React.useRef<HTMLDivElement | null>(null);

  // Strict User Account, Deposit & Plan State
  const [hasDeposited, setHasDeposited] = useState<boolean>(initialState.hasDeposited);
  const [activePlanId, setActivePlanId] = useState<string | null>(initialState.activePlanId);
  const [walletBalance, setWalletBalance] = useState<number>(initialState.walletBalance);
  const [livestockValue, setLivestockValue] = useState<number>(initialState.livestockValue);
  const [totalEarnings, setTotalEarnings] = useState<number>(initialState.totalEarnings);
  const [todayTaskIncome, setTodayTaskIncome] = useState<number>(initialState.todayTaskIncome);
  const [feedingRoundsDone, setFeedingRoundsDone] = useState<number>(initialState.feedingRoundsDone);
  const [workRecords, setWorkRecords] = useState<WorkRecord[]>(initialState.workRecords);
  const [transactions, setTransactions] = useState<WalletTransaction[]>(initialState.transactions);
  const [earningsClaimedToday, setEarningsClaimedToday] = useState<boolean>(
    initialState.earningsClaimedToday
  );
  const [checkedInToday, setCheckedInToday] = useState<boolean>(initialState.checkedInToday);
  const [checkInStreak, setCheckInStreak] = useState<number>(initialState.checkInStreak);
  const [lastTaskDate, setLastTaskDate] = useState<string>(initialState.lastTaskDate);

  // Admin Domain Portal & Email/Password Gate (/admin or #admin only)
  const [adminOpen, setAdminOpen] = useState<boolean>(false);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState<boolean>(() => isAdminDomainRoute());
  const [adminEmailInput, setAdminEmailInput] = useState<string>('');
  const [adminPasscodeInput, setAdminPasscodeInput] = useState<string>('');
  const [showLoginPass, setShowLoginPass] = useState<boolean>(false);
  const [adminLoginError, setAdminLoginError] = useState<string>('');

  // Income / Ranch screen state
  const [incomeTab, setIncomeTab] = useState<'dairy' | 'breeding'>('dairy');
  const [selectedTierId, setSelectedTierId] = useState<string>('r1');

  // Processing screen state (single-flight lock prevents duplicate credits)
  const [processingStep, setProcessingStep] = useState<number>(1);
  const [processingDone, setProcessingDone] = useState<boolean>(false);
  const [isProcessingTask, setIsProcessingTask] = useState<boolean>(false);
  const processingTimersRef = React.useRef<number[]>([]);
  const roundCreditedRef = React.useRef<boolean>(false);

  // Wallet & Malaysia Payment Process screen state
  const [walletMode, setWalletMode] = useState<'recharge' | 'withdraw'>('recharge');
  const [amountInput, setAmountInput] = useState<string>('500');
  const [withdrawAccountName, setWithdrawAccountName] = useState<string>('');
  const [withdrawAccountNumber, setWithdrawAccountNumber] = useState<string>('');
  const [selectedGatewayId, setSelectedGatewayId] = useState<string>(
    () => initialState.gateways.find((g) => g.enabled)?.id || initialState.gateways[0]?.id || 'gw-duitnow'
  );
  const [pendingPaymentOrder, setPendingPaymentOrder] = useState<{
    orderId: string;
    amount: number;
    gatewayId: string;
  } | null>(null);

  // Modals / Drawers
  const [activeModal, setActiveModal] = useState<
    null | 'checkin' | 'event' | 'about' | 'referral' | 'download' | 'help' | 'notifications' | 'confirmInvest'
  >(null);

  // Entry Announcement Popup: 2 sequential pages dismissed one by one via X (skip when visiting /admin)
  const [entryNoticeStep, setEntryNoticeStep] = useState<1 | 2 | null>(() =>
    !isAdminDomainRoute() && initialState.siteConfig.showEntryNotices ? 1 : null
  );

  const handleDismissNoticeStep = () => {
    setEntryNoticeStep((prev) => (prev === 1 ? 2 : null));
  };

  // Toast
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedAppState = {
        siteConfig,
        gateways,
        tiers,
        ranchTasks,
        requests,
        supportMessages,
        hasDeposited,
        activePlanId,
        walletBalance,
        livestockValue,
        totalEarnings,
        todayTaskIncome,
        feedingRoundsDone,
        workRecords,
        transactions,
        earningsClaimedToday,
        checkedInToday,
        checkInStreak,
        lastTaskDate,
        tierArtVersion: TIER_ART_VERSION
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [
    siteConfig,
    gateways,
    tiers,
    ranchTasks,
    requests,
    supportMessages,
    hasDeposited,
    activePlanId,
    walletBalance,
    livestockValue,
    totalEarnings,
    todayTaskIncome,
    feedingRoundsDone,
    workRecords,
    transactions,
    earningsClaimedToday,
    checkedInToday,
    checkInStreak,
    lastTaskDate
  ]);

  // Cross-tab real-time sync for Live Support Chat & Admin actions
  useEffect(() => {
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event.data?.type === 'support_messages' && Array.isArray(event.data.messages)) {
          setSupportMessages(event.data.messages);
        }
      };
    }

    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as Partial<PersistedAppState>;
          if (Array.isArray(parsed.supportMessages)) {
            setSupportMessages(parsed.supportMessages);
          }
          if (Array.isArray(parsed.requests)) {
            setRequests(parsed.requests);
          }
        } catch {
          // ignore malformed sync
        }
      }
    };

    window.addEventListener('storage', handleStorageSync);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      channel?.close();
    };
  }, []);

  useEffect(() => {
    const handleRouteCheck = () => {
      if (isAdminDomainRoute()) {
        setShowAdminLoginModal(true);
      }
    };
    window.addEventListener('hashchange', handleRouteCheck);
    window.addEventListener('popstate', handleRouteCheck);
    return () => {
      window.removeEventListener('hashchange', handleRouteCheck);
      window.removeEventListener('popstate', handleRouteCheck);
    };
  }, []);

  useEffect(() => {
    if (activeModal === 'help') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [supportMessages, activeModal]);

  const broadcastSupportMessages = (next: SupportChatMessage[]) => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
        ch.postMessage({ type: 'support_messages', messages: next });
        ch.close();
      }
    } catch {
      // ignore broadcast errors
    }
  };

  const handleUserSendSupportMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const nowTime = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const newMsg: SupportChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      senderName: 'User RGF-5647',
      text: trimmed,
      timestamp: nowTime,
      readByAdmin: false,
      readByUser: true
    };
    setSupportMessages((prev) => {
      const next = [...prev, newMsg];
      broadcastSupportMessages(next);
      return next;
    });
  };

  const handleAdminSendSupportReply = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const nowTime = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const replyMsg: SupportChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'admin',
      senderName: 'RGF Live Support Admin',
      text: trimmed,
      timestamp: nowTime,
      readByAdmin: true,
      readByUser: false
    };
    setSupportMessages((prev) => {
      const next = [
        ...prev.map((m) => (m.sender === 'user' ? { ...m, readByAdmin: true } : m)),
        replyMsg
      ];
      broadcastSupportMessages(next);
      return next;
    });
  };

  const handleMarkSupportReadByAdmin = () => {
    setSupportMessages((prev) => {
      if (!prev.some((m) => m.sender === 'user' && !m.readByAdmin)) return prev;
      const next = prev.map((m) => (m.sender === 'user' ? { ...m, readByAdmin: true } : m));
      broadcastSupportMessages(next);
      return next;
    });
  };

  const handleMarkSupportReadByUser = () => {
    setSupportMessages((prev) => {
      if (!prev.some((m) => m.sender === 'admin' && !m.readByUser)) return prev;
      const next = prev.map((m) => (m.sender === 'admin' ? { ...m, readByUser: true } : m));
      broadcastSupportMessages(next);
      return next;
    });
  };

  const handleClearSupportChat = () => {
    setSupportMessages(DEFAULT_SUPPORT_MESSAGES);
    broadcastSupportMessages(DEFAULT_SUPPORT_MESSAGES);
    showToast('Live support chat cleared.');
  };

  const handleDownloadAppClick = async () => {
    if (isInstalled) {
      showToast('RGF Royal Goat Farm PWA is already installed on your device!');
      return;
    }
    if (isInstallable) {
      const outcome = await triggerPwaInstall();
      if (outcome === 'accepted') {
        showToast('Installing RGF Royal Goat Farm PWA app!');
        return;
      }
    }
    setActiveModal('download');
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const navigateTo = (target: ScreenView) => {
    setPreviousScreen(screen);
    setScreen(target);
  };

  const activePlan = tiers.find((t) => t.id === activePlanId) || null;
  const canProcessPlanWork = !siteConfig.requirePlanForTasks || (hasDeposited && activePlan !== null);
  const maxFeedingRounds = activePlan ? activePlan.maxRounds : siteConfig.requirePlanForTasks ? 0 : 5;
  const activeTaskReward = activePlan ? activePlan.taskReward : 1.0;
  const dailyReturnAmount = activePlan
    ? Number(((activePlan.minAmount * activePlan.dailyRate) / 100).toFixed(2))
    : 0;
  const activePlanName = activePlan ? activePlan.name : 'No Active Plan';
  const activeStockText = activePlan
    ? activePlan.stockLabel
    : hasDeposited
    ? '0 Goats — Select & activate a plan below'
    : '0 Goats — Deposit & activate a plan first';

  const visibleTiers = tiers.filter((t) => t.enabled && t.category === incomeTab);
  const selectedTier =
    visibleTiers.find((t) => t.id === selectedTierId) || visibleTiers[0] || tiers.find((t) => t.enabled) || null;

  const openDepositFlow = (presetAmount?: number) => {
    setActiveModal(null);
    setWalletMode('recharge');
    if (presetAmount && presetAmount > 0) {
      setAmountInput(String(presetAmount));
    } else if (!amountInput || parseFloat(amountInput) < siteConfig.minDeposit) {
      setAmountInput(String(Math.max(siteConfig.minDeposit, 100)));
    }
    navigateTo('deposit');
  };

  const openWithdrawFlow = () => {
    setActiveModal(null);
    setWalletMode('withdraw');
    setAmountInput(String(Math.max(siteConfig.minWithdraw, 50)));
    navigateTo('withdraw');
  };

  const clearProcessingTimers = () => {
    processingTimersRef.current.forEach((id) => window.clearTimeout(id));
    processingTimersRef.current = [];
    setIsProcessingTask(false);
  };

  useEffect(() => {
    const checkDayRollover = () => {
      const todayKey = getTodayDateKey();
      if (lastTaskDate !== todayKey) {
        setLastTaskDate(todayKey);
        setFeedingRoundsDone(0);
        setTodayTaskIncome(0);
        setEarningsClaimedToday(false);
        setCheckedInToday(false);
        setRanchTasks((prev) =>
          prev.map((t) => (t.status === 'completed' ? { ...t, status: 'ready' } : t))
        );
      }
    };
    window.addEventListener('focus', checkDayRollover);
    return () => {
      window.removeEventListener('focus', checkDayRollover);
      processingTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, [lastTaskDate]);

  // Trigger Order Processing / Feeding Task flow (Strictly Plan, Deposit & Single-Flight Gated)
  const handleStartFeedingWork = () => {
    if (isProcessingTask) {
      navigateTo('processing');
      return;
    }

    if (!canProcessPlanWork) {
      if (!hasDeposited) {
        showToast('Deposit required first! Make a deposit to unlock plans & feeding bonuses.');
        openDepositFlow(siteConfig.minDeposit);
      } else {
        showToast('Active goat plan required! Activate a plan on Ranch first.');
        navigateTo('ranch');
      }
      return;
    }

    if (maxFeedingRounds <= 0 || feedingRoundsDone >= maxFeedingRounds) {
      showToast(`All ${maxFeedingRounds} daily goat tasks for your plan are completed today!`);
      return;
    }

    const reward = Number(activeTaskReward.toFixed(2));
    const planLabel = activePlan ? activePlan.name : 'Open Feed Bonus';
    const allowedMax = maxFeedingRounds;
    const roundNumber = feedingRoundsDone + 1;

    clearProcessingTimers();
    roundCreditedRef.current = false;
    setIsProcessingTask(true);
    setProcessingStep(1);
    setProcessingDone(false);
    navigateTo('processing');

    const t1 = window.setTimeout(() => setProcessingStep(2), 900);
    const t2 = window.setTimeout(() => setProcessingStep(3), 1800);
    const t3 = window.setTimeout(() => setProcessingStep(4), 2700);
    const t4 = window.setTimeout(() => {
      if (roundCreditedRef.current) return;
      roundCreditedRef.current = true;

      setProcessingDone(true);
      setIsProcessingTask(false);
      processingTimersRef.current = [];

      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const stamp = `${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

      setFeedingRoundsDone((prev) => Math.min(allowedMax, prev + 1));
      setWalletBalance((prev) => Number((prev + reward).toFixed(2)));
      setTotalEarnings((prev) => Number((prev + reward).toFixed(2)));
      setTodayTaskIncome((prev) => Number((prev + reward).toFixed(2)));
      setWorkRecords((prev) => [
        {
          id: String(Date.now()),
          timestamp: stamp,
          earning: reward,
          planName: `${planLabel} · Task #${roundNumber}/${allowedMax}`,
          status: 'Completed'
        },
        ...prev
      ]);
      setTransactions((prev) => [
        {
          id: String(Date.now()),
          type: 'Task Reward',
          amount: reward,
          method: `Daily Task #${roundNumber} (${planLabel})`,
          date: stamp.slice(0, 16),
          status: 'Approved'
        },
        ...prev
      ]);
      showToast(`Task #${roundNumber}/${allowedMax} completed! RM ${reward.toFixed(2)} added to Wallet.`);
    }, 3550);

    processingTimersRef.current = [t1, t2, t3, t4];
  };

  // Start specific Ranch Task in Working Hall (Strictly Plan & Deposit Gated)
  const handleRunRanchTask = (taskId: string) => {
    if (!canProcessPlanWork) {
      if (!hasDeposited) {
        showToast('Deposit first to unlock Working Hall tasks!');
        openDepositFlow(siteConfig.minDeposit);
      } else {
        showToast('Activate an investment plan on Ranch before running Working Hall tasks!');
        navigateTo('ranch');
      }
      return;
    }

    const target = ranchTasks.find((t) => t.id === taskId);
    if (!target || target.status !== 'ready') return;

    setRanchTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) return { ...t, status: 'completed' };
        if (taskId === 't3' && t.id === 't4' && t.status === 'locked') {
          return { ...t, status: 'ready', lockText: undefined };
        }
        return t;
      })
    );
    setWalletBalance((prev) => Number((prev + target.reward).toFixed(2)));
    setTotalEarnings((prev) => Number((prev + target.reward).toFixed(2)));
    setTodayTaskIncome((prev) => Number((prev + target.reward).toFixed(2)));
    setTransactions((prev) => [
      {
        id: String(Date.now()),
        type: 'Task Reward',
        amount: target.reward,
        method: target.title,
        date: 'Just now',
        status: 'Approved'
      },
      ...prev
    ]);
    showToast(`${target.title} completed! RM ${target.reward.toFixed(2)} added.`);
  };

  const handleClaimTodayRanchEarnings = () => {
    if (!canProcessPlanWork || !activePlan) {
      if (!hasDeposited) {
        showToast('Deposit required first before claiming daily goat farm yield!');
        openDepositFlow(siteConfig.minDeposit);
      } else {
        showToast('Please activate a goat plan on Ranch first!');
        navigateTo('ranch');
      }
      return;
    }
    if (earningsClaimedToday) {
      showToast(`Today's RM ${dailyReturnAmount.toFixed(2)} goat farm earnings already claimed.`);
      return;
    }
    setEarningsClaimedToday(true);
    setWalletBalance((prev) => Number((prev + dailyReturnAmount).toFixed(2)));
    setTotalEarnings((prev) => Number((prev + dailyReturnAmount).toFixed(2)));
    setTransactions((prev) => [
      {
        id: String(Date.now()),
        type: 'Task Reward',
        amount: dailyReturnAmount,
        method: `${activePlan.name} Daily Yield`,
        date: 'Today',
        status: 'Approved'
      },
      ...prev
    ]);
    showToast(`Claimed RM ${dailyReturnAmount.toFixed(2)} into your Wallet!`);
  };

  const handleDailyCheckIn = () => {
    if (siteConfig.requirePlanForTasks && (!hasDeposited || !activePlan)) {
      showToast(
        !hasDeposited
          ? 'Deposit required first to unlock daily subsidy check-in.'
          : 'Activate a Ranch plan first to claim daily subsidy.'
      );
      return;
    }
    if (checkedInToday) {
      showToast('Already checked in today!');
      return;
    }
    const bonus = siteConfig.dailyCheckInBonus;
    setCheckedInToday(true);
    setCheckInStreak((s) => s + 1);
    setWalletBalance((prev) => Number((prev + bonus).toFixed(2)));
    setTotalEarnings((prev) => Number((prev + bonus).toFixed(2)));
    setTodayTaskIncome((prev) => Number((prev + bonus).toFixed(2)));
    setTransactions((prev) => [
      {
        id: String(Date.now()),
        type: 'Task Reward',
        amount: bonus,
        method: 'Daily Goat Feed Subsidy',
        date: 'Today',
        status: 'Approved'
      },
      ...prev
    ]);
    setActiveModal(null);
    showToast(`Check-in complete! RM ${bonus.toFixed(2)} goat feed subsidy credited.`);
  };

  const handleConfirmInvestment = () => {
    if (!selectedTier) return;
    if (walletBalance < selectedTier.minAmount) {
      showToast(`Insufficient wallet balance! Deposit at least RM ${selectedTier.minAmount.toLocaleString()}.`);
      return;
    }

    setWalletBalance((prev) => Number((prev - selectedTier.minAmount).toFixed(2)));
    setLivestockValue((prev) => Number((prev + selectedTier.minAmount).toFixed(2)));
    setHasDeposited(true);
    setActivePlanId(selectedTier.id);
    setFeedingRoundsDone(0);
    setEarningsClaimedToday(false);

    setTransactions((prev) => [
      {
        id: String(Date.now()),
        type: 'Investment',
        amount: selectedTier.minAmount,
        method: selectedTier.name,
        date: 'Just now',
        status: 'Approved'
      },
      ...prev
    ]);
    setActiveModal(null);
    showToast(`Activated ${selectedTier.name}! Feeding tasks & bonuses unlocked.`);
  };

  const enabledGateways = gateways.filter((g) => g.enabled);
  const activeGateway =
    enabledGateways.find((g) => g.id === selectedGatewayId) || enabledGateways[0] || gateways[0];

  const handleWalletSubmit = (overrideMode?: 'recharge' | 'withdraw') => {
    const activeMode = overrideMode || walletMode;
    const val = parseFloat(amountInput);
    if (isNaN(val) || val <= 0) {
      showToast('Please enter a valid RM amount.');
      return;
    }

    if (activeMode === 'recharge') {
      if (val < siteConfig.minDeposit) {
        showToast(`Minimum deposit is RM ${siteConfig.minDeposit.toFixed(2)}.`);
        return;
      }
      if (!activeGateway) {
        showToast('No payment gateway is enabled right now.');
        return;
      }
      // Open dedicated Payment Process Page with QR, countdown timer & auto-filled amount
      const orderId = `RGF-${Date.now().toString().slice(-6)}`;
      setPendingPaymentOrder({
        orderId,
        amount: val,
        gatewayId: activeGateway.id
      });
      navigateTo('payment');
      return;
    }

    // Withdraw flow
    const methodLabel = activeGateway ? activeGateway.name : 'DuitNow / Bank Transfer';
    const holderName = withdrawAccountName.trim();
    const accountNum = withdrawAccountNumber.trim();
    const nowStamp = new Date().toLocaleString('en-GB', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });

    if (!siteConfig.allowWithdrawals) {
      showToast('Withdrawals are temporarily paused by Admin.');
      return;
    }
    if (val < siteConfig.minWithdraw) {
      showToast(`Minimum withdrawal is RM ${siteConfig.minWithdraw.toFixed(2)}.`);
      return;
    }
    if (val > walletBalance) {
      showToast('Insufficient wallet balance for withdrawal.');
      return;
    }
    if (!holderName || !accountNum) {
      showToast('Please enter recipient account holder name and Bank/eWallet account number.');
      return;
    }

    const reqId = `REQ-${Date.now()}`;
    const payoutRef = `${holderName} · ${accountNum}`;
    setWalletBalance((prev) => Number((prev - val).toFixed(2)));
    setRequests((prev) => [
      {
        id: reqId,
        userId: 'RGF-5647',
        type: 'withdraw',
        amount: val,
        method: methodLabel,
        status: 'pending',
        date: nowStamp,
        reference: payoutRef
      },
      ...prev
    ]);
    setTransactions((prev) => [
      {
        id: reqId,
        type: 'Withdraw',
        amount: val,
        method: methodLabel,
        date: nowStamp,
        status: 'Pending',
        reference: payoutRef
      },
      ...prev
    ]);
    showToast(`Withdrawal of RM ${val.toFixed(2)} submitted for Admin review!`);
    navigateTo('profile');
  };

  const handleCompleteGatewayPayment = (gateway: PaymentGateway, referenceNote: string) => {
    if (!pendingPaymentOrder) return;
    const val = pendingPaymentOrder.amount;
    const refText = referenceNote.trim() || pendingPaymentOrder.orderId;
    const nowStamp = new Date().toLocaleString('en-GB', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    const reqId = `REQ-${Date.now()}`;

    if (siteConfig.requireDepositApproval) {
      setRequests((prev) => [
        {
          id: reqId,
          userId: 'RGF-5647',
          type: 'deposit',
          amount: val,
          method: gateway.name,
          status: 'pending',
          date: nowStamp,
          reference: refText
        },
        ...prev
      ]);
      setTransactions((prev) => [
        {
          id: reqId,
          type: 'Recharge',
          amount: val,
          method: gateway.name,
          date: nowStamp,
          status: 'Pending',
          reference: refText
        },
        ...prev
      ]);
      showToast(`Deposit RM ${val.toFixed(2)} via ${gateway.name} submitted! Waiting for Admin approval.`);
    } else {
      setWalletBalance((prev) => Number((prev + val).toFixed(2)));
      setHasDeposited(true);
      setRequests((prev) => [
        {
          id: reqId,
          userId: 'RGF-5647',
          type: 'deposit',
          amount: val,
          method: gateway.name,
          status: 'approved',
          date: nowStamp,
          reference: refText
        },
        ...prev
      ]);
      setTransactions((prev) => [
        {
          id: reqId,
          type: 'Recharge',
          amount: val,
          method: gateway.name,
          date: nowStamp,
          status: 'Approved',
          reference: refText
        },
        ...prev
      ]);
      showToast(`Deposited RM ${val.toFixed(2)} via ${gateway.name}! Now choose a plan on Ranch.`);
    }

    setPendingPaymentOrder(null);
    navigateTo('profile');
  };

  // ==================== ADMIN ACTION HANDLERS ====================
  const handleApproveRequest = (reqId: string) => {
    const req = requests.find((r) => r.id === reqId);
    if (!req || req.status !== 'pending') return;

    setRequests((prev) => prev.map((r) => (r.id === reqId ? { ...r, status: 'approved' } : r)));
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === reqId ? { ...tx, status: 'Approved' } : tx))
    );

    if (req.type === 'deposit') {
      setWalletBalance((prev) => Number((prev + req.amount).toFixed(2)));
      setHasDeposited(true);
      showToast(`Approved deposit RM ${req.amount.toFixed(2)}!`);
    } else {
      showToast(`Approved withdrawal RM ${req.amount.toFixed(2)}.`);
    }
  };

  const handleRejectRequest = (reqId: string) => {
    const req = requests.find((r) => r.id === reqId);
    if (!req || req.status !== 'pending') return;

    setRequests((prev) => prev.map((r) => (r.id === reqId ? { ...r, status: 'rejected' } : r)));
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === reqId ? { ...tx, status: 'Rejected' } : tx))
    );

    if (req.type === 'withdraw') {
      setWalletBalance((prev) => Number((prev + req.amount).toFixed(2)));
    }
    showToast(`Rejected ${req.type} request RM ${req.amount.toFixed(2)}.`);
  };

  const handleAdminCreditDebit = (amount: number, mode: 'credit' | 'debit') => {
    if (amount <= 0) {
      showToast('Enter a valid amount above 0.');
      return;
    }
    if (mode === 'credit') {
      setWalletBalance((prev) => Number((prev + amount).toFixed(2)));
      setHasDeposited(true);
      setTransactions((prev) => [
        {
          id: `ADM-${Date.now()}`,
          type: 'Admin Credit',
          amount,
          method: 'Admin Manual Credit',
          date: 'Admin',
          status: 'Approved'
        },
        ...prev
      ]);
      showToast(`Credited RM ${amount.toFixed(2)} to user wallet.`);
    } else {
      setWalletBalance((prev) => Number(Math.max(0, prev - amount).toFixed(2)));
      setTransactions((prev) => [
        {
          id: `ADM-${Date.now()}`,
          type: 'Admin Debit',
          amount,
          method: 'Admin Manual Debit',
          date: 'Admin',
          status: 'Approved'
        },
        ...prev
      ]);
      showToast(`Debited RM ${amount.toFixed(2)} from user wallet.`);
    }
  };

  const handleAdminAssignPlan = (planId: string | null) => {
    setActivePlanId(planId);
    setFeedingRoundsDone(0);
    if (planId) {
      const target = tiers.find((t) => t.id === planId);
      setHasDeposited(true);
      if (target && livestockValue === 0) {
        setLivestockValue(target.minAmount);
      }
      showToast(`Assigned ${target?.name || 'plan'} (${target?.maxRounds || 0} tasks/day) to user.`);
    } else {
      showToast('Revoked user active plan.');
    }
  };

  const handleAdminResetUserToZero = () => {
    setWalletBalance(0);
    setLivestockValue(0);
    setTotalEarnings(0);
    setTodayTaskIncome(0);
    setHasDeposited(false);
    setActivePlanId(null);
    setFeedingRoundsDone(0);
    setWorkRecords([]);
    setTransactions([]);
    setRequests([]);
    setEarningsClaimedToday(false);
    setCheckedInToday(false);
    setCheckInStreak(0);
    setRanchTasks(DEFAULT_RANCH_TASKS);
    showToast('User account reset to RM 0.00 (No Deposit / Locked).');
  };

  const handleAdminResetDailyProgress = () => {
    setFeedingRoundsDone(0);
    setEarningsClaimedToday(false);
    setCheckedInToday(false);
    setTodayTaskIncome(0);
    setRanchTasks((prev) =>
      prev.map((t) => (t.status === 'completed' ? { ...t, status: 'ready' } : t))
    );
    showToast('Reset daily feeding rounds & Working Hall task progress.');
  };

  const handleResetAllDefaults = () => {
    setSiteConfig(DEFAULT_SITE_CONFIG);
    setGateways(DEFAULT_GATEWAYS);
    setTiers(DEFAULT_TIERS);
    setRanchTasks(DEFAULT_RANCH_TASKS);
    showToast('All CMS text, gateways, plans, and tasks reset to defaults.');
  };

  const exitAdminUrl = () => {
    if (typeof window !== 'undefined' && isAdminDomainRoute()) {
      window.history.replaceState(null, '', '/');
    }
  };

  const handleUnlockAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    const emailMatches =
      adminEmailInput.trim().toLowerCase() === siteConfig.adminEmail.trim().toLowerCase();
    const passMatches = adminPasscodeInput.trim() === siteConfig.adminPasscode;

    if (emailMatches && passMatches) {
      setAdminOpen(true);
      setShowAdminLoginModal(false);
      setAdminEmailInput('');
      setAdminPasscodeInput('');
      setAdminLoginError('');
    } else {
      setAdminLoginError('Invalid admin email or password.');
    }
  };

  const visibleRanchTasks = ranchTasks.filter((t) => t.enabled);
  const completedRanchCount =
    visibleRanchTasks.filter((t) => t.status === 'completed').length +
    (maxFeedingRounds > 0 && feedingRoundsDone >= maxFeedingRounds ? 1 : 0);
  const totalProgressGoal = Math.max(1, visibleRanchTasks.length + 1);
  const progressPercent = Math.min(100, Math.round((completedRanchCount / totalProgressGoal) * 100));

  const adminAuthModal = showAdminLoginModal && (
    <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-[60] flex items-center justify-center p-4">
      <form
        onSubmit={handleUnlockAdmin}
        className="bg-white w-full max-w-[360px] rounded-3xl p-5 space-y-4 shadow-2xl border border-[#cde0d1]"
      >
        <div className="flex items-center justify-between border-b border-[#e4ece6] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#14532d]" />
            <h3 className="text-sm font-extrabold text-[#132a1c]">Admin Domain Login (/admin)</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowAdminLoginModal(false);
              setAdminLoginError('');
              exitAdminUrl();
            }}
            className="w-8 h-8 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5 text-xs">
          <div>
            <label className="font-bold text-[#3f5949] block mb-1">Admin Email</label>
            <input
              type="email"
              value={adminEmailInput}
              onChange={(e) => {
                setAdminEmailInput(e.target.value);
                setAdminLoginError('');
              }}
              placeholder={siteConfig.adminEmail}
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] text-xs font-bold outline-none focus:border-[#16a34a]"
            />
          </div>

          <div>
            <label className="font-bold text-[#3f5949] block mb-1">
              Admin Password / Passcode
            </label>
            <div className="relative flex items-center">
              <input
                type={showLoginPass ? 'text' : 'password'}
                value={adminPasscodeInput}
                onChange={(e) => {
                  setAdminPasscodeInput(e.target.value);
                  setAdminLoginError('');
                }}
                placeholder="••••"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-mono text-sm font-bold outline-none focus:border-[#16a34a]"
              />
              <button
                type="button"
                onClick={() => setShowLoginPass((prev) => !prev)}
                aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                className="absolute right-3 text-[#5c7264] hover:text-[#14532d]"
              >
                {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {adminLoginError && (
            <p className="text-[11px] font-bold text-[#b91c1c]">{adminLoginError}</p>
          )}
        </div>

        <button
          type="submit"
          className="w-full bg-[#14532d] hover:bg-[#166534] border-b-[3px] border-[#052e16] active:border-b active:translate-y-[1px] text-white font-extrabold text-xs py-3 rounded-xl transition-all"
        >
          Unlock Admin Control Center
        </button>
      </form>
    </div>
  );

  if (adminOpen) {
    return (
      <>
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[450px] z-[70] bg-[#14532d] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 border border-emerald-400/30">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <p className="text-xs font-semibold leading-snug">{toast}</p>
          </div>
        )}
        <AdminPanel
          siteConfig={siteConfig}
          setSiteConfig={setSiteConfig}
          gateways={gateways}
          setGateways={setGateways}
          tiers={tiers}
          setTiers={setTiers}
          ranchTasks={ranchTasks}
          setRanchTasks={setRanchTasks}
          requests={requests}
          onApproveRequest={handleApproveRequest}
          onRejectRequest={handleRejectRequest}
          walletBalance={walletBalance}
          livestockValue={livestockValue}
          totalEarnings={totalEarnings}
          hasDeposited={hasDeposited}
          activePlanId={activePlanId}
          feedingRoundsDone={feedingRoundsDone}
          transactions={transactions}
          supportMessages={supportMessages}
          onAdminSendSupportReply={handleAdminSendSupportReply}
          onMarkSupportReadByAdmin={handleMarkSupportReadByAdmin}
          onClearSupportChat={handleClearSupportChat}
          onAdminCreditDebit={handleAdminCreditDebit}
          onAdminAssignPlan={handleAdminAssignPlan}
          onAdminResetUserToZero={handleAdminResetUserToZero}
          onAdminResetDailyProgress={handleAdminResetDailyProgress}
          onResetAllDefaults={handleResetAllDefaults}
          onClose={() => {
            setAdminOpen(false);
            exitAdminUrl();
          }}
          showToast={showToast}
        />
      </>
    );
  }

  if (siteConfig.maintenanceMode) {
    return (
      <div className="min-h-screen bg-[#eef3ec] flex items-center justify-center p-4 text-[#132a1c]">
        {adminAuthModal}
        <div className="bg-white border border-[#cde0d1] rounded-3xl p-6 max-w-[380px] w-full text-center space-y-4 shadow-md">
          <img
            src={LOGOS.darkGreenGold}
            alt={siteConfig.brandName}
            className="w-16 h-16 rounded-full mx-auto object-cover border-2 border-[#16a34a]"
          />
          <div className="space-y-1.5">
            <h1 className="text-base font-extrabold text-[#14532d]">{siteConfig.brandName}</h1>
            <p className="text-xs text-[#4b6355] leading-relaxed">{siteConfig.maintenanceMessage}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowAdminLoginModal(true)}
            className="px-4 py-2 rounded-xl bg-[#edf6ef] border border-[#cde0d1] text-[#14532d] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Admin Login</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#eef3ec] text-[#132a1c] flex justify-center">
      {adminAuthModal}
      {/* Clean Responsive Web App Shell (No fake phone frame or 9:41 bar) */}
      <div className="w-full max-w-[480px] md:max-w-[540px] min-h-screen bg-[#f7f9f5] sm:border-x sm:border-[#dce6de] sm:shadow-sm flex flex-col relative">

        {/* Toast Feedback */}
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[450px] z-50 bg-[#14532d] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 border border-emerald-400/30">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <p className="text-xs font-semibold leading-snug">{toast}</p>
          </div>
        )}

        {/* PWA Offline Indicator */}
        {!isOnline && (
          <div className="bg-[#f59e0b] text-white px-3.5 py-2 text-[11px] font-extrabold flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>Offline Mode — Viewing cached RGF Royal Goat Farm data</span>
          </div>
        )}

        {/* ==================== MAIN WEB CONTENT ==================== */}
        <div className="flex-1 pb-24">

          {/* ---------------------------------------------------------------
              SCREEN 1: HOME & SERVICES (ROYAL GOAT FARM)
             --------------------------------------------------------------- */}
          {screen === 'home' && (
            <div className="space-y-3 pb-4">
              {/* Top Brand Header with RGF Royal Goat Farm Logo */}
              <header className="px-4 py-2.5 flex items-center justify-between bg-white/95 backdrop-blur-xs border-b border-[#e4ece6] sticky top-0 z-20">
                <div className="flex items-center gap-2.5">
                  <div className="w-12 h-12 rounded-full border-2 border-[#15803d] bg-[#f7f9f5] overflow-hidden shadow-xs shrink-0">
                    <img
                      src={LOGOS.darkGreenGold}
                      alt="RGF Royal Goat Farm Logo"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h1 className="text-[15px] font-extrabold tracking-tight text-[#14532d] leading-none">
                      {siteConfig.brandName}
                    </h1>
                    <p className="text-[10.5px] text-[#4b6355] font-semibold mt-0.5">
                      {siteConfig.tagline}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigateTo('profile')}
                    aria-label="Open Profile"
                    className="w-9 h-9 rounded-full bg-[#e4ece6] border border-[#c6d7cb] flex items-center justify-center text-[#14532d] font-bold text-xs hover:bg-[#d6e4da] transition"
                  >
                    <User className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setActiveModal('notifications')}
                    aria-label="Notifications"
                    className="w-9 h-9 rounded-full bg-white border border-[#dce6de] flex items-center justify-center text-[#132a1c] hover:bg-[#edf3ee] transition relative"
                  >
                    <Bell className="w-4 h-4" />
                    <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-red-500" />
                  </button>
                </div>
              </header>

              {/* Live Ticker Bar */}
              <div className="mx-3.5 bg-[#edf4ee] border border-[#d6e5d9] rounded-xl px-3 py-2 flex items-start gap-2">
                <span className="mt-1 w-2 h-2 rounded-full bg-red-500 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#132a1c] leading-tight">
                    {siteConfig.tickerTitle}
                  </p>
                  <p className="text-[10.5px] text-[#4b6355] truncate mt-0.5">
                    {siteConfig.tickerSubtitle}
                  </p>
                </div>
              </div>

              {/* Hero Banner Card with Goat Farm Logo Scene */}
              <div className="mx-3.5 relative rounded-2xl overflow-hidden border border-[#cde0d1] border-b-[3px] bg-white shadow-sm min-h-[168px] flex items-stretch">
                <div className="absolute inset-0 bg-[#e8f5e9]">
                  <img
                    src={LOGOS.goatFarmWide}
                    alt="Royal Goat Farm Pasture"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-right animate-float-gentle"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#f4faf5] via-[#f4faf5]/94 to-transparent w-[68%]" />
                </div>

                <div className="relative z-10 p-4 flex flex-col justify-between w-[63%]">
                  <div>
                    <h2 className="text-[17px] font-extrabold text-[#14532d] leading-[1.18] tracking-tight">
                      {siteConfig.heroTitle}
                    </h2>
                    <p className="text-[11px] text-[#3f5949] font-medium mt-1.5 leading-snug">
                      {siteConfig.heroSubtitle}
                    </p>
                  </div>
                  <div className="mt-3">
                    <button
                      onClick={() => {
                        setIncomeTab('dairy');
                        navigateTo('ranch');
                      }}
                      className="relative overflow-hidden bg-[#16a34a] hover:bg-[#15803d] border-b-[3px] border-[#14532d] active:border-b-0 active:translate-y-[2px] text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-sm transition-all inline-flex items-center gap-1.5"
                    >
                      <span className="absolute inset-y-0 w-10 bg-white/25 animate-shine-sweep pointer-events-none" />
                      <span className="relative">{siteConfig.heroButtonText}</span>
                      <ArrowRight className="w-3.5 h-3.5 relative" />
                    </button>
                    <p className="text-[10.5px] font-semibold text-[#14532d] mt-2">
                      {siteConfig.heroStatusText}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2D Tactile Total Livestock Value & Daily Tasks Cards */}
              <div className="mx-3.5 grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => navigateTo('ranch')}
                  className="relative overflow-hidden bg-gradient-to-b from-white to-[#f4fbf6] border border-[#c5e2cb] border-b-[4px] hover:border-[#16a34a] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl p-3 flex items-center gap-2.5 text-left shadow-xs transition-all duration-150 group"
                >
                  <span className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <StatVault2DIcon className="w-12 h-12" />
                  </span>
                  <div className="min-w-0">
                    <span className="text-[10px] text-[#4b6355] font-bold block truncate">
                      Total Goat Assets
                    </span>
                    <span className="text-[14.5px] font-extrabold text-[#132a1c] tabular-nums block mt-0.5 truncate">
                      RM {livestockValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </button>

                <button
                  onClick={() => navigateTo('tasks')}
                  className="relative overflow-hidden bg-gradient-to-b from-white to-[#f4fbf6] border border-[#c5e2cb] border-b-[4px] hover:border-[#16a34a] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl p-3 flex items-center gap-2.5 text-left shadow-xs transition-all duration-150 group"
                >
                  <span className="shrink-0 transition-transform duration-200 group-hover:scale-105">
                    <StatClipboard2DIcon active={canProcessPlanWork} className="w-12 h-12" />
                  </span>
                  <div className="min-w-0">
                    <span className="text-[10px] text-[#4b6355] font-bold block truncate">
                      Daily Goat Tasks
                    </span>
                    <span
                      className={`text-[13.5px] font-extrabold tabular-nums block mt-0.5 truncate ${
                        canProcessPlanWork ? 'text-[#14532d]' : 'text-[#b45309]'
                      }`}
                    >
                      {canProcessPlanWork
                        ? `${feedingRoundsDone} / ${maxFeedingRounds} Complete`
                        : 'Plan Required'}
                    </span>
                  </div>
                </button>
              </div>

              {/* 6 Quick Action Cards (3x2 Animated 2D Grid) */}
              <div className="mx-3.5 grid grid-cols-3 gap-2.5">
                <button
                  onClick={() => setActiveModal('checkin')}
                  className="relative overflow-hidden bg-gradient-to-b from-white to-[#f6fbf7] border border-[#cde0d1] border-b-[3px] hover:border-[#16a34a] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-2.5 px-2 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <span className="h-[72px] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <QuickActionIcon type="checkin" />
                  </span>
                  <span className="text-[11.5px] font-extrabold text-[#132a1c] mt-1 leading-tight">
                    Daily Check-In
                  </span>
                  <span className="text-[9.5px] text-[#5c7264] mt-0.5 leading-tight">
                    Subsidy &amp; Feed Check
                  </span>
                </button>

                <button
                  onClick={() => setActiveModal('event')}
                  className="relative overflow-hidden bg-white border border-[#cde0d1] border-b-[3px] hover:border-[#eab308] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-2.5 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <div className="relative w-full h-[72px] flex items-center justify-center overflow-hidden animate-float-gentle group-hover:scale-105 transition-transform">
                    <img
                      src={LOGOS.brightCrownCrest}
                      alt="Event Zone Royal Goat Farm"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain scale-[1.16]"
                    />
                    <span className="absolute inset-y-0 w-8 bg-white/35 animate-shine-sweep pointer-events-none" />
                  </div>
                  <span className="text-[11.5px] font-extrabold text-[#132a1c] mt-1 leading-tight">
                    Event Zone
                  </span>
                  <span className="text-[9.5px] text-[#5c7264] mt-0.5 leading-tight">
                    Royal Goat Auctions
                  </span>
                </button>

                <button
                  onClick={() => setActiveModal('about')}
                  className="relative overflow-hidden bg-white border border-[#cde0d1] border-b-[3px] hover:border-[#16a34a] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-2.5 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <div className="relative w-full h-[72px] flex items-center justify-center overflow-hidden animate-float-gentle group-hover:scale-105 transition-transform">
                    <img
                      src={LOGOS.darkGreenGold}
                      alt="RGF About Us"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain scale-[1.14]"
                    />
                    <span className="absolute inset-y-0 w-8 bg-white/30 animate-shine-sweep pointer-events-none" />
                  </div>
                  <span className="text-[11.5px] font-extrabold text-[#132a1c] mt-1 leading-tight">
                    About Us
                  </span>
                  <span className="text-[9.5px] text-[#5c7264] mt-0.5 leading-tight">
                    RGF Heritage &amp; Licence
                  </span>
                </button>

                <button
                  onClick={() => setActiveModal('referral')}
                  className="relative overflow-hidden bg-gradient-to-b from-white to-[#f6fbf7] border border-[#cde0d1] border-b-[3px] hover:border-[#16a34a] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-3 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <span className="transition-transform duration-200 group-hover:scale-105">
                    <QuickActionIcon type="team" />
                  </span>
                  <span className="text-[11.5px] font-extrabold text-[#132a1c] mt-1.5 leading-tight">
                    Team &amp; Referral
                  </span>
                  <span className="text-[9.5px] text-[#5c7264] mt-0.5 leading-tight">
                    Referral &amp; Reward
                  </span>
                </button>

                <button
                  onClick={handleDownloadAppClick}
                  className="relative overflow-hidden bg-gradient-to-b from-white to-[#f6fbf7] border border-[#cde0d1] border-b-[3px] hover:border-[#16a34a] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-3 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <span className="transition-transform duration-200 group-hover:scale-105">
                    <QuickActionIcon type="download" />
                  </span>
                  <span className="text-[11.5px] font-extrabold text-[#132a1c] mt-1.5 leading-tight">
                    Download App
                  </span>
                  <span className="text-[9.5px] text-[#5c7264] mt-0.5 leading-tight">
                    {isInstalled ? 'PWA Installed ✓' : 'Install RGF PWA'}
                  </span>
                </button>

                <button
                  onClick={() => {
                    handleMarkSupportReadByUser();
                    setActiveModal('help');
                  }}
                  className="relative overflow-hidden bg-gradient-to-b from-white to-[#f6fbf7] border border-[#cde0d1] border-b-[3px] hover:border-[#16a34a] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-3 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  {supportMessages.filter((m) => m.sender === 'admin' && !m.readByUser).length > 0 && (
                    <span className="absolute top-2 right-2 bg-[#ef4444] text-white text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                      {supportMessages.filter((m) => m.sender === 'admin' && !m.readByUser).length}
                    </span>
                  )}
                  <span className="transition-transform duration-200 group-hover:scale-105">
                    <QuickActionIcon type="help" />
                  </span>
                  <span className="text-[11.5px] font-extrabold text-[#132a1c] mt-1.5 leading-tight">
                    Help Center
                  </span>
                  <span className="text-[9.5px] text-[#5c7264] mt-0.5 leading-tight">
                    24/7 Live Support
                  </span>
                </button>
              </div>

              {/* Explore Working Hall 2D Animated Banner -> Opens Income (Working Hall) */}
              <div
                onClick={() => navigateTo('income')}
                className="mx-3.5 bg-gradient-to-r from-white to-[#f2faf4] border border-[#cde0d1] border-b-[3px] hover:border-[#16a34a] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl overflow-hidden shadow-xs cursor-pointer transition-all duration-200 relative flex items-center min-h-[116px] group"
              >
                <div className="p-3.5 w-[55%] relative z-10">
                  <h3 className="text-[13.5px] font-extrabold text-[#132a1c]">
                    Explore Working Hall
                  </h3>
                  <p className="text-[10.5px] text-[#5c7264] mt-0.5">
                    Complete 2D Ranch Tasks &amp; Daily Yields
                  </p>
                  <div className="mt-2.5 inline-flex items-center gap-1 border border-[#9dc4a8] border-b-2 bg-[#f7faf7] group-hover:bg-[#14532d] group-hover:text-white group-hover:border-[#14532d] text-[#14532d] font-extrabold text-[10px] px-2.5 py-1.5 rounded-lg transition">
                    <span>EXPLORE WORKING HALL</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </div>
                <div className="w-[45%] h-[116px] shrink-0 bg-[#dcfce7] flex items-center justify-center relative overflow-hidden">
                  <WorkingHallIsometricIllustration className="w-full h-full group-hover:scale-105 transition-transform duration-300" />
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              SCREEN 2: DAILY TASK - FEEDING WORK (SUAPAN / FEED)
             --------------------------------------------------------------- */}
          {screen === 'tasks' && (
            <div className="space-y-4 pb-6">
              {/* Sub-header */}
              <div className="px-4 py-3 bg-white border-b border-[#e4ece6] flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => navigateTo('home')}
                    aria-label="Back to Home"
                    className="w-9 h-9 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#132a1c] transition"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h2 className="text-[15px] font-extrabold text-[#132a1c] leading-tight">
                      Goat Feeding Work • Suapan
                    </h2>
                    <p className="text-[11px] text-[#5c7264]">
                      Feed Royal Goat Farm units to earn daily returns
                    </p>
                  </div>
                </div>
                <img
                  src={LOGOS.cleanSeal}
                  alt="RGF"
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full border border-[#dce6de] object-cover"
                />
              </div>

              <div className="px-4 space-y-4">
                {!canProcessPlanWork && (
                  <div className="bg-[#fffbeb] border border-[#fde68a] rounded-2xl p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Lock className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#92400e]">
                          {!hasDeposited
                            ? 'Deposit Required to Unlock Feeding Bonus'
                            : 'Activate a Ranch Plan to Unlock Feeding Bonus'}
                        </p>
                        <p className="text-[11px] text-[#78350f] mt-0.5 leading-snug">
                          {!hasDeposited
                            ? 'Without a verified deposit and active plan, task bonus processing is locked.'
                            : 'Choose and activate an investment plan on Ranch to earn feeding rewards.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => (!hasDeposited ? openDepositFlow(siteConfig.minDeposit) : navigateTo('ranch'))}
                      className="px-3 py-2 rounded-xl bg-[#b45309] text-white text-[11px] font-extrabold shrink-0"
                    >
                      {!hasDeposited ? 'Deposit' : 'Select Plan'}
                    </button>
                  </div>
                )}

                {/* Feeding Task Main Card with Animated Real Goat Herd Showcase */}
                <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl overflow-hidden shadow-xs">
                  <RealGoatHerdShowcase
                    activePlanName={activePlanName}
                    stockLabel={activeStockText}
                    feedingRoundsDone={Math.min(feedingRoundsDone, maxFeedingRounds)}
                    maxFeedingRounds={maxFeedingRounds}
                    canProcessPlanWork={canProcessPlanWork}
                    activeTaskReward={activeTaskReward}
                  />
                  <div className="p-4 space-y-3 text-center">
                    <div className="flex items-center justify-between gap-2 text-left bg-[#f4faf5] border border-[#cde0d1] rounded-xl px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-[12px] font-extrabold text-[#132a1c] truncate">
                          {canProcessPlanWork ? activePlanName : 'Feed Royal Goat Herd (Boer & Saanen)'}
                        </p>
                        <p className="text-[10.5px] text-[#4b6355] font-semibold tabular-nums">
                          {canProcessPlanWork
                            ? `Daily Limit: ${maxFeedingRounds} Tasks • RM ${activeTaskReward.toFixed(2)} / task (RM ${(maxFeedingRounds * activeTaskReward).toFixed(2)}/day)`
                            : 'Locked: Deposit & activate an RGF plan to unlock daily tasks'}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#dcfce7] text-[#14532d] text-[11px] font-extrabold tabular-nums shrink-0">
                        {Math.min(feedingRoundsDone, maxFeedingRounds)}/{maxFeedingRounds}
                      </span>
                    </div>

                    <button
                      onClick={handleStartFeedingWork}
                      disabled={canProcessPlanWork && feedingRoundsDone >= maxFeedingRounds}
                      className={`relative overflow-hidden w-full font-extrabold text-[13px] py-3.5 rounded-xl border-b-[4px] active:border-b active:translate-y-[2px] shadow-sm transition-all flex items-center justify-center gap-2 ${
                        !canProcessPlanWork
                          ? 'bg-[#fef3c7] border border-[#f59e0b] border-b-[#d97706] text-[#92400e] hover:bg-[#fde68a]'
                          : feedingRoundsDone >= maxFeedingRounds
                          ? 'bg-[#dce6de] border-[#9fb5a5] text-[#4b6355] cursor-default'
                          : 'bg-[#16a34a] hover:bg-[#15803d] border-[#14532d] text-white'
                      }`}
                    >
                      {canProcessPlanWork && feedingRoundsDone < maxFeedingRounds && (
                        <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
                      )}
                      {!canProcessPlanWork ? (
                        <>
                          <Lock className="w-4 h-4 relative" />
                          <span className="relative">{!hasDeposited ? 'Deposit Now to Unlock' : 'Activate Plan to Start'}</span>
                        </>
                      ) : feedingRoundsDone >= maxFeedingRounds ? (
                        <>
                          <Check className="w-4 h-4 relative" />
                          <span className="relative">
                            All {maxFeedingRounds} Daily Tasks Completed Today ✓
                          </span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4 relative" />
                          <span className="relative">
                            Start Task #{feedingRoundsDone + 1} of {maxFeedingRounds} (+RM {activeTaskReward.toFixed(2)})
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Plan-Based Daily Task Queue (Exact Number of Tasks Admin Set for Active Plan) */}
                {canProcessPlanWork && maxFeedingRounds > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[13px] font-extrabold text-[#132a1c]">
                        Today&apos;s Plan Task Schedule ({Math.min(feedingRoundsDone, maxFeedingRounds)} / {maxFeedingRounds})
                      </h3>
                      <span className="text-[10.5px] font-bold text-[#15803d] tabular-nums">
                        Earned: RM {todayTaskIncome.toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {Array.from({ length: maxFeedingRounds }).map((_, idx) => {
                        const taskNum = idx + 1;
                        const isDone = idx < feedingRoundsDone;
                        const isCurrent = idx === feedingRoundsDone;
                        const paddockImgs = [
                          LOGOS.goatFarmWide,
                          LOGOS.rgfSilhouettes,
                          LOGOS.emeraldMeadowCrest,
                          LOGOS.sunsetBarnCrest,
                          LOGOS.goldLaurelBadge
                        ];
                        const thumb = paddockImgs[idx % paddockImgs.length];
                        return (
                          <div
                            key={`plan-task-${taskNum}`}
                            className={`rounded-2xl p-2.5 border border-b-[3px] flex items-center justify-between gap-2.5 transition-all ${
                              isDone
                                ? 'bg-[#edf9f0] border-[#86efac]'
                                : isCurrent
                                ? 'bg-white border-[#16a34a] ring-1 ring-[#16a34a]/25 shadow-xs'
                                : 'bg-white/75 border-[#dce6de] opacity-80'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-11 h-11 rounded-xl overflow-hidden border border-[#cde0d1] shrink-0 bg-[#f7faf7]">
                                <img
                                  src={thumb}
                                  alt={`Task ${taskNum}`}
                                  referrerPolicy="no-referrer"
                                  className={`w-full h-full object-cover ${isCurrent ? 'animate-herd-breath' : ''}`}
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-[12px] font-extrabold text-[#132a1c] truncate">
                                  Goat Feeding Task #{taskNum}
                                </p>
                                <p className="text-[10.5px] font-bold text-[#15803d] tabular-nums">
                                  Reward: +RM {activeTaskReward.toFixed(2)} to Wallet
                                </p>
                              </div>
                            </div>

                            {isDone ? (
                              <span className="px-2.5 py-1 rounded-lg bg-[#16a34a] text-white text-[10.5px] font-extrabold inline-flex items-center gap-1 shrink-0">
                                Completed <Check className="w-3 h-3" />
                              </span>
                            ) : isCurrent ? (
                              <button
                                type="button"
                                onClick={handleStartFeedingWork}
                                className="px-3 py-1.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] border-b-2 border-[#052e16] active:translate-y-[1px] text-white text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 shadow-2xs"
                              >
                                Process <ArrowRight className="w-3 h-3" />
                              </button>
                            ) : (
                              <span className="px-2.5 py-1 rounded-lg bg-[#edf2ee] text-[#64796c] text-[10.5px] font-bold shrink-0">
                                Queued
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Record / Rekod */}
                <div className="space-y-2.5">
                  <h3 className="text-[13px] font-extrabold text-[#132a1c]">
                    Record / Rekod
                  </h3>

                  {workRecords.length === 0 ? (
                    <div className="bg-white border border-[#dce6de] rounded-xl px-4 py-4 text-center text-xs text-[#5c7264]">
                      No feeding records yet. Activate a plan and start your daily rounds.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {workRecords.map((rec) => (
                        <div
                          key={rec.id}
                          className="bg-white border border-[#dce6de] rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-2xs"
                        >
                          <div>
                            <p className="text-[12.5px] font-bold text-[#132a1c] tabular-nums">
                              {rec.timestamp}
                            </p>
                            <p className="text-[11px] text-[#5c7264] mt-0.5 tabular-nums">
                              Earning / Pendapatan: RM {rec.earning.toFixed(2)} ({rec.planName})
                            </p>
                          </div>
                          <span className="text-[11.5px] font-bold text-[#15803d] flex items-center gap-1">
                            {rec.status} <Check className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Daily Work Summary */}
                  <div className="bg-[#eaf4ec] border border-[#cfe3d3] rounded-xl px-4 py-3">
                    <p className="text-[12.5px] font-extrabold text-[#14532d]">
                      Daily Work Summary
                    </p>
                    <p className="text-[11px] text-[#3f5949] mt-0.5 tabular-nums">
                      {Math.min(feedingRoundsDone, maxFeedingRounds)} / {maxFeedingRounds} Plan Tasks Completed Today • Total RM{' '}
                      {todayTaskIncome.toFixed(2)} Earned
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              SCREEN 3: ORDER PROCESSING / TASK PROGRESS (PEMPROSESAN PESANAN)
             --------------------------------------------------------------- */}
          {screen === 'processing' && (
            <div className="space-y-4 pb-6">
              {/* Sub-header */}
              <div className="px-4 py-3 bg-white border-b border-[#e4ece6] flex items-center gap-3 sticky top-0 z-10">
                <button
                  onClick={() => {
                    if (!processingDone) {
                      clearProcessingTimers();
                    }
                    navigateTo('tasks');
                  }}
                  aria-label="Back to Feeding Work"
                  className="w-9 h-9 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#132a1c] transition"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h2 className="text-[15px] font-extrabold text-[#132a1c] leading-tight">
                    Order Processing
                  </h2>
                  <p className="text-[11px] text-[#5c7264]">Pemprosesan Pesanan</p>
                </div>
              </div>

              <div className="px-5 pt-2 space-y-5">
                {!canProcessPlanWork ? (
                  <div className="bg-[#fffbeb] border border-[#fde68a] rounded-2xl p-5 text-center space-y-3">
                    <Lock className="w-8 h-8 text-[#b45309] mx-auto" />
                    <h3 className="text-sm font-extrabold text-[#92400e]">
                      {!hasDeposited ? 'Deposit Required' : 'Active Plan Required'}
                    </h3>
                    <p className="text-xs text-[#78350f]">
                      Order Processing bonus rewards are locked until you deposit and activate an investment plan.
                    </p>
                    <button
                      type="button"
                      onClick={() => (!hasDeposited ? openDepositFlow(siteConfig.minDeposit) : navigateTo('ranch'))}
                      className="w-full bg-[#b45309] text-white font-bold text-xs py-2.5 rounded-xl"
                    >
                      {!hasDeposited ? 'Go to Deposit' : 'Choose a Ranch Plan'}
                    </button>
                  </div>
                ) : (
                  <>
                {/* Circular RGF Crowned Goat Farm Logo + Animated Ring */}
                <div className="flex flex-col items-center">
                  <div className="relative w-32 h-32 flex items-center justify-center">
                    <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r="56" fill="none" stroke="#dce8df" strokeWidth="5" />
                      <circle
                        cx="60"
                        cy="60"
                        r="56"
                        fill="none"
                        stroke="#16a34a"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={352}
                        strokeDashoffset={352 - (352 * (processingDone ? 100 : processingStep * 25)) / 100}
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="w-26 h-26 rounded-full overflow-hidden border-2 border-white shadow-sm bg-[#edf6ef]">
                      <img
                        src={
                          processingDone || processingStep >= 4
                            ? LOGOS.goldLaurelBadge
                            : processingStep === 3
                            ? LOGOS.royalBlueCrest
                            : processingStep === 2
                            ? LOGOS.goatFarmWide
                            : LOGOS.rgfSilhouettes
                        }
                        alt="RGF Royal Goat Farm Processing"
                        referrerPolicy="no-referrer"
                        className={`w-full h-full object-cover object-top transition-all duration-500 ${
                          processingDone ? '' : 'animate-ken-burns'
                        }`}
                      />
                    </div>
                  </div>
                  <h3 className="text-[17px] font-extrabold text-[#132a1c] mt-3">
                    {processingDone ? 'Goat Feeding Task Verified!' : 'Processing Feeding Task...'}
                  </h3>
                </div>

                {/* Vertical 4-Step Progress Timeline with Animated Goat Logos (1 to 4) */}
                <div className="relative space-y-3">
                  <div className="absolute left-[26px] top-6 bottom-6 w-[2px] bg-[#16a34a]/25" />

                  {[
                    { step: 1 as const, title: 'Feed Preparation', sub: 'Kemajuan 25% · Fresh grass & feed mix' },
                    { step: 2 as const, title: 'Royal Goat Feeding', sub: 'Kemajuan 50% · Goats grazing & chewing' },
                    { step: 3 as const, title: 'Health & Milk Log', sub: 'Kemajuan 75% · Dairy & health check' },
                    {
                      step: 4 as const,
                      title: 'Task Verified & Reward Disbursed',
                      sub: `Kemajuan 100% · RM ${activeTaskReward.toFixed(2)} credited`
                    }
                  ].map((item) => {
                    const completed = processingDone || processingStep > item.step;
                    const active = !processingDone && processingStep === item.step;
                    return (
                      <div
                        key={item.step}
                        className={`relative flex items-center justify-between gap-3 rounded-2xl p-2 border transition-all duration-300 ${
                          active
                            ? 'bg-[#edf9f0] border-[#16a34a] shadow-xs scale-[1.01]'
                            : completed
                            ? 'bg-white border-[#cfe3d3]'
                            : 'bg-white/60 border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative z-10 shrink-0">
                            <ProcessStepGoatIcon
                              step={item.step}
                              active={active}
                              completed={completed}
                            />
                            <span
                              className={`absolute -top-1 -left-1 w-5 h-5 rounded-full text-[10px] font-extrabold flex items-center justify-center border border-white shadow-2xs ${
                                completed || active
                                  ? 'bg-[#16a34a] text-white'
                                  : 'bg-[#cbd5e1] text-[#334155]'
                              }`}
                            >
                              {item.step}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[13px] font-bold text-[#132a1c] leading-tight">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#5c7264] mt-0.5 truncate">{item.sub}</p>
                          </div>
                        </div>

                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-all ${
                            completed
                              ? 'bg-[#16a34a] text-white ring-4 ring-[#16a34a]/15'
                              : active
                              ? 'border-2 border-[#16a34a] text-[#16a34a] animate-pulse'
                              : 'border border-[#cbd9cf] text-transparent'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Success / Berjaya Badge + Wallet Credit Box */}
                {processingDone ? (
                  <div className="space-y-3 pt-1">
                    <div className="flex justify-center">
                      <span className="bg-white border border-[#cfe3d3] shadow-sm text-[#14532d] text-xs font-extrabold px-4 py-1.5 rounded-lg">
                        Success / Berjaya
                      </span>
                    </div>

                    <div className="bg-[#eaf4ec] border border-[#cfe3d3] rounded-xl px-4 py-3 flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#14532d] text-white flex items-center justify-center shrink-0">
                        <Wallet className="w-4 h-4" />
                      </div>
                      <p className="text-[12.5px] font-semibold text-[#132a1c]">
                        Earning <strong className="font-extrabold">RM {activeTaskReward.toFixed(2)}</strong> credited to wallet
                      </p>
                    </div>

                    <button
                      onClick={() => navigateTo('tasks')}
                      className="w-full bg-[#14532d] hover:bg-[#166534] border-b-[3px] border-[#052e16] active:border-b active:translate-y-[2px] text-white font-extrabold text-xs py-3 rounded-xl transition-all"
                    >
                      Back to Feeding Work
                    </button>
                  </div>
                ) : (
                  <div className="bg-[#edf4ee] border border-[#dce6de] rounded-xl px-4 py-3 text-center text-xs text-[#4b6355] font-medium">
                    Verifying RGF goat feed intake &amp; dairy telemetry...
                  </div>
                )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              SCREEN 4: INCOME · DAILY GOAT TASKS & WORKING HALL
              (Swapped from Ranch into Income as requested)
             --------------------------------------------------------------- */}
          {screen === 'income' && (
            <div className="space-y-3.5 pb-6">
              {/* Sub-header */}
              <div className="px-4 py-3 bg-white border-b border-[#e4ece6] flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => navigateTo('home')}
                    aria-label="Back to Home"
                    className="w-9 h-9 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#132a1c] transition"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h2 className="text-[15px] font-extrabold text-[#132a1c] leading-tight">
                      Daily Income &amp; Working Hall
                    </h2>
                    <p className="text-[11px] text-[#5c7264]">
                      Complete RGF farm tasks to earn daily yields
                    </p>
                  </div>
                </div>
                <img
                  src={LOGOS.cleanSealAlt}
                  alt="RGF"
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full border border-[#dce6de] object-cover"
                />
              </div>

              <div className="px-4 space-y-3.5">
                {!canProcessPlanWork && (
                  <div className="bg-[#fffbeb] border border-[#fde68a] rounded-2xl p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Lock className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#92400e]">
                          {!hasDeposited
                            ? 'Working Hall Locked — Deposit Required'
                            : 'Working Hall Locked — Activate a Plan'}
                        </p>
                        <p className="text-[11px] text-[#78350f] mt-0.5 leading-snug">
                          {!hasDeposited
                            ? 'Deposit funds and activate an RGF goat plan to process tasks & daily yield.'
                            : 'Activate a plan on Ranch to unlock Working Hall tasks & rewards.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => (!hasDeposited ? openDepositFlow(siteConfig.minDeposit) : navigateTo('ranch'))}
                      className="px-3.5 py-2 rounded-xl bg-[#d97706] hover:bg-[#b45309] border-b-[3px] border-[#78350f] active:border-b active:translate-y-[2px] text-white text-[11px] font-extrabold shrink-0 transition-all"
                    >
                      {!hasDeposited ? 'Deposit' : 'Ranch'}
                    </button>
                  </div>
                )}

                {/* Active Task Duty Progress Card */}
                <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3.5 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[13px] font-extrabold text-[#132a1c]">
                      Active Task Duty • {activePlan ? activePlan.name : 'Plan Required'}
                    </h3>
                  </div>
                  <p className="text-[11px] text-[#5c7264] tabular-nums">
                    Current Task Progress: {completedRanchCount} / {totalProgressGoal} Tasks Done today
                  </p>
                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-2.5 bg-[#e4ece6] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#16a34a] rounded-full transition-all duration-500"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <span className="text-[11.5px] font-extrabold text-[#132a1c] tabular-nums">
                      {progressPercent}%
                    </span>
                  </div>
                </div>

                {/* Live Royal Goat Task Cards */}
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-[13px] font-extrabold text-[#132a1c]">
                      Live Royal Goat Task Cards
                    </h3>
                    <span className="text-[10.5px] text-[#5c7264]">(Daily Work / Task List)</span>
                  </div>

                  <div className="space-y-2.5">
                    {visibleRanchTasks.map((task) => (
                      <div
                        key={task.id}
                        className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3 flex items-center justify-between gap-2.5 shadow-2xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#cfe3d3] bg-[#f7faf7] shrink-0 shadow-2xs">
                            <img
                              src={task.imgSrc}
                              alt={task.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-center animate-herd-breath"
                            />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-[12.5px] font-bold text-[#132a1c] truncate">
                              {task.title}
                            </h4>
                            <p className="text-[10.5px] text-[#5c7264] truncate">({task.unit})</p>
                            <p className="text-[11px] font-bold text-[#15803d] mt-0.5 tabular-nums">
                              Earn RM {task.reward.toFixed(2)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {task.status === 'completed' && (
                            <span className="bg-[#16a34a] text-white text-[10.5px] font-bold px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                              Completed <Check className="w-3 h-3" />
                            </span>
                          )}
                          {task.status === 'ready' && (
                            <button
                              onClick={() => handleRunRanchTask(task.id)}
                              className={`border-b-2 active:translate-y-[1px] text-[10.5px] font-bold px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1 shadow-xs transition ${
                                canProcessPlanWork
                                  ? 'bg-[#ea580c] hover:bg-[#c2410c] border-[#9a3412] text-white'
                                  : 'bg-[#fef3c7] border-[#f59e0b] text-[#92400e]'
                              }`}
                            >
                              {canProcessPlanWork ? (
                                <>
                                  Start Task (0/1) <ArrowRight className="w-3 h-3" />
                                </>
                              ) : (
                                <>
                                  <Lock className="w-3 h-3" /> Plan Lock
                                </>
                              )}
                            </button>
                          )}
                          {task.status === 'locked' && (
                            <span className="bg-[#edf2ee] text-[#64796c] text-[10.5px] font-semibold px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {task.lockText || 'Locked'}
                            </span>
                          )}
                          <ChevronRight className="w-4 h-4 text-[#8ca394]" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Special Interactive Task */}
                <div className="space-y-2">
                  <h3 className="text-[13px] font-extrabold text-[#132a1c]">
                    Special Interactive Task
                  </h3>
                  <div
                    onClick={() => navigateTo('tasks')}
                    className="bg-white border border-[#cde0d1] border-b-[3px] hover:border-[#16a34a] rounded-2xl p-3 flex items-center gap-3 cursor-pointer shadow-xs transition"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-[#e4ece6] bg-[#edf6ef]">
                      <img
                        src={LOGOS.rgfSilhouettes}
                        alt="RGF Royal Goat Unit 24"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-[12.5px] font-extrabold text-[#132a1c] leading-snug">
                        {activePlan ? `${activePlan.name} — Active` : 'Royal Goat Unit — Awaiting Plan'}
                      </h4>
                      <p className="text-[11px] text-[#4b6355] mt-1 tabular-nums">
                        • Daily Earnings: <strong className="text-[#132a1c]">RM {dailyReturnAmount.toFixed(2)}</strong>
                      </p>
                      <p className="text-[11px] text-[#4b6355] tabular-nums">
                        • Feeding Rounds: <strong className="text-[#132a1c]">{feedingRoundsDone} / {maxFeedingRounds}</strong>
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8ca394] shrink-0" />
                  </div>
                </div>

                {/* Bottom Claim CTA */}
                <button
                  onClick={handleClaimTodayRanchEarnings}
                  disabled={earningsClaimedToday}
                  className={`w-full font-bold text-[13px] py-3.5 rounded-xl shadow-sm transition ${
                    !canProcessPlanWork || !activePlan
                      ? 'bg-[#fef3c7] border border-[#f59e0b] text-[#92400e]'
                      : earningsClaimedToday
                      ? 'bg-[#dce6de] text-[#4b6355] cursor-default'
                      : 'bg-[#14532d] hover:bg-[#166534] border-b-[3px] border-[#052e16] active:translate-y-[1px] text-white'
                  }`}
                >
                  {!canProcessPlanWork || !activePlan
                    ? 'Deposit & Activate Plan to Claim Daily Yield'
                    : earningsClaimedToday
                    ? "Today's Task Earnings Claimed ✓"
                    : `Claim Today's Task Earnings (RM ${dailyReturnAmount.toFixed(2)})`}
                </button>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              SCREEN 5: RANCH · ROYAL GOAT INVESTMENT TIERS & HERD PLANS
              (Swapped from Income into Ranch as requested)
             --------------------------------------------------------------- */}
          {screen === 'ranch' && (
            <div className="space-y-3.5 pb-6">
              {/* Sub-header */}
              <div className="px-4 py-3 bg-white border-b border-[#e4ece6] flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => navigateTo(previousScreen === 'ranch' ? 'home' : previousScreen)}
                    aria-label="Back"
                    className="w-9 h-9 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#132a1c] transition"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h2 className="text-[15px] font-extrabold text-[#132a1c] leading-tight">
                      Royal Goat Ranch &amp; Tiers
                    </h2>
                    <p className="text-[11px] text-[#5c7264]">RGF Herd Investment Mode</p>
                  </div>
                </div>
                <img
                  src={LOGOS.darkGreenGold}
                  alt="RGF"
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full border border-[#dce6de] object-cover"
                />
              </div>

              <div className="px-4 space-y-3.5">
                {/* 2D Segmented Toggle: Dairy Goat Plans | Breeding Goat Plans */}
                <div className="bg-[#e3eee5] border border-[#cde0d1] border-b-[3px] p-1 rounded-2xl grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => {
                        setIncomeTab('dairy');
                        const first = tiers.find((t) => t.enabled && t.category === 'dairy');
                        if (first) setSelectedTierId(first.id);
                      }}
                      className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all border-b-[3px] active:border-b active:translate-y-[1px] ${
                        incomeTab === 'dairy'
                          ? 'bg-[#16a34a] border-[#14532d] text-white shadow-xs'
                          : 'bg-white/70 border-[#cde0d1] text-[#3f5949] hover:text-[#132a1c]'
                      }`}
                    >
                      Dairy Goat (দুধের ছাগল)
                    </button>
                    <button
                      onClick={() => {
                        setIncomeTab('breeding');
                        const first = tiers.find((t) => t.enabled && t.category === 'breeding');
                        if (first) setSelectedTierId(first.id);
                      }}
                      className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all border-b-[3px] active:border-b active:translate-y-[1px] ${
                        incomeTab === 'breeding'
                          ? 'bg-[#16a34a] border-[#14532d] text-white shadow-xs'
                          : 'bg-white/70 border-[#cde0d1] text-[#3f5949] hover:text-[#132a1c]'
                      }`}
                    >
                      Breeding Flock (খামার)
                    </button>
                  </div>

                  {/* Active Summary Card */}
                  <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3.5 shadow-xs space-y-1">
                    <p className="text-[12px] text-[#4b6355]">
                      Active: <strong className="text-[#132a1c]">{activePlanName}</strong>
                    </p>
                    <p className="text-[12px] text-[#4b6355]">
                      Active Stock: <strong className="text-[#132a1c]">{activeStockText}</strong>
                    </p>
                    <div className="flex items-center justify-between pt-0.5">
                      <p className="text-[12px] text-[#4b6355] tabular-nums">
                        Daily Return: <strong className="text-[#15803d]">RM {dailyReturnAmount.toFixed(2)}</strong>
                      </p>
                      <p className="text-[11px] text-[#4b6355]">
                        Projected Yield: <strong className="text-[#132a1c]">{siteConfig.projectedYieldLabel}</strong>
                      </p>
                    </div>
                  </div>

                  {/* Tiers List with RGF Goat Logo Badges */}
                  <div className="space-y-3">
                    {visibleTiers.map((tier) => {
                      const isSelected = selectedTier?.id === tier.id;
                    return (
                      <div
                        key={tier.id}
                        onClick={() => setSelectedTierId(tier.id)}
                        className={`relative rounded-2xl p-3.5 border border-b-[3px] transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#ecf7ee] border-[#16a34a] ring-1 ring-[#16a34a]/30 shadow-xs'
                            : 'bg-white border-[#cde0d1] hover:border-[#9dc4a8]'
                        }`}
                      >
                        {tier.featured && (
                          <span className="absolute -top-2.5 right-3 bg-[#ea580c] text-white text-[9.5px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                            Featured
                          </span>
                        )}
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-16 h-16 rounded-2xl overflow-hidden border-2 shrink-0 shadow-2xs bg-[#f7f9f5] ${
                              isSelected ? 'border-[#16a34a]' : 'border-[#cde0d1]'
                            }`}
                          >
                            <img
                              src={tier.logoSrc}
                              alt={tier.name}
                              referrerPolicy="no-referrer"
                              className={`w-full h-full object-cover ${
                                isSelected || tier.featured ? 'animate-herd-breath' : ''
                              }`}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-[13px] font-extrabold text-[#132a1c] leading-tight">
                              {tier.name}
                            </h3>
                            <p className="text-[10.5px] text-[#5c7264] mt-0.5">{tier.subtitle}</p>

                            <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-[#e1ebe3] text-[11px] tabular-nums">
                              <div>
                                <span className="text-[#64796c] block text-[9.5px]">Daily Return</span>
                                <strong className="text-[#132a1c]">{tier.dailyRate.toFixed(2)}%</strong>
                              </div>
                              <div>
                                <span className="text-[#64796c] block text-[9.5px]">Min Invest</span>
                                <strong className="text-[#132a1c]">RM {tier.minAmount.toLocaleString()}</strong>
                              </div>
                              <div>
                                <span className="text-[#64796c] block text-[9.5px]">Duration</span>
                                <strong className="text-[#132a1c]">{tier.durationDays} Days</strong>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] font-bold tabular-nums">
                              <span className="bg-[#edf6ef] text-[#14532d] px-2 py-0.5 rounded-md border border-[#cde0d1]">
                                {tier.maxRounds} Daily Tasks
                              </span>
                              <span className="bg-[#fefce8] text-[#854d0e] px-2 py-0.5 rounded-md border border-[#fde047]">
                                RM {tier.taskReward.toFixed(2)} / Task
                              </span>
                              {tier.bonus && (
                                <span className="text-[#15803d]">{tier.bonus}</span>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-[#7c9485] shrink-0" />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom 2D CTA */}
                <button
                  onClick={() => setActiveModal('confirmInvest')}
                  className="relative overflow-hidden w-full bg-[#16a34a] hover:bg-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white font-extrabold text-[13px] py-3.5 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
                  <span className="relative">Invest in Royal Goats Now</span>
                  <ArrowRight className="w-4 h-4 relative" />
                </button>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              SCREEN 6: WALLET & FINANCES OVERVIEW (MY)
             --------------------------------------------------------------- */}
          {screen === 'profile' && (
            <div className="space-y-3.5 pb-6">
              {/* Sub-header */}
              <div className="px-4 py-3 bg-white border-b border-[#e4ece6] flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => navigateTo('home')}
                    aria-label="Back to Home"
                    className="w-9 h-9 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#132a1c] transition"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div>
                    <h2 className="text-[15px] font-extrabold text-[#132a1c] leading-tight">
                      Wallet &amp; Finances
                    </h2>
                    <p className="text-[11px] text-[#5c7264]">RGF Deposit / Withdraw</p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-[#14532d] bg-[#edf4ee] px-2.5 py-1 rounded-lg">
                  ID: RGF-5647
                </span>
              </div>

              <div className="px-4 space-y-3.5">
                {/* 2D Royal Goat Farm Balance Vault Card */}
                <div className="relative rounded-2xl bg-gradient-to-br from-[#0e4223] via-[#14532d] to-[#082814] border border-[#1f6b3d] border-b-[4px] border-b-[#052e16] text-white p-4 shadow-md overflow-hidden">
                  {/* Subtle 2D Pasture Silhouette Backdrop */}
                  <svg
                    viewBox="0 0 360 110"
                    preserveAspectRatio="none"
                    className="absolute bottom-0 left-0 right-0 w-full h-16 opacity-20 pointer-events-none"
                    aria-hidden="true"
                  >
                    <path d="M0 70 Q90 35 180 65 T360 50 L360 110 L0 110 Z" fill="#4ade80" />
                    <path d="M0 86 Q140 60 280 82 T360 72 L360 110 L0 110 Z" fill="#22c55e" />
                  </svg>

                  <div className="absolute right-3.5 top-3.5 w-14 h-14 rounded-full overflow-hidden border-2 border-amber-300 shadow-md ring-4 ring-white/10">
                    <img
                      src={LOGOS.darkGreenGold}
                      alt="RGF Royal Goat Farm"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <p className="text-[11.5px] text-emerald-100/90 font-semibold relative z-10">
                    Royal Goat Farm Balance
                  </p>
                  <p className="text-[30px] font-extrabold tracking-tight tabular-nums mt-0.5 relative z-10">
                    RM {walletBalance.toFixed(2)}
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 mt-3.5 relative z-10">
                    <button
                      onClick={() => openDepositFlow()}
                      className="py-2.5 rounded-xl text-xs font-extrabold transition-all border-b-[3px] active:border-b active:translate-y-[2px] bg-[#22c55e] border-[#15803d] text-white shadow-sm hover:bg-[#16a34a]"
                    >
                      Deposit
                    </button>
                    <button
                      onClick={openWithdrawFlow}
                      className="py-2.5 rounded-xl text-xs font-extrabold transition-all border-b-[3px] active:border-b active:translate-y-[2px] bg-white/15 border-white/25 text-white hover:bg-white/25"
                    >
                      Withdraw
                    </button>
                  </div>
                </div>

                {/* 2D Tactile 2x2 Earnings Breakdown Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-gradient-to-b from-white to-[#f6fbf7] border border-[#cde0d1] border-b-[3px] rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs">
                    <WalletStat2DIcon kind="earnings" />
                    <div className="min-w-0">
                      <span className="text-[10px] text-[#5c7264] font-bold block truncate">
                        Total Earnings
                      </span>
                      <strong className="text-[14.5px] font-extrabold text-[#132a1c] tabular-nums block mt-0.5 truncate">
                        RM {totalEarnings.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </strong>
                    </div>
                  </div>
                  <div className="bg-gradient-to-b from-white to-[#f6fbf7] border border-[#cde0d1] border-b-[3px] rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs">
                    <WalletStat2DIcon kind="today" />
                    <div className="min-w-0">
                      <span className="text-[10px] text-[#5c7264] font-bold block truncate">
                        Today&apos;s Task Income
                      </span>
                      <strong className="text-[14.5px] font-extrabold text-[#132a1c] tabular-nums block mt-0.5 truncate">
                        RM {todayTaskIncome.toFixed(2)}
                      </strong>
                    </div>
                  </div>
                  <div className="bg-gradient-to-b from-white to-[#f6fbf7] border border-[#cde0d1] border-b-[3px] rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs">
                    <WalletStat2DIcon kind="assets" />
                    <div className="min-w-0">
                      <span className="text-[10px] text-[#5c7264] font-bold block truncate">
                        Total Goat Assets
                      </span>
                      <strong className="text-[14.5px] font-extrabold text-[#132a1c] tabular-nums block mt-0.5 truncate">
                        RM {livestockValue.toFixed(2)}
                      </strong>
                    </div>
                  </div>
                  <div className="bg-gradient-to-b from-white to-[#f6fbf7] border border-[#cde0d1] border-b-[3px] rounded-2xl p-3 flex items-center gap-2.5 shadow-2xs">
                    <WalletStat2DIcon kind="plan" />
                    <div className="min-w-0">
                      <span className="text-[10px] text-[#5c7264] font-bold block truncate">
                        Active Plan Status
                      </span>
                      <strong className="text-[12px] font-extrabold text-[#14532d] block mt-0.5 truncate">
                        {activePlan ? activePlan.name : hasDeposited ? 'Ready to Pick Plan' : 'Deposit Required'}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Recent Wallet Activity */}
                <div className="pt-1 space-y-2">
                  <h4 className="text-[12px] font-extrabold text-[#132a1c]">Recent Activity</h4>
                  {transactions.length === 0 ? (
                    <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl px-3.5 py-3 text-[11px] text-[#5c7264]">
                      No wallet activity yet. Minimum deposit: RM {siteConfig.minDeposit.toFixed(2)}.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {transactions.slice(0, 8).map((tx) => (
                        <div
                          key={tx.id}
                          className="bg-white border border-[#cde0d1] border-b-[2px] rounded-xl px-3 py-2 flex items-center justify-between text-[11px]"
                        >
                          <div className="min-w-0 pr-2">
                            <span className="font-bold text-[#132a1c] block truncate">
                              {tx.type} · {tx.method}
                            </span>
                            <span className="text-[10px] text-[#64796c] block truncate">
                              {tx.date}
                              {tx.status ? ` · ${tx.status}` : ''}
                              {tx.reference ? ` · ${tx.reference}` : ''}
                            </span>
                          </div>
                          <span
                            className={`font-extrabold tabular-nums shrink-0 ${
                              tx.status === 'Pending'
                                ? 'text-[#b45309]'
                                : tx.status === 'Rejected'
                                ? 'text-[#b91c1c]'
                                : tx.type === 'Withdraw' || tx.type === 'Investment' || tx.type === 'Admin Debit'
                                ? 'text-[#b45309]'
                                : 'text-[#15803d]'
                            }`}
                          >
                            {tx.type === 'Withdraw' || tx.type === 'Investment' || tx.type === 'Admin Debit'
                              ? '-'
                              : '+'}
                            RM {tx.amount.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              SCREEN 6B: DEDICATED DEPOSIT & WITHDRAW PAGE WITH TOP SWITCHER
             --------------------------------------------------------------- */}
          {(screen === 'deposit' || screen === 'withdraw') && (() => {
            const isWithdrawPage = screen === 'withdraw';
            const presets = isWithdrawPage ? ['50', '100', '500', '1000'] : ['100', '500', '1000', '2500'];
            return (
              <div className="space-y-3.5 pb-10">
                {/* Sticky Header */}
                <div className="px-4 py-3 bg-white border-b border-[#e4ece6] flex items-center justify-between sticky top-0 z-10">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => navigateTo('profile')}
                      aria-label="Back to Wallet"
                      className="w-9 h-9 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#132a1c] transition"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                      <h2 className="text-[15px] font-extrabold text-[#132a1c] leading-tight">
                        {isWithdrawPage ? 'Withdraw Funds' : 'Deposit Funds'}
                      </h2>
                      <p className="text-[11px] text-[#5c7264]">
                        {isWithdrawPage ? 'Fast Payout to Bank / eWallet' : 'Malaysia Instant QR Deposit'}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#14532d] bg-[#edf4ee] px-2.5 py-1 rounded-lg">
                    ID: RGF-5647
                  </span>
                </div>

                <div className="px-4 space-y-3.5">
                  {/* Top 2D Segmented Switcher: Deposit | Withdraw */}
                  <div className="bg-[#e3eee5] border border-[#cde0d1] border-b-[3px] p-1 rounded-2xl grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => {
                        setWalletMode('recharge');
                        if (!amountInput || parseFloat(amountInput) < siteConfig.minDeposit) {
                          setAmountInput(String(Math.max(siteConfig.minDeposit, 100)));
                        }
                        navigateTo('deposit');
                      }}
                      className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all border-b-[3px] active:border-b active:translate-y-[1px] ${
                        !isWithdrawPage
                          ? 'bg-[#16a34a] border-[#14532d] text-white shadow-xs'
                          : 'bg-white/75 border-[#cde0d1] text-[#3f5949] hover:text-[#132a1c]'
                      }`}
                    >
                      Deposit
                    </button>
                    <button
                      onClick={() => {
                        setWalletMode('withdraw');
                        setAmountInput(String(Math.max(siteConfig.minWithdraw, 50)));
                        navigateTo('withdraw');
                      }}
                      className={`py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all border-b-[3px] active:border-b active:translate-y-[1px] ${
                        isWithdrawPage
                          ? 'bg-[#16a34a] border-[#14532d] text-white shadow-xs'
                          : 'bg-white/75 border-[#cde0d1] text-[#3f5949] hover:text-[#132a1c]'
                      }`}
                    >
                      Withdraw
                    </button>
                  </div>

                  {/* Compact Balance Banner */}
                  <div className="rounded-2xl bg-gradient-to-r from-[#0e4223] to-[#14532d] border border-[#1f6b3d] border-b-[3px] border-b-[#052e16] px-4 py-3 text-white flex items-center justify-between shadow-sm">
                    <div>
                      <span className="text-[10.5px] font-semibold text-emerald-100/90 block">
                        {isWithdrawPage ? 'Withdrawable Balance' : 'Current Wallet Balance'}
                      </span>
                      <strong className="text-[20px] font-extrabold tabular-nums leading-tight">
                        RM {walletBalance.toFixed(2)}
                      </strong>
                    </div>
                    <div className="text-right text-[10.5px] text-emerald-100">
                      <span className="block font-semibold">
                        {isWithdrawPage ? 'Min Withdraw' : 'Min Deposit'}
                      </span>
                      <strong className="text-xs font-extrabold text-amber-300 tabular-nums">
                        RM {(isWithdrawPage ? siteConfig.minWithdraw : siteConfig.minDeposit).toFixed(2)}
                      </strong>
                    </div>
                  </div>

                  {/* 2D Amount Input & Preset Push-Buttons */}
                  <div className="space-y-2.5">
                    <label className="text-[12.5px] font-extrabold text-[#132a1c] block">
                      {isWithdrawPage ? 'Withdraw Amount' : 'Deposit Amount'}
                    </label>
                    <div className="bg-white border-2 border-[#c7dfd0] border-b-[3px] focus-within:border-[#16a34a] rounded-2xl px-3.5 py-2.5 flex items-center gap-2 shadow-2xs transition">
                      <span className="text-sm font-extrabold text-[#14532d] bg-[#edf6ef] px-2 py-0.5 rounded-lg">
                        RM
                      </span>
                      <input
                        type="number"
                        min="1"
                        value={amountInput}
                        onChange={(e) => setAmountInput(e.target.value)}
                        className="w-full text-base font-extrabold text-[#132a1c] bg-transparent outline-none tabular-nums"
                        placeholder="Enter amount"
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {presets.map((preset) => (
                        <button
                          key={preset}
                          onClick={() => setAmountInput(preset)}
                          className={`py-2.5 rounded-xl text-[11px] font-extrabold border border-b-[3px] active:border-b active:translate-y-[2px] transition-all tabular-nums ${
                            amountInput === preset
                              ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                              : 'bg-white border-[#cde0d1] text-[#3f5949] hover:border-[#86efac]'
                          }`}
                        >
                          RM {Number(preset).toLocaleString()}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Withdraw Recipient Details */}
                  {isWithdrawPage && (
                    <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3.5 space-y-2.5 shadow-2xs">
                      <h3 className="text-[12.5px] font-extrabold text-[#132a1c]">
                        Recipient Account Details
                      </h3>
                      <div>
                        <label className="text-[11px] font-bold text-[#4b6355] block mb-1">
                          Account Holder Name
                        </label>
                        <input
                          type="text"
                          value={withdrawAccountName}
                          onChange={(e) => setWithdrawAccountName(e.target.value)}
                          placeholder="e.g. Ahmad Bin Abdullah"
                          className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] text-xs font-bold text-[#132a1c] outline-none bg-[#f9fcf9]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-[#4b6355] block mb-1">
                          Bank Account / Touch &apos;n Go / DuitNow ID
                        </label>
                        <input
                          type="text"
                          value={withdrawAccountNumber}
                          onChange={(e) => setWithdrawAccountNumber(e.target.value)}
                          placeholder="e.g. Maybank 162019482910 or +60123456789"
                          className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] text-xs font-bold text-[#132a1c] outline-none bg-[#f9fcf9]"
                        />
                      </div>
                    </div>
                  )}

                  {/* 2D Malaysia Payment Gateways */}
                  <div className="space-y-2">
                    <h3 className="text-[12.5px] font-extrabold text-[#132a1c]">
                      {isWithdrawPage ? 'Withdraw To Method' : 'Select Malaysia Payment Gateway'}
                    </h3>
                    <div className="space-y-2">
                      {enabledGateways.map((gw) => {
                        const active = activeGateway?.id === gw.id;
                        const iconKind =
                          gw.provider === 'maybank'
                            ? 'card'
                            : gw.provider === 'bank'
                            ? 'wallet'
                            : 'duitnow';
                        return (
                          <button
                            key={gw.id}
                            onClick={() => setSelectedGatewayId(gw.id)}
                            className={`w-full rounded-2xl px-3 py-2.5 border border-b-[3px] active:border-b active:translate-y-[2px] flex items-center justify-between transition-all ${
                              active
                                ? 'bg-[#ecf7ee] border-[#16a34a] shadow-xs'
                                : 'bg-white border-[#cde0d1] hover:border-[#86efac]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {gw.provider === 'duitnow' ? (
                                <div className="w-10 h-10 rounded-xl bg-white border border-[#f9a8d4] border-b-2 overflow-hidden shrink-0 shadow-2xs">
                                  <img
                                    src={LOGOS.duitnowLogo}
                                    alt="DuitNow"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ) : gw.provider === 'tng' ? (
                                <div className="w-10 h-10 rounded-xl bg-white border border-[#93c5fd] border-b-2 overflow-hidden shrink-0 shadow-2xs">
                                  <img
                                    src={LOGOS.tngLogo}
                                    alt="Touch 'n Go eWallet"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              ) : (
                                <Payment2DIcon method={iconKind} />
                              )}
                              <div className="text-left min-w-0">
                                <span className="text-[12.5px] font-extrabold text-[#132a1c] block truncate">
                                  {gw.name}
                                </span>
                                <span className="text-[10px] text-[#5c7264] block truncate">
                                  {gw.subtitle}
                                </span>
                              </div>
                            </div>
                            {active && (
                              <span className="w-6 h-6 rounded-full bg-[#16a34a] border-b-2 border-[#14532d] text-white flex items-center justify-center shadow-2xs shrink-0">
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2D Confirm CTA Button */}
                  <button
                    onClick={() => handleWalletSubmit(isWithdrawPage ? 'withdraw' : 'recharge')}
                    className="relative overflow-hidden w-full bg-[#16a34a] hover:bg-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white font-extrabold text-[13.5px] py-3.5 rounded-2xl shadow-sm transition-all"
                  >
                    <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
                    <span className="relative">
                      {isWithdrawPage ? 'Confirm Withdraw' : 'Proceed to Deposit QR'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* ---------------------------------------------------------------
              SCREEN 7: MALAYSIA PAYMENT GATEWAY PROCESS PAGE (QR + TIMER)
             --------------------------------------------------------------- */}
          {screen === 'payment' && pendingPaymentOrder && (
            <PaymentProcessPage
              orderId={pendingPaymentOrder.orderId}
              amount={pendingPaymentOrder.amount}
              gateways={gateways}
              initialGatewayId={pendingPaymentOrder.gatewayId}
              countdownSeconds={siteConfig.paymentCountdownSeconds}
              paymentNoticeText={siteConfig.paymentNoticeText}
              onBack={() => {
                setPendingPaymentOrder(null);
                navigateTo('deposit');
              }}
              onSubmitPayment={handleCompleteGatewayPayment}
              showToast={showToast}
            />
          )}
        </div>

        {/* ==================== 2D TACTILE BOTTOM NAVIGATION DOCK ==================== */}
        {screen !== 'payment' && screen !== 'deposit' && screen !== 'withdraw' && (
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] md:max-w-[540px] h-[78px] bg-white/95 backdrop-blur-md border-t-2 border-[#c6e0cc] px-2.5 flex items-center justify-around z-30 shadow-[0_-6px_24px_rgba(19,42,28,0.08)]">
          <button
            onClick={() => navigateTo('home')}
            className={`min-w-[58px] min-h-[48px] px-2 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all active:translate-y-[2px] ${
              screen === 'home'
                ? 'bg-[#edf8ef] border border-[#b8dfc0] border-b-[3px] border-b-[#16a34a] text-[#14532d] font-extrabold'
                : 'text-[#64796c] hover:text-[#132a1c] font-semibold'
            }`}
          >
            <BottomNav2DIcon tab="home" active={screen === 'home'} />
            <span className="text-[10px] leading-none whitespace-nowrap">Home</span>
          </button>

          <button
            onClick={() => navigateTo('income')}
            className={`min-w-[58px] min-h-[48px] px-2 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all active:translate-y-[2px] ${
              screen === 'income'
                ? 'bg-[#edf8ef] border border-[#b8dfc0] border-b-[3px] border-b-[#16a34a] text-[#14532d] font-extrabold'
                : 'text-[#64796c] hover:text-[#132a1c] font-semibold'
            }`}
          >
            <BottomNav2DIcon tab="income" active={screen === 'income'} />
            <span className="text-[10px] leading-none whitespace-nowrap">Income</span>
          </button>

          {/* Center Animated 2D Spinning Royal Goat Medallion Button with Daily Task Label */}
          <button
            onClick={() => navigateTo('tasks')}
            aria-label="Daily Task"
            className="flex flex-col items-center justify-center -mt-3.5 group active:translate-y-[2px] transition-transform"
          >
            <div
              className={`w-[58px] h-[58px] rounded-full p-0.5 transition-transform duration-150 group-hover:scale-105 ${
                screen === 'tasks' || screen === 'processing'
                  ? 'drop-shadow-[0_6px_14px_rgba(22,163,74,0.45)]'
                  : 'drop-shadow-[0_5px_12px_rgba(20,83,45,0.3)]'
              }`}
            >
              <DailyTaskGoatMedallion2D active={screen === 'tasks' || screen === 'processing'} />
            </div>
            <span
              className={`text-[10px] leading-none whitespace-nowrap mt-0.5 ${
                screen === 'tasks' || screen === 'processing'
                  ? 'text-[#14532d] font-extrabold'
                  : 'text-[#3f5949] font-extrabold'
              }`}
            >
              Daily Task
            </span>
          </button>

          <button
            onClick={() => navigateTo('ranch')}
            className={`min-w-[58px] min-h-[48px] px-2 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all active:translate-y-[2px] ${
              screen === 'ranch'
                ? 'bg-[#fefce8] border border-[#fde047] border-b-[3px] border-b-[#eab308] text-[#14532d] font-extrabold'
                : 'text-[#64796c] hover:text-[#132a1c] font-semibold'
            }`}
          >
            <BottomNav2DIcon tab="ranch" active={screen === 'ranch'} />
            <span className="text-[10px] leading-none whitespace-nowrap">Ranch</span>
          </button>

          <button
            onClick={() => navigateTo('profile')}
            className={`min-w-[58px] min-h-[48px] px-2 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all active:translate-y-[2px] ${
              screen === 'profile'
                ? 'bg-[#edf8ef] border border-[#b8dfc0] border-b-[3px] border-b-[#16a34a] text-[#14532d] font-extrabold'
                : 'text-[#64796c] hover:text-[#132a1c] font-semibold'
            }`}
          >
            <BottomNav2DIcon tab="my" active={screen === 'profile'} />
            <span className="text-[10px] leading-none whitespace-nowrap">My</span>
          </button>
        </nav>
        )}

        {/* ==================== MODALS ==================== */}

        {/* Daily Check-In Modal */}
        {activeModal === 'checkin' && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full sm:max-w-[360px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#e4ece6] pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#16a34a]" />
                  <h3 className="text-sm font-extrabold text-[#132a1c]">
                    Daily Check-In &amp; Goat Feed Subsidy
                  </h3>
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  className="w-8 h-8 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-[#edf6ef] border border-[#cfe3d3] rounded-2xl p-3.5 text-center">
                <p className="text-xs font-bold text-[#14532d]">
                  Current RGF Streak: {checkInStreak} Days
                </p>
                <p className="text-[11px] text-[#4b6355] mt-1">
                  Check in daily to claim your RM {siteConfig.dailyCheckInBonus.toFixed(2)} goat feed subsidy bonus.
                </p>
              </div>

              {siteConfig.requirePlanForTasks && (!hasDeposited || !activePlan) && (
                <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-3 text-xs text-[#92400e] flex items-start gap-2">
                  <Lock className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Deposit &amp; Active Plan Required</p>
                    <p className="text-[11px] mt-0.5">
                      {!hasDeposited
                        ? 'Make a deposit and activate a Ranch plan to unlock daily subsidy bonuses.'
                        : 'Activate an investment plan on Ranch to unlock daily check-in subsidies.'}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-7 gap-1.5 text-center text-[10px]">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                  const done = day <= checkInStreak;
                  return (
                    <div
                      key={day}
                      className={`py-2 rounded-xl border font-bold ${
                        done
                          ? 'bg-[#16a34a] border-[#16a34a] text-white'
                          : 'bg-[#f7f9f5] border-[#dce6de] text-[#5c7264]'
                      }`}
                    >
                      D{day}
                    </div>
                  );
                })}
              </div>

              {siteConfig.requirePlanForTasks && (!hasDeposited || !activePlan) ? (
                <button
                  onClick={() =>
                    !hasDeposited ? openDepositFlow(siteConfig.minDeposit) : (setActiveModal(null), navigateTo('ranch'))
                  }
                  className="w-full bg-[#b45309] hover:bg-[#92400e] text-white font-bold text-xs py-3 rounded-xl transition"
                >
                  {!hasDeposited ? 'Go to Deposit Now' : 'Select a Ranch Plan'}
                </button>
              ) : (
                <button
                  onClick={handleDailyCheckIn}
                  disabled={checkedInToday}
                  className="w-full bg-[#16a34a] hover:bg-[#15803d] disabled:bg-[#dce6de] disabled:text-[#64796c] text-white font-bold text-xs py-3 rounded-xl transition"
                >
                  {checkedInToday
                    ? 'Checked In Today ✓'
                    : `Claim RM ${siteConfig.dailyCheckInBonus.toFixed(2)} Daily Check-In`}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Event Zone Modal */}
        {activeModal === 'event' && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full sm:max-w-[360px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#e4ece6] pb-3">
                <h3 className="text-sm font-extrabold text-[#132a1c]">
                  Event Zone · Royal Goat Auctions
                </h3>
                <button
                  onClick={() => setActiveModal(null)}
                  className="w-8 h-8 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex justify-center">
                <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-[#eab308]/80 shadow-sm bg-white animate-float-gentle">
                  <img
                    src={LOGOS.brightCrownCrest}
                    alt="RGF Royal Goat Farm Event"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="bg-[#f7f9f5] border border-[#dce6de] rounded-xl p-3">
                  <p className="font-extrabold text-[#14532d]">Q4 Boer &amp; Saanen Goat Auction</p>
                  <p className="text-[11px] text-[#5c7264] mt-1">
                    Tier 2 &amp; Tier 3 partners receive +1.2% extra fresh milk yield bonus this week.
                  </p>
                </div>
                <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-3">
                  <p className="font-extrabold text-[#92400e]">5/5 Goat Feeding Bonus</p>
                  <p className="text-[11px] text-[#78350f] mt-1">
                    Complete all 5 Suapan feeding rounds in Working Hall to unlock RM 21.00 daily payout.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setActiveModal(null);
                  navigateTo('ranch');
                }}
                className="w-full bg-[#14532d] text-white font-bold text-xs py-3 rounded-xl"
              >
                View Eligible Goat Tiers
              </button>
            </div>
          </div>
        )}

        {/* About Us Modal */}
        {activeModal === 'about' && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full sm:max-w-[360px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#e4ece6] pb-3">
                <h3 className="text-sm font-extrabold text-[#132a1c]">About RGF · Royal Goat Farm</h3>
                <button
                  onClick={() => setActiveModal(null)}
                  className="w-8 h-8 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex justify-center gap-3">
                <img
                  src={LOGOS.emeraldCrown}
                  alt="RGF Royal Goat Farm"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-full object-cover border border-[#dce6de]"
                />
                <img
                  src={LOGOS.darkGreenGold}
                  alt="RGF Royal Goat Farm Seal"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-full object-cover border border-[#dce6de]"
                />
              </div>
              <div className="space-y-2.5 text-xs text-[#3f5949] leading-relaxed">
                <p>
                  <strong>RGF · Royal Goat Farm</strong> (Healthy Goat • Fresh Milk • Prosperous Farm) operates sustainable dairy &amp; pedigree goat ranches across verified agricultural estates.
                </p>
                <p>
                  Members participate in daily Suapan feeding verification tasks and co-own healthy goat herds generating transparent daily returns up to 14.5% APY.
                </p>
                <div className="rounded-2xl overflow-hidden border border-[#dce6de] bg-[#f7f9f5] p-1.5">
                  <img
                    src={LOGOS.farmLicenceCert}
                    alt="RGF Royal Goat Farm Operation Licence RGF-2030-001"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto rounded-xl object-contain"
                  />
                  <p className="text-[10px] font-bold text-[#14532d] text-center mt-1.5">
                    Official Farm Operation Licence · No. RGF-2030-001 (Valid 2027–2030)
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[#14532d] font-bold bg-[#edf6ef] p-2.5 rounded-xl">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>24,500+ Active Goats Verified &amp; Insured</span>
                </div>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="w-full bg-[#14532d] text-white font-bold text-xs py-3 rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Team & Referral Modal */}
        {activeModal === 'referral' && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full sm:max-w-[360px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#e4ece6] pb-3">
                <h3 className="text-sm font-extrabold text-[#132a1c]">Team &amp; Referral Rewards</h3>
                <button
                  onClick={() => setActiveModal(null)}
                  className="w-8 h-8 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-[#f7f9f5] border border-[#dce6de] rounded-xl p-3">
                    <span className="text-[10px] text-[#5c7264] block">Team Members</span>
                    <strong className="text-base font-extrabold text-[#132a1c]">18 Active</strong>
                  </div>
                  <div className="bg-[#f7f9f5] border border-[#dce6de] rounded-xl p-3">
                    <span className="text-[10px] text-[#5c7264] block">Team Bonus</span>
                    <strong className="text-base font-extrabold text-[#15803d]">RM 995.83</strong>
                  </div>
                </div>
                <div className="bg-[#edf6ef] border border-[#cfe3d3] rounded-xl p-3 flex items-center justify-between">
                  <span className="font-mono font-bold text-[#14532d]">{siteConfig.referralCode}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(siteConfig.referralCode).catch(() => {});
                      showToast(`Referral code ${siteConfig.referralCode} copied!`);
                    }}
                    className="bg-[#14532d] text-white px-3 py-1.5 rounded-lg font-bold text-[10.5px] inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="w-full bg-[#16a34a] text-white font-bold text-xs py-3 rounded-xl"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* Download App (PWA Installer) Modal */}
        {activeModal === 'download' && (
          <div className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full sm:max-w-[370px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl text-center">
              <div className="flex items-center justify-between border-b border-[#e4ece6] pb-3">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#16a34a]" />
                  <h3 className="text-sm font-extrabold text-[#132a1c]">Install RGF App (PWA)</h3>
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  className="w-8 h-8 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-col items-center py-1">
                <img
                  src="/pwa-192x192.png"
                  alt="RGF App Icon"
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-[#16a34a] shadow-md"
                />
                <p className="text-sm font-extrabold text-[#132a1c] mt-2.5">
                  RGF · Royal Goat Farm App
                </p>
                <p className="text-xs text-[#5c7264] mt-1 leading-snug">
                  Install directly to your Home Screen as a standalone PWA app for fast DuitNow deposits, daily goat tasks, and offline access.
                </p>
              </div>

              {isInstalled ? (
                <div className="bg-[#dcfce7] border border-[#86efac] rounded-2xl p-3 text-xs font-extrabold text-[#14532d]">
                  ✓ RGF Farm PWA App is already installed on this device!
                </div>
              ) : isInstallable ? (
                <button
                  type="button"
                  onClick={async () => {
                    const outcome = await triggerPwaInstall();
                    if (outcome === 'accepted') {
                      setActiveModal(null);
                      showToast('RGF Royal Goat Farm PWA installed!');
                    }
                  }}
                  className="w-full bg-[#16a34a] hover:bg-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white font-extrabold text-xs py-3.5 rounded-2xl inline-flex items-center justify-center gap-2 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Install RGF PWA App Now</span>
                </button>
              ) : isIOS ? (
                <div className="bg-[#f7f9f5] border border-[#cde0d1] rounded-2xl p-3.5 text-left space-y-1.5 text-xs text-[#3f5949]">
                  <p className="font-extrabold text-[#132a1c]">Install on iPhone / iPad (Safari):</p>
                  <p>1. Tap the <strong>Share</strong> icon in Safari toolbar.</p>
                  <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
                  <p>3. Tap <strong>Add</strong> to launch RGF Farm as an app.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="bg-[#f7f9f5] border border-[#cde0d1] rounded-2xl p-3 text-left space-y-1 text-[11.5px] text-[#3f5949]">
                    <p className="font-extrabold text-[#132a1c]">Install via Chrome / Android / Edge:</p>
                    <p>1. Open browser menu (<strong>⋮</strong> or install icon in address bar).</p>
                    <p>2. Tap <strong>Install App</strong> / <strong>Add to Home screen</strong>.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const appUrl = window.location.origin;
                      navigator.clipboard?.writeText(appUrl).catch(() => {});
                      showToast('App link copied! Open directly in Chrome/Safari to install PWA.');
                    }}
                    className="w-full bg-[#16a34a] hover:bg-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white font-extrabold text-xs py-3 rounded-2xl inline-flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Copy App Link &amp; Install PWA</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Help Center -> 24/7 Direct Admin Live Support Chat Modal */}
        {activeModal === 'help' && (
          <div className="fixed inset-0 bg-black/55 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full sm:max-w-[390px] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
              {/* Live Support Header */}
              <div className="px-4 py-3.5 bg-[#14532d] text-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="relative shrink-0">
                    <img
                      src={LOGOS.darkGreenGold}
                      alt="RGF Live Support"
                      className="w-9 h-9 rounded-full object-cover border border-amber-300"
                    />
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#4ade80] border border-[#14532d] animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold leading-tight truncate">
                      RGF 24/7 Live Support
                    </h3>
                    <p className="text-[10.5px] text-emerald-100/90 truncate">
                      Admin Direct Chat · Online Now
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveModal(null)}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Compact Hotline & Email Strip */}
              <div className="px-3.5 py-2 bg-[#edf6ef] border-b border-[#cde0d1] flex items-center justify-between gap-2 text-[10.5px] text-[#14532d]">
                <span className="inline-flex items-center gap-1 font-bold truncate">
                  <PhoneCall className="w-3 h-3 shrink-0" />
                  {siteConfig.supportHotline}
                </span>
                <span className="font-semibold truncate max-w-[155px]">
                  {siteConfig.supportChannel}
                </span>
              </div>

              {/* Live Messages Feed */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[#f7f9f5] min-h-[260px]">
                {supportMessages.map((msg) => {
                  const isUserMsg = msg.sender === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUserMsg ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[9.5px] font-bold text-[#5c7264] mb-0.5 px-1">
                        {msg.senderName} · {msg.timestamp}
                      </span>
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                          isUserMsg
                            ? 'bg-[#16a34a] text-white rounded-br-xs'
                            : 'bg-white border border-[#cde0d1] text-[#132a1c] rounded-bl-xs'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>

              {/* Quick Topic Starters + Chat Input */}
              <div className="p-3 bg-white border-t border-[#e4ece6] space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                  {['Deposit QR Help', 'Activate Plan', 'Withdrawal Status'].map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => handleUserSendSupportMessage(topic)}
                      className="px-2.5 py-1 rounded-lg bg-[#edf6ef] hover:bg-[#dcfce7] border border-[#cde0d1] text-[10.5px] font-bold text-[#14532d] whitespace-nowrap shrink-0 transition"
                    >
                      <MessageCircle className="w-3 h-3 inline mr-1" />
                      {topic}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!userChatInput.trim()) return;
                    handleUserSendSupportMessage(userChatInput);
                    setUserChatInput('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={userChatInput}
                    onChange={(e) => setUserChatInput(e.target.value)}
                    placeholder="Write message to Live Support Admin..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] text-xs font-semibold outline-none focus:border-[#16a34a]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] border-b-[3px] border-[#052e16] active:border-b active:translate-y-[1px] text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 transition-all"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Notifications Modal */}
        {activeModal === 'notifications' && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full sm:max-w-[360px] rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#e4ece6] pb-3">
                <h3 className="text-sm font-extrabold text-[#132a1c]">RGF Notifications</h3>
                <button
                  onClick={() => setActiveModal(null)}
                  className="w-8 h-8 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs">
                <button
                  onClick={() => {
                    setActiveModal(null);
                    setEntryNoticeStep(1);
                  }}
                  className="w-full text-left bg-[#fffbeb] border border-[#fde68a] hover:border-[#f59e0b] rounded-xl p-3 transition flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-bold text-[#92400e]">
                      {siteConfig.noticeTitle1} &amp; {siteConfig.noticeTitle2}
                    </p>
                    <p className="text-[#78350f] mt-0.5">Tap to view both official RGF notices (2 pages).</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#92400e] shrink-0" />
                </button>
                <div className="bg-[#edf6ef] border border-[#cfe3d3] rounded-xl p-3">
                  <p className="font-bold text-[#14532d]">Goat Feeding Window Active</p>
                  <p className="text-[#4b6355] mt-0.5">
                    {canProcessPlanWork
                      ? `Complete your ${maxFeedingRounds} Suapan feeding rounds before midnight.`
                      : 'Deposit and activate a plan to unlock Suapan feeding rounds.'}
                  </p>
                </div>
                <div className="bg-[#f7f9f5] border border-[#dce6de] rounded-xl p-3">
                  <p className="font-bold text-[#132a1c]">
                    {activePlan ? 'Fresh Milk Yield Settled' : 'Plan Activation Status'}
                  </p>
                  <p className="text-[#5c7264] mt-0.5">
                    {activePlan
                      ? `${activePlan.name} yield RM ${dailyReturnAmount.toFixed(2)} is ready in Working Hall.`
                      : 'No active plan yet. Deposit and select a tier on Ranch.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="w-full bg-[#14532d] text-white font-bold text-xs py-2.5 rounded-xl"
              >
                Mark All Read
              </button>
            </div>
          </div>
        )}

        {/* Confirm Investment Modal */}
        {activeModal === 'confirmInvest' && selectedTier && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full sm:max-w-[360px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#e4ece6] pb-3">
                <h3 className="text-sm font-extrabold text-[#132a1c]">Confirm Goat Farm Investment</h3>
                <button
                  onClick={() => setActiveModal(null)}
                  className="w-8 h-8 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex justify-center">
                <img
                  src={selectedTier.logoSrc}
                  alt={selectedTier.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-2xl object-cover border border-[#dce6de]"
                />
              </div>
              <div className="bg-[#f7f9f5] border border-[#dce6de] rounded-2xl p-3.5 space-y-2 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#5c7264]">Plan</span>
                  <strong className="text-[#132a1c]">{selectedTier.name}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5c7264]">Investment Amount</span>
                  <strong className="text-[#14532d]">RM {selectedTier.minAmount.toLocaleString()}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5c7264]">Daily Return</span>
                  <strong className="text-[#15803d]">
                    {selectedTier.dailyRate}% (RM {((selectedTier.minAmount * selectedTier.dailyRate) / 100).toFixed(2)}/day)
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5c7264]">Term Duration</span>
                  <strong className="text-[#132a1c]">{selectedTier.durationDays} Days</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5c7264]">Wallet Balance</span>
                  <strong className={walletBalance >= selectedTier.minAmount ? 'text-[#15803d]' : 'text-[#b91c1c]'}>
                    RM {walletBalance.toFixed(2)}
                  </strong>
                </div>
              </div>

              {walletBalance < selectedTier.minAmount ? (
                <div className="space-y-2.5">
                  <div className="bg-[#fef2f2] border border-[#fecaca] rounded-xl p-3 flex items-start gap-2 text-xs text-[#991b1b]">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <p>
                      Wallet balance is short by{' '}
                      <strong>RM {(selectedTier.minAmount - walletBalance).toFixed(2)}</strong>. Deposit first to activate this plan.
                    </p>
                  </div>
                  <button
                    onClick={() => openDepositFlow(selectedTier.minAmount)}
                    className="w-full bg-[#b45309] hover:bg-[#92400e] text-white font-bold text-xs py-3 rounded-xl shadow-sm transition"
                  >
                    Deposit Funds Now (RM {selectedTier.minAmount.toLocaleString()})
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleConfirmInvestment}
                  className="w-full bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-xs py-3 rounded-xl shadow-sm transition"
                >
                  Confirm &amp; Activate Goat Unit
                </button>
              )}
            </div>
          </div>
        )}

        {/* Entry Sequential 2-Page Announcement Notification Popups (Cross 1 by 1) */}
        {entryNoticeStep !== null && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              entryNoticeStep === 1
                ? 'RGF Official Schedule Notice (1 of 2)'
                : 'RGF Official Farm Licence Certificate (2 of 2)'
            }
            onClick={handleDismissNoticeStep}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-3.5"
          >
            <div
              key={entryNoticeStep}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[385px] rounded-2xl overflow-hidden bg-white shadow-2xl border-2 border-[#ca8a04]/80 animate-pop-in"
            >
              {/* Top-right interactive X close button (crosses page 1 -> shows page 2 -> closes) */}
              <button
                type="button"
                onClick={handleDismissNoticeStep}
                aria-label={entryNoticeStep === 1 ? 'Close notice 1 and view notice 2' : 'Close notice 2'}
                className="absolute top-1.5 right-1.5 z-20 w-10 h-10 min-w-[44px] min-h-[44px] -mt-1 -mr-1 rounded-full flex items-center justify-center group focus:outline-none"
              >
                <span className="w-8 h-8 rounded-full bg-white shadow-md border-2 border-[#16a34a] group-hover:bg-[#dcfce7] group-active:scale-90 flex items-center justify-center transition">
                  <X className="w-4 h-4 text-[#14532d] stroke-[3]" />
                </span>
              </button>

              {/* Sequential Notice Image */}
              <div className="bg-[#f8faf7]">
                <img
                  src={
                    entryNoticeStep === 1
                      ? LOGOS.staffScheduleNotice
                      : LOGOS.farmLicenceCert
                  }
                  alt={
                    entryNoticeStep === 1
                      ? siteConfig.noticeTitle1
                      : siteConfig.noticeTitle2
                  }
                  referrerPolicy="no-referrer"
                  className="w-full h-auto max-h-[70vh] object-contain block"
                />
              </div>

              {/* Footer showing step progress (1/2 -> 2/2) and dismiss/next button */}
              <div className="bg-[#14532d] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold text-[#fef08a] tabular-nums">
                    Notis {entryNoticeStep} / 2
                  </span>
                  <span className="text-[10.5px] text-white/85 truncate max-w-[180px]">
                    {entryNoticeStep === 1
                      ? siteConfig.noticeTitle1
                      : siteConfig.noticeTitle2}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleDismissNoticeStep}
                  className="px-3 py-1.5 rounded-lg bg-white text-[#14532d] hover:bg-[#dcfce7] active:scale-95 text-[11px] font-extrabold transition inline-flex items-center gap-1"
                >
                  <span>{entryNoticeStep === 1 ? 'Tutup & Seterusnya' : 'Tutup (X)'}</span>
                  <X className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
