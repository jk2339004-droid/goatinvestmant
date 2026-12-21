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
  Eye,
  EyeOff,
  Send,
  Download,
  Smartphone,
  WifiOff,
  MessageCircle,
  Mail,
  KeyRound,
  CreditCard,
  CheckCircle2,
  UserCheck,
  LogOut,
  Banknote,
  Ticket,
  Gift,
  TrendingUp,
  BarChart2,
  Coins,
  Monitor,
  ExternalLink,
  Share,
  Globe,
  Palette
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
  DailyTaskGoatMedallion2D,
  CashMoneyLogo2D,
  MagicGiftBox2D
} from './components/Illustrations';
import { RealGoatHerdShowcase } from './components/RealGoatHerdShowcase';
import { HeroFarmSlider } from './components/HeroFarmSlider';
import { AdminPanel } from './components/AdminPanel';
import { AdminUserFullPatch } from './components/AdminUserEditModal';
import { PaymentProcessPage } from './components/PaymentProcessPage';
import { AuthScreen } from './components/AuthScreen';
import { DailyLuckJobModal } from './components/DailyLuckJobModal';
import { TeamReferralModal } from './components/TeamReferralModal';
import {
  ThemeModeId,
  RGF_THEME_MODES,
  isValidThemeMode,
  TopCommunityNotifBar,
  ThemeModePickerModal
} from './components/ThemeAndCommunityBars';
import { LiveTaskTicker } from './components/LiveTaskTicker';
import { AppLang, LANG_TEXT, LanguageToggle, getSavedLang, saveLang, tr } from './utils/i18n';
import { usePWAInstall, useOnlineStatus } from './hooks/usePWAInstall';
import {
  ackServerOrderCredit,
  approveAdminServerOrder,
  rejectAdminServerOrder,
  ServerMerchantOrder
} from './utils/merchantApi';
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
  UserProfile,
  BoundPaymentAccount,
  ManagedUser,
  CashCodeItem,
  ModeratorApplication,
  ManagementRankRule,
  PlanUpgradeReturnRecord,
  DEFAULT_SITE_CONFIG,
  DEFAULT_GATEWAYS,
  DEFAULT_TIERS,
  DEFAULT_RANCH_TASKS,
  DEFAULT_SUPPORT_MESSAGES,
  DEFAULT_WITHDRAWAL_INSTRUCTIONS,
  DEFAULT_USER_PROFILE,
  DEFAULT_MANAGED_USERS,
  DEFAULT_CASH_CODES,
  DEFAULT_MANAGEMENT_RANKS,
  RANK_ROLE_AVATARS,
  LEGACY_DEFAULT_RANK_LOGOS
} from './types/rgf';

const STORAGE_KEY = 'rgf_royal_goat_farm_state_v2';
const SYNC_CHANNEL_NAME = 'rgf_live_support_sync';

function isAdminDomainRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const cleanPath = window.location.pathname.replace(/\/+$/, '');
  return cleanPath === '/admin' || cleanPath.endsWith('/admin') || window.location.hash === '#admin';
}

const TIER_ART_VERSION = 10;

function formatValidDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function getPlanValidityDays(tier: InvestmentTier): number {
  return tier.minAmount === 0 ? 1 : Math.max(1, Number(tier.durationDays) || 365);
}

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
  cashCodes: CashCodeItem[];
  moderatorApplications: ModeratorApplication[];
  managementRanks: ManagementRankRule[];
  planUpgradeReturns: PlanUpgradeReturnRecord[];
  hasDeposited: boolean;
  activePlanId: string | null;
  planActivatedAt?: number | null;
  planExpiresAt?: number | null;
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
  lastSpinAt?: number | null;
  spinCredits?: number;
  totalSpinsUsed?: number;
  lastTaskDate: string;
  userProfile: UserProfile;
  managedUsers: ManagedUser[];
  activeUserDeleted?: boolean;
  isAuthenticated?: boolean;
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
    cashCodes: DEFAULT_CASH_CODES,
    moderatorApplications: [],
    managementRanks: DEFAULT_MANAGEMENT_RANKS,
    planUpgradeReturns: [],
    hasDeposited: false,
    activePlanId: null,
    planActivatedAt: null,
    planExpiresAt: null,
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
    lastSpinAt: null,
    spinCredits: 0,
    totalSpinsUsed: 0,
    lastTaskDate: todayKey,
    userProfile: DEFAULT_USER_PROFILE,
    managedUsers: DEFAULT_MANAGED_USERS,
    activeUserDeleted: false,
    isAuthenticated: false,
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

    // Upgrade built-in RGF plans, CHOW KONG MING QR gateways & minWithdraw when schema updates
    const needsArtRefresh = !parsed.tierArtVersion || parsed.tierArtVersion < TIER_ART_VERSION;
    const defaultTierIds = new Set(DEFAULT_TIERS.map((t) => t.id));
    const customUserTiers = rawTiers.filter((t) => !defaultTierIds.has(t.id));
    const upgradedTiers = needsArtRefresh
      ? [...DEFAULT_TIERS, ...customUserTiers]
      : rawTiers;

    const defaultTaskArtMap = new Map(DEFAULT_RANCH_TASKS.map((t) => [t.id, t.imgSrc]));
    const upgradedTasks = needsArtRefresh
      ? rawRanchTasks.map((t) => ({
          ...t,
          imgSrc: defaultTaskArtMap.get(t.id) || t.imgSrc
        }))
      : rawRanchTasks;

    const defaultGatewayMap = new Map(DEFAULT_GATEWAYS.map((g) => [g.id, g]));
    const rawGateways =
      Array.isArray(parsed.gateways) && parsed.gateways.length > 0
        ? parsed.gateways
        : DEFAULT_GATEWAYS;
    const upgradedGateways = needsArtRefresh
      ? [
          ...DEFAULT_GATEWAYS,
          ...rawGateways.filter((g) => !defaultGatewayMap.has(g.id))
        ]
      : rawGateways;

    const mergedSiteConfig: SiteConfig = {
      ...DEFAULT_SITE_CONFIG,
      ...(parsed.siteConfig || {}),
      ...(needsArtRefresh
        ? {
            maintenanceMode: false,
            minWithdraw: DEFAULT_SITE_CONFIG.minWithdraw,
            requireDepositApproval: DEFAULT_SITE_CONFIG.requireDepositApproval,
            paymentNoticeText: DEFAULT_SITE_CONFIG.paymentNoticeText,
            withdrawalInstructions: DEFAULT_SITE_CONFIG.withdrawalInstructions,
            dailySpinEnabled: true,
            dailySpinVipOnly: true,
            dailySpinMode: 'per_plan' as const,
            dailySpinAllowDailyMode: false,
            spinsPerPlanPurchase: 1
          }
        : {})
    };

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
      siteConfig: mergedSiteConfig,
      gateways: upgradedGateways,
      tiers: upgradedTiers,
      ranchTasks: finalTasks,
      requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      ...(() => {
        const savedActiveId = parsed.activePlanId || null;
        if (!savedActiveId) {
          return { activePlanId: null, planActivatedAt: null, planExpiresAt: null };
        }
        const matchedPlan = upgradedTiers.find((t) => t.id === savedActiveId) || null;
        const planDays = matchedPlan ? getPlanValidityDays(matchedPlan) : 365;
        const nowMs = Date.now();
        const activated =
          typeof parsed.planActivatedAt === 'number' && parsed.planActivatedAt > 0
            ? parsed.planActivatedAt
            : nowMs;
        const expires =
          typeof parsed.planExpiresAt === 'number' && parsed.planExpiresAt > 0
            ? parsed.planExpiresAt
            : activated + planDays * 86400000;
        // Recompute clean expiry when upgrading from older version or if free/paid plan expired
        const recomputedExpires = needsArtRefresh ? activated + planDays * 86400000 : expires;
        if (nowMs >= recomputedExpires) {
          return { activePlanId: null, planActivatedAt: null, planExpiresAt: null };
        }
        return {
          activePlanId: savedActiveId,
          planActivatedAt: activated,
          planExpiresAt: recomputedExpires
        };
      })(),
      supportMessages:
        Array.isArray(parsed.supportMessages) && parsed.supportMessages.length > 0
          ? parsed.supportMessages
          : DEFAULT_SUPPORT_MESSAGES,
      cashCodes: Array.isArray(parsed.cashCodes) ? parsed.cashCodes : DEFAULT_CASH_CODES,
      moderatorApplications: Array.isArray(parsed.moderatorApplications)
        ? parsed.moderatorApplications
        : [],
      managementRanks:
        Array.isArray(parsed.managementRanks) && parsed.managementRanks.length > 0
          ? parsed.managementRanks.map((rank) => {
              const defRank = DEFAULT_MANAGEMENT_RANKS.find((d) => d.id === rank.id);
              const roleAvatar = RANK_ROLE_AVATARS[rank.id];
              const isLegacyDefault =
                !rank.logoSrc || LEGACY_DEFAULT_RANK_LOGOS.has(rank.logoSrc);
              return {
                ...rank,
                logoSrc:
                  isLegacyDefault && roleAvatar
                    ? roleAvatar
                    : rank.logoSrc || defRank?.logoSrc || roleAvatar || LOGOS.goldLaurelBadge
              };
            })
          : DEFAULT_MANAGEMENT_RANKS,
      planUpgradeReturns: Array.isArray(parsed.planUpgradeReturns)
        ? parsed.planUpgradeReturns
        : [],
      workRecords: Array.isArray(parsed.workRecords) ? parsed.workRecords : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      feedingRoundsDone: isNewDay ? 0 : (parsed.feedingRoundsDone ?? 0),
      todayTaskIncome: isNewDay ? 0 : (parsed.todayTaskIncome ?? 0),
      earningsClaimedToday: isNewDay ? false : Boolean(parsed.earningsClaimedToday),
      checkedInToday: (() => {
        const savedSpinAt =
          typeof parsed.lastSpinAt === 'number' && parsed.lastSpinAt > 0 ? parsed.lastSpinAt : null;
        const cooldownMs =
          Math.max(1, Number(mergedSiteConfig.dailySpinCooldownHours ?? 24) || 24) * 60 * 60 * 1000;
        if (savedSpinAt !== null) {
          return Date.now() - savedSpinAt < cooldownMs;
        }
        return isNewDay ? false : Boolean(parsed.checkedInToday);
      })(),
      lastSpinAt:
        typeof parsed.lastSpinAt === 'number' && parsed.lastSpinAt > 0 ? parsed.lastSpinAt : null,
      spinCredits:
        typeof parsed.spinCredits === 'number' && !isNaN(parsed.spinCredits) && parsed.spinCredits >= 0
          ? Math.floor(parsed.spinCredits)
          : 0,
      totalSpinsUsed:
        typeof parsed.totalSpinsUsed === 'number' && !isNaN(parsed.totalSpinsUsed) && parsed.totalSpinsUsed >= 0
          ? Math.floor(parsed.totalSpinsUsed)
          : 0,
      lastTaskDate: todayKey,
      userProfile: {
        ...DEFAULT_USER_PROFILE,
        ...(parsed.userProfile || {}),
        boundAccounts: Array.isArray(parsed.userProfile?.boundAccounts)
          ? parsed.userProfile.boundAccounts
          : []
      },
      managedUsers:
        Array.isArray(parsed.managedUsers) && parsed.managedUsers.length > 0
          ? parsed.managedUsers
          : parsed.activeUserDeleted
          ? []
          : DEFAULT_MANAGED_USERS,
      activeUserDeleted: Boolean(parsed.activeUserDeleted),
      isAuthenticated: Boolean(parsed.isAuthenticated),
      tierArtVersion: TIER_ART_VERSION
    };
  } catch {
    return defaults;
  }
}

export default function App() {
  const [initialState] = useState<PersistedAppState>(() => loadInitialState());
  const {
    isInstallable,
    isInstalled,
    isCheckingPrompt,
    isIOS,
    isInAppBrowser,
    platform,
    isInIframe,
    install: triggerPwaInstall
  } = usePWAInstall();
  const [pwaGuideTab, setPwaGuideTab] = useState<'android' | 'ios' | 'desktop'>(platform);
  const [showManualPwaGuide, setShowManualPwaGuide] = useState<boolean>(false);
  const isOnline = useOnlineStatus();

  const [screen, setScreen] = useState<ScreenView>('home');
  const [previousScreen, setPreviousScreen] = useState<ScreenView>('home');
  const [lang, setLang] = useState<AppLang>(() => getSavedLang());
  const t = LANG_TEXT[lang];

  useEffect(() => {
    saveLang(lang);
    document.documentElement.lang = lang;
  }, [lang]);

  // Background Color Mode (persisted) & Top Notification Bars (session-only so × returns on reload)
  const [themeMode, setThemeMode] = useState<ThemeModeId>(() => {
    try {
      const saved = window.localStorage.getItem('rgf_theme_mode');
      return isValidThemeMode(saved) ? saved : 'sage';
    } catch {
      return 'sage';
    }
  });
  const lastCustomThemeRef = React.useRef<ThemeModeId>(
    (() => {
      try {
        const saved = window.localStorage.getItem('rgf_last_custom_theme');
        return isValidThemeMode(saved) && saved !== 'sage' ? saved : 'emerald';
      } catch {
        return 'emerald';
      }
    })()
  );
  const [showCommunityNotif, setShowCommunityNotif] = useState<boolean>(true);
  const [showThemePicker, setShowThemePicker] = useState<boolean>(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-rgf-theme', themeMode);
    try {
      window.localStorage.setItem('rgf_theme_mode', themeMode);
      if (themeMode !== 'sage') {
        lastCustomThemeRef.current = themeMode;
        window.localStorage.setItem('rgf_last_custom_theme', themeMode);
      }
    } catch {
      // ignore storage errors
    }
  }, [themeMode]);

  const handleSelectThemeMode = (id: ThemeModeId) => {
    setThemeMode(id);
    if (id !== 'sage') {
      lastCustomThemeRef.current = id;
    }
  };

  const handleToggleCustomThemeMode = () => {
    if (themeMode === 'sage') {
      setThemeMode(lastCustomThemeRef.current || 'emerald');
    } else {
      setThemeMode('sage');
    }
  };

  // Admin CMS & System State
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(initialState.siteConfig);
  const [gateways, setGateways] = useState<PaymentGateway[]>(initialState.gateways);
  const [tiers, setTiers] = useState<InvestmentTier[]>(initialState.tiers);
  const [ranchTasks, setRanchTasks] = useState<RanchTaskItem[]>(initialState.ranchTasks);
  const [requests, setRequests] = useState<DepositWithdrawRequest[]>(initialState.requests);
  const [supportMessages, setSupportMessages] = useState<SupportChatMessage[]>(
    initialState.supportMessages
  );
  const [cashCodes, setCashCodes] = useState<CashCodeItem[]>(initialState.cashCodes);
  const [moderatorApplications, setModeratorApplications] = useState<ModeratorApplication[]>(
    initialState.moderatorApplications
  );
  const [managementRanks, setManagementRanks] = useState<ManagementRankRule[]>(
    initialState.managementRanks
  );
  const [planUpgradeReturns, setPlanUpgradeReturns] = useState<PlanUpgradeReturnRecord[]>(
    initialState.planUpgradeReturns
  );
  const [cashCodeInput, setCashCodeInput] = useState<string>('');
  const [cashCodeFeedback, setCashCodeFeedback] = useState<{
    ok: boolean;
    message: string;
    bonus?: number;
  } | null>(null);
  const [userChatInput, setUserChatInput] = useState<string>('');
  const chatEndRef = React.useRef<HTMLDivElement | null>(null);

  // Strict User Account, Deposit & Plan State
  const [hasDeposited, setHasDeposited] = useState<boolean>(initialState.hasDeposited);
  const [activePlanId, setActivePlanId] = useState<string | null>(initialState.activePlanId);
  const [planActivatedAt, setPlanActivatedAt] = useState<number | null>(
    initialState.planActivatedAt ?? null
  );
  const [planExpiresAt, setPlanExpiresAt] = useState<number | null>(
    initialState.planExpiresAt ?? null
  );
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
  const [lastSpinAt, setLastSpinAt] = useState<number | null>(initialState.lastSpinAt ?? null);
  const [spinCredits, setSpinCredits] = useState<number>(initialState.spinCredits ?? 0);
  const [totalSpinsUsed, setTotalSpinsUsed] = useState<number>(initialState.totalSpinsUsed ?? 0);
  const [lastLuckBonus, setLastLuckBonus] = useState<number | null>(null);
  const [lastTaskDate, setLastTaskDate] = useState<string>(initialState.lastTaskDate);

  // Admin Domain Portal & Email/Password Gate (/admin or #admin only)
  const [adminOpen, setAdminOpen] = useState<boolean>(false);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState<boolean>(() => isAdminDomainRoute());
  const [adminEmailInput, setAdminEmailInput] = useState<string>(initialState.siteConfig.adminEmail);
  const [adminPasscodeInput, setAdminPasscodeInput] = useState<string>('');
  const [showLoginPass, setShowLoginPass] = useState<boolean>(false);
  const [adminLoginError, setAdminLoginError] = useState<string>('');
  // Memory-only Bearer token for backend merchant payment admin actions (never stored in localStorage)
  const [merchantAdminToken, setMerchantAdminToken] = useState<string | null>(null);

  // Income / Ranch screen state
  const [incomeTab, setIncomeTab] = useState<'dairy' | 'breeding'>('dairy');
  const [selectedTierId, setSelectedTierId] = useState<string>('r1');
  const [taskQueuePage, setTaskQueuePage] = useState<number>(0);

  // Processing screen state (single-flight lock prevents duplicate credits)
  const [processingStep, setProcessingStep] = useState<number>(1);
  const [processingDone, setProcessingDone] = useState<boolean>(false);
  const [isProcessingTask, setIsProcessingTask] = useState<boolean>(false);
  const processingTimersRef = React.useRef<number[]>([]);
  const roundCreditedRef = React.useRef<boolean>(false);

  // Wallet & Malaysia Payment Process screen state
  const [walletMode, setWalletMode] = useState<'recharge' | 'withdraw'>('recharge');
  const [amountInput, setAmountInput] = useState<string>('150');
  const [withdrawAccountName, setWithdrawAccountName] = useState<string>('');
  const [withdrawAccountNumber, setWithdrawAccountNumber] = useState<string>('');
  const [selectedBoundAccId, setSelectedBoundAccId] = useState<string>('');
  const [withdrawFundPassword, setWithdrawFundPassword] = useState<string>('');
  const [showWithdrawGuideBanner, setShowWithdrawGuideBanner] = useState<boolean>(true);
  const [selectedGatewayId, setSelectedGatewayId] = useState<string>(
    () => initialState.gateways.find((g) => g.enabled)?.id || initialState.gateways[0]?.id || 'gw-duitnow'
  );
  const [pendingPaymentOrder, setPendingPaymentOrder] = useState<{
    orderId: string;
    amount: number;
    gatewayId: string;
  } | null>(null);

  // User Profile, Email, Password & One-Time Gateway Binding state
  const [userProfile, setUserProfile] = useState<UserProfile>(initialState.userProfile);
  const [profileTab, setProfileTab] = useState<'wallet' | 'binding' | 'settings'>('wallet');
  const [profileNameInput, setProfileNameInput] = useState<string>(initialState.userProfile.fullName);
  const [profileEmailInput, setProfileEmailInput] = useState<string>(initialState.userProfile.email);
  const [profilePhoneInput, setProfilePhoneInput] = useState<string>(initialState.userProfile.phone);

  const [currentLoginPass, setCurrentLoginPass] = useState<string>('');
  const [newLoginPass, setNewLoginPass] = useState<string>('');
  const [confirmLoginPass, setConfirmLoginPass] = useState<string>('');
  const [showUserLoginPass, setShowUserLoginPass] = useState<boolean>(false);

  const [currentFundPass, setCurrentFundPass] = useState<string>('');
  const [newFundPass, setNewFundPass] = useState<string>('');
  const [confirmFundPass, setConfirmFundPass] = useState<string>('');
  const [showUserFundPass, setShowUserFundPass] = useState<boolean>(false);

  const [bindGatewayId, setBindGatewayId] = useState<string>(() => {
    const boundSet = new Set(initialState.userProfile.boundAccounts.map((b) => b.gatewayId));
    const firstUnbound = initialState.gateways.find((g) => g.enabled && !boundSet.has(g.id));
    return firstUnbound?.id || initialState.gateways[0]?.id || 'gw-duitnow';
  });
  const [bindAccountName, setBindAccountName] = useState<string>('');
  const [bindAccountNumber, setBindAccountNumber] = useState<string>('');
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>(initialState.managedUsers);
  const [activeUserDeleted, setActiveUserDeleted] = useState<boolean>(
    Boolean(initialState.activeUserDeleted)
  );
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    Boolean(initialState.isAuthenticated)
  );

  // Modals / Drawers
  const [activeModal, setActiveModal] = useState<
    | null
    | 'checkin'
    | 'cashcode'
    | 'about'
    | 'referral'
    | 'download'
    | 'help'
    | 'notifications'
    | 'confirmInvest'
    | 'planDetails'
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
        cashCodes,
        moderatorApplications,
        managementRanks,
        planUpgradeReturns,
        hasDeposited,
        activePlanId,
        planActivatedAt,
        planExpiresAt,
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
        lastSpinAt,
        spinCredits,
        totalSpinsUsed,
        lastTaskDate,
        userProfile,
        managedUsers,
        activeUserDeleted,
        isAuthenticated,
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
    cashCodes,
    moderatorApplications,
    managementRanks,
    planUpgradeReturns,
    hasDeposited,
    activePlanId,
    planActivatedAt,
    planExpiresAt,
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
    lastSpinAt,
    spinCredits,
    totalSpinsUsed,
    lastTaskDate,
    userProfile,
    managedUsers,
    activeUserDeleted,
    isAuthenticated
  ]);

  // Keep active user record synced inside managedUsers directory
  useEffect(() => {
    if (activeUserDeleted) return;
    setManagedUsers((prev) => {
      const exists = prev.some((u) => u.id === userProfile.memberId);
      if (!exists) {
        return [
          {
            id: userProfile.memberId,
            fullName: userProfile.fullName,
            email: userProfile.email,
            phone: userProfile.phone,
            walletBalance,
            totalEarnings,
            activePlanId,
            status: 'active',
            createdAt: 'Active Session',
            loginPassword: userProfile.loginPassword,
            fundPassword: userProfile.fundPassword,
            avatarLogo: userProfile.avatarLogo || LOGOS.darkGreenGold,
            boundAccounts: userProfile.boundAccounts,
            spinCredits,
            totalSpinsUsed
          },
          ...prev
        ];
      }
      let changed = false;
      const next = prev.map((u) => {
        if (u.id !== userProfile.memberId) return u;
        if (
          u.fullName === userProfile.fullName &&
          u.email === userProfile.email &&
          u.phone === userProfile.phone &&
          u.walletBalance === walletBalance &&
          u.totalEarnings === totalEarnings &&
          u.activePlanId === activePlanId &&
          u.loginPassword === userProfile.loginPassword &&
          u.fundPassword === userProfile.fundPassword &&
          u.avatarLogo === (userProfile.avatarLogo || LOGOS.darkGreenGold) &&
          (u.boundAccounts?.length || 0) === userProfile.boundAccounts.length &&
          (u.spinCredits ?? 0) === spinCredits &&
          (u.totalSpinsUsed ?? 0) === totalSpinsUsed
        ) {
          return u;
        }
        changed = true;
        return {
          ...u,
          fullName: userProfile.fullName,
          email: userProfile.email,
          phone: userProfile.phone,
          walletBalance,
          totalEarnings,
          activePlanId,
          loginPassword: userProfile.loginPassword,
          fundPassword: userProfile.fundPassword,
          avatarLogo: userProfile.avatarLogo || LOGOS.darkGreenGold,
          boundAccounts: userProfile.boundAccounts,
          spinCredits,
          totalSpinsUsed
        };
      });
      return changed ? next : prev;
    });
  }, [
    activeUserDeleted,
    userProfile.memberId,
    userProfile.fullName,
    userProfile.email,
    userProfile.phone,
    userProfile.loginPassword,
    userProfile.fundPassword,
    userProfile.avatarLogo,
    userProfile.boundAccounts,
    walletBalance,
    totalEarnings,
    activePlanId,
    spinCredits,
    totalSpinsUsed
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
        if (event.data?.type === 'requests_sync') {
          if (Array.isArray(event.data.requests)) {
            setRequests(event.data.requests);
          }
          if (event.data.approvedReqId) {
            setTransactions((prev) =>
              prev.map((tx) =>
                tx.id === event.data.approvedReqId ? { ...tx, status: 'Approved' as const } : tx
              )
            );
          }
          if (event.data.rejectedReqId) {
            setTransactions((prev) =>
              prev.map((tx) =>
                tx.id === event.data.rejectedReqId ? { ...tx, status: 'Rejected' as const } : tx
              )
            );
          }
          if (
            event.data.approvedUserId === userProfile.memberId &&
            typeof event.data.newWalletBalance === 'number'
          ) {
            setWalletBalance(event.data.newWalletBalance);
            setHasDeposited(true);
          }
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
          if (typeof parsed.walletBalance === 'number') {
            setWalletBalance(parsed.walletBalance);
          }
          if (typeof parsed.hasDeposited === 'boolean') {
            setHasDeposited(parsed.hasDeposited);
          }
          if (Array.isArray(parsed.transactions)) {
            setTransactions(parsed.transactions);
          }
          if (Array.isArray(parsed.cashCodes)) {
            setCashCodes(parsed.cashCodes);
          }
          if (Array.isArray(parsed.moderatorApplications)) {
            setModeratorApplications(parsed.moderatorApplications);
          }
          if (Array.isArray(parsed.managementRanks)) {
            setManagementRanks(parsed.managementRanks);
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
  }, [userProfile.memberId]);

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
      userId: userProfile.memberId,
      sender: 'user',
      senderName: `${userProfile.fullName} (${userProfile.memberId})`,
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

  const handleAdminSendSupportReply = (targetUserId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const uid = targetUserId || userProfile.memberId;
    const nowTime = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit'
    });
    const replyMsg: SupportChatMessage = {
      id: `msg-${Date.now()}`,
      userId: uid,
      sender: 'admin',
      senderName: 'RGF Live Support Admin',
      text: trimmed,
      timestamp: nowTime,
      readByAdmin: true,
      readByUser: false
    };
    setSupportMessages((prev) => {
      const next = [
        ...prev.map((m) =>
          (m.userId || userProfile.memberId) === uid && m.sender === 'user'
            ? { ...m, readByAdmin: true }
            : m
        ),
        replyMsg
      ];
      broadcastSupportMessages(next);
      return next;
    });
  };

  const handleMarkSupportReadByAdmin = (targetUserId?: string) => {
    setSupportMessages((prev) => {
      const hasUnread = prev.some(
        (m) =>
          m.sender === 'user' &&
          !m.readByAdmin &&
          (!targetUserId || (m.userId || userProfile.memberId) === targetUserId)
      );
      if (!hasUnread) return prev;
      const next = prev.map((m) =>
        m.sender === 'user' &&
        (!targetUserId || (m.userId || userProfile.memberId) === targetUserId)
          ? { ...m, readByAdmin: true }
          : m
      );
      broadcastSupportMessages(next);
      return next;
    });
  };

  const handleMarkSupportReadByUser = () => {
    setSupportMessages((prev) => {
      const hasUnread = prev.some(
        (m) =>
          m.sender === 'admin' &&
          !m.readByUser &&
          (m.userId || userProfile.memberId) === userProfile.memberId
      );
      if (!hasUnread) return prev;
      const next = prev.map((m) =>
        m.sender === 'admin' &&
        (m.userId || userProfile.memberId) === userProfile.memberId
          ? { ...m, readByUser: true }
          : m
      );
      broadcastSupportMessages(next);
      return next;
    });
  };

  const handleClearSupportChat = (targetUserId?: string) => {
    const uid = targetUserId || userProfile.memberId;
    setSupportMessages((prev) => {
      const others = prev.filter((m) => (m.userId || userProfile.memberId) !== uid);
      const next =
        uid === 'RGF-5647'
          ? [...others, ...DEFAULT_SUPPORT_MESSAGES.map((m) => ({ ...m, userId: uid }))]
          : others;
      broadcastSupportMessages(next);
      return next;
    });
    showToast(`Cleared personal chat for ${uid}.`);
  };

  useEffect(() => {
    setPwaGuideTab(platform);
  }, [platform]);

  useEffect(() => {
    if (typeof window === 'undefined' || isInIframe || isInstalled) return;
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('install') === '1') {
        setActiveModal('download');
        params.delete('install');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore URL parsing errors
    }
  }, [isInIframe, isInstalled]);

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
    ? Number((activePlan.maxRounds * activePlan.taskReward).toFixed(2))
    : 0;
  const remainingPlanProfitToday = activePlan
    ? Math.max(0, Number((dailyReturnAmount - todayTaskIncome).toFixed(2)))
    : 0;
  const todayPlanEarnedRef = React.useRef<number>(todayTaskIncome);
  todayPlanEarnedRef.current = todayTaskIncome;

  const getRanchTaskEffectiveReward = (task: RanchTaskItem): number => {
    if (!activePlan) return task.reward;
    if (remainingPlanProfitToday <= 0 || earningsClaimedToday) return 0;
    const enabledWeight = ranchTasks
      .filter((t) => t.enabled)
      .reduce((sum, t) => sum + Math.max(0.01, t.reward), 0);
    if (enabledWeight <= 0) return 0;
    const proportional = Number(((Math.max(0.01, task.reward) / enabledWeight) * dailyReturnAmount).toFixed(2));
    return Math.min(proportional, remainingPlanProfitToday);
  };

  const activePlanName = activePlan ? activePlan.name : 'No Active Plan';
  const activeStockText = activePlan
    ? activePlan.stockLabel
    : hasDeposited
    ? '0 Goats — Select & activate a plan below'
    : '0 Goats — Select a plan to view details';

  const visibleTiers = tiers.filter((t) => t.enabled && t.category === incomeTab);
  const selectedTier =
    tiers.find((t) => t.id === selectedTierId && t.enabled) ||
    visibleTiers[0] ||
    tiers.find((t) => t.enabled) ||
    null;

  const openDepositFlow = (presetAmount?: number) => {
    setActiveModal(null);
    setWalletMode('recharge');
    if (presetAmount && presetAmount > 0) {
      setAmountInput(String(presetAmount));
    } else if (!amountInput || parseFloat(amountInput) < siteConfig.minDeposit) {
      setAmountInput(String(Math.max(siteConfig.minDeposit, 150)));
    }
    navigateTo('deposit');
  };

  const openWithdrawFlow = () => {
    setActiveModal(null);
    setWalletMode('withdraw');
    setAmountInput(String(Math.max(siteConfig.minWithdraw, 20)));
    const firstBound = userProfile.boundAccounts[0];
    if (firstBound) {
      setSelectedGatewayId(firstBound.gatewayId);
      setWithdrawAccountName(firstBound.accountName);
      setWithdrawAccountNumber(firstBound.accountNumber);
    }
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
      const cooldownMs =
        Math.max(1, Number(siteConfig.dailySpinCooldownHours ?? 24) || 24) * 60 * 60 * 1000;
      const spinCooldownElapsed = lastSpinAt === null || Date.now() - lastSpinAt >= cooldownMs;
      if (spinCooldownElapsed && checkedInToday && lastSpinAt !== null) {
        setCheckedInToday(false);
      }
      if (lastTaskDate !== todayKey) {
        setLastTaskDate(todayKey);
        setFeedingRoundsDone(0);
        setTodayTaskIncome(0);
        setEarningsClaimedToday(false);
        if (spinCooldownElapsed) {
          setCheckedInToday(false);
        }
        setRanchTasks((prev) =>
          prev.map((t) => (t.status === 'completed' ? { ...t, status: 'ready' } : t))
        );
      }
    };
    window.addEventListener('focus', checkDayRollover);
    const interval = window.setInterval(checkDayRollover, 30000);
    return () => {
      window.removeEventListener('focus', checkDayRollover);
      window.clearInterval(interval);
      processingTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, [lastTaskDate, lastSpinAt, checkedInToday, siteConfig.dailySpinCooldownHours]);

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

    if (activePlan && (remainingPlanProfitToday <= 0 || earningsClaimedToday)) {
      showToast(
        `Today's exact plan profit limit (RM ${dailyReturnAmount.toFixed(2)}/day) is already credited!`
      );
      return;
    }

    const reward = activePlan
      ? Math.min(Number(activeTaskReward.toFixed(2)), remainingPlanProfitToday)
      : Number(activeTaskReward.toFixed(2));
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

      const safeCredit = activePlan
        ? Math.min(
            reward,
            Math.max(0, Number((dailyReturnAmount - todayPlanEarnedRef.current).toFixed(2)))
          )
        : reward;

      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const stamp = `${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

      setFeedingRoundsDone((prev) => Math.min(allowedMax, prev + 1));
      if (safeCredit > 0) {
        setWalletBalance((prev) => Number((prev + safeCredit).toFixed(2)));
        setTotalEarnings((prev) => Number((prev + safeCredit).toFixed(2)));
        setTodayTaskIncome((prev) => {
          const next = Number((prev + safeCredit).toFixed(2));
          return activePlan ? Math.min(dailyReturnAmount, next) : next;
        });
        setWorkRecords((prev) => [
          {
            id: String(Date.now()),
            timestamp: stamp,
            earning: safeCredit,
            planName: `${planLabel} · Task #${roundNumber}/${allowedMax}`,
            status: 'Completed'
          },
          ...prev
        ]);
        setTransactions((prev) => [
          {
            id: String(Date.now()),
            type: 'Task Reward',
            amount: safeCredit,
            method: `Daily Task #${roundNumber} (${planLabel})`,
            date: stamp.slice(0, 16),
            status: 'Approved'
          },
          ...prev
        ]);
        showToast(
          `Task #${roundNumber}/${allowedMax} completed! RM ${safeCredit.toFixed(2)} added to Wallet.`
        );
      } else {
        showToast(
          `Task #${roundNumber}/${allowedMax} logged. Daily RM ${dailyReturnAmount.toFixed(2)} cap already credited.`
        );
      }
    }, 3550);

    processingTimersRef.current = [t1, t2, t3, t4];
  };

  // Start specific Ranch Task in Working Hall (Shares exact daily plan profit budget — zero extra over-profit)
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

    const effectiveCredit = getRanchTaskEffectiveReward(target);

    setRanchTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) return { ...t, status: 'completed' };
        if (taskId === 't3' && t.id === 't4' && t.status === 'locked') {
          return { ...t, status: 'ready', lockText: undefined };
        }
        return t;
      })
    );

    if (effectiveCredit > 0) {
      setWalletBalance((prev) => Number((prev + effectiveCredit).toFixed(2)));
      setTotalEarnings((prev) => Number((prev + effectiveCredit).toFixed(2)));
      setTodayTaskIncome((prev) => {
        const next = Number((prev + effectiveCredit).toFixed(2));
        return activePlan ? Math.min(dailyReturnAmount, next) : next;
      });
      setTransactions((prev) => [
        {
          id: String(Date.now()),
          type: 'Task Reward',
          amount: effectiveCredit,
          method: `${target.title} (Plan Duty)`,
          date: 'Just now',
          status: 'Approved'
        },
        ...prev
      ]);
      showToast(
        `${target.title} completed! RM ${effectiveCredit.toFixed(2)} credited within plan quota.`
      );
    } else {
      showToast(
        `${target.title} checked! Daily plan limit (RM ${dailyReturnAmount.toFixed(2)}) already earned today.`
      );
    }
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
    const remainingYield = Math.max(0, Number((dailyReturnAmount - todayTaskIncome).toFixed(2)));
    if (earningsClaimedToday || remainingYield <= 0) {
      setEarningsClaimedToday(true);
      showToast(
        `Today's exact plan profit (RM ${dailyReturnAmount.toFixed(2)}) is already fully credited!`
      );
      return;
    }
    setEarningsClaimedToday(true);
    setWalletBalance((prev) => Number((prev + remainingYield).toFixed(2)));
    setTotalEarnings((prev) => Number((prev + remainingYield).toFixed(2)));
    setTodayTaskIncome(dailyReturnAmount);
    setTransactions((prev) => [
      {
        id: String(Date.now()),
        type: 'Task Reward',
        amount: remainingYield,
        method: `${activePlan.name} Remaining Daily Yield`,
        date: 'Today',
        status: 'Approved'
      },
      ...prev
    ]);
    showToast(
      `Claimed remaining RM ${remainingYield.toFixed(2)} (Total today: RM ${dailyReturnAmount.toFixed(2)}).`
    );
  };

  const handleDailyCheckIn = (prizeAmount?: number) => {
    if (siteConfig.dailySpinEnabled === false) {
      showToast('VIP Bonus Spin is currently paused by Admin.');
      return;
    }
    const allowDailyMode = siteConfig.dailySpinAllowDailyMode === true;
    const spinMode =
      siteConfig.dailySpinMode === 'daily_vip' && allowDailyMode ? 'daily_vip' : 'per_plan';
    const vipOnly = siteConfig.dailySpinVipOnly !== false;
    const isVipMember = Boolean(hasDeposited && activePlan && activePlan.minAmount > 0);
    if (siteConfig.dailySpinMode === 'daily_vip' && !allowDailyMode) {
      showToast('Daily Spin is currently closed by Admin. Only Paid Plan Spin (1 per plan) is active.');
      return;
    }
    if (vipOnly && !isVipMember) {
      showToast(
        'Premium Users Only! Buy a paid plan (R1–R3) to unlock Bonus Spin. Free plan cannot spin.'
      );
      return;
    }

    const now = Date.now();
    const cooldownHours = Math.max(1, Number(siteConfig.dailySpinCooldownHours ?? 24) || 24);
    const cooldownMs = cooldownHours * 60 * 60 * 1000;

    if (spinMode === 'per_plan') {
      if (spinCredits <= 0) {
        showToast(
          'No spin ticket left! Buy another paid plan to unlock 1 new VIP Bonus Spin.'
        );
        return;
      }
    } else if (lastSpinAt !== null && now - lastSpinAt < cooldownMs) {
      const remSec = Math.ceil((lastSpinAt + cooldownMs - now) / 1000);
      const hrs = Math.floor(remSec / 3600);
      const mins = Math.floor((remSec % 3600) / 60);
      showToast(
        `Next VIP Bonus Spin available in ${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m (once every ${cooldownHours}h).`
      );
      return;
    }

    const realPrizes =
      Array.isArray(siteConfig.dailySpinRealPrizes) &&
      siteConfig.dailySpinRealPrizes.length > 0 &&
      siteConfig.dailySpinRealPrizes.every((n) => typeof n === 'number' && !isNaN(n) && n >= 0)
        ? siteConfig.dailySpinRealPrizes
        : [1, 2, 3, 4, 5];

    // Strictly validate reward against the configured real winnable prize list (never showcase prizes)
    const requestedVal =
      typeof prizeAmount === 'number' && !isNaN(prizeAmount) && prizeAmount >= 0
        ? prizeAmount
        : realPrizes[Math.floor(Math.random() * realPrizes.length)];
    const matchedPrize = realPrizes.find((p) => Math.abs(p - requestedVal) < 0.01);
    const bonus = Number((matchedPrize ?? realPrizes[0] ?? 1).toFixed(2));

    const spinNumber = totalSpinsUsed + 1;
    setLastSpinAt(now);
    setCheckedInToday(true);
    setCheckInStreak((s) => s + 1);
    setTotalSpinsUsed((c) => c + 1);
    if (spinMode === 'per_plan') {
      setSpinCredits((c) => Math.max(0, c - 1));
    }
    setLastLuckBonus(bonus);
    setWalletBalance((prev) => Number((prev + bonus).toFixed(2)));
    setTotalEarnings((prev) => Number((prev + bonus).toFixed(2)));
    setTransactions((prev) => [
      {
        id: String(now),
        type: 'Task Reward',
        amount: bonus,
        method:
          spinMode === 'per_plan'
            ? `VIP Plan Bonus Spin #${spinNumber}`
            : `VIP Daily Spin · #${spinNumber}`,
        date: 'Just now',
        status: 'Approved'
      },
      ...prev
    ]);
    showToast(
      spinMode === 'per_plan'
        ? `VIP Spin Won RM ${bonus.toFixed(2)}! Remaining spins: ${Math.max(0, spinCredits - 1)}.`
        : `VIP Spin Won RM ${bonus.toFixed(2)}! Next spin in ${cooldownHours}h.`
    );
  };

  const computeOldPlanCloseReturn = (oldPlan: InvestmentTier, unclaimedProfitToday: number) => {
    const fixedOverride =
      typeof oldPlan.closeReturnBonus === 'number' && oldPlan.closeReturnBonus > 0
        ? oldPlan.closeReturnBonus
        : null;
    if (fixedOverride !== null) {
      return Number(fixedOverride.toFixed(2));
    }
    const pct = siteConfig.planCloseReturnPercent ?? 100;
    const capitalReturn = (oldPlan.minAmount * pct) / 100;
    return Number(Math.max(0, capitalReturn + unclaimedProfitToday).toFixed(2));
  };

  const activateOrAutoBuyTier = (tier: InvestmentTier) => {
    if (tier.locked) {
      showToast(`${tier.name} is currently locked for future release. Admin can unlock it anytime.`);
      return;
    }
    if (walletBalance < tier.minAmount) {
      setSelectedTierId(tier.id);
      setActiveModal('planDetails');
      return;
    }

    const oldPlan = activePlanId ? tiers.find((t) => t.id === activePlanId) || null : null;
    const isSwitchingPlan = Boolean(oldPlan && oldPlan.id !== tier.id);
    const oldDailyCap = oldPlan ? Number((oldPlan.maxRounds * oldPlan.taskReward).toFixed(2)) : 0;
    const oldUnclaimedProfit =
      oldPlan && oldPlan.minAmount > 0
        ? Math.max(0, Number((oldDailyCap - todayTaskIncome).toFixed(2)))
        : 0;
    const closeReturnAmount =
      isSwitchingPlan && oldPlan && (oldPlan.minAmount > 0 || (oldPlan.closeReturnBonus ?? 0) > 0)
        ? computeOldPlanCloseReturn(oldPlan, oldUnclaimedProfit)
        : 0;
    const isAutoReturn = siteConfig.planCloseAutoReturnEnabled !== false;
    const nowLabel = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    setSelectedTierId(tier.id);

    const balanceDelta =
      (closeReturnAmount > 0 && isAutoReturn ? closeReturnAmount : 0) - tier.minAmount;
    if (balanceDelta !== 0) {
      setWalletBalance((prev) => Number(Math.max(0, prev + balanceDelta).toFixed(2)));
    }
    if (closeReturnAmount > 0 && isAutoReturn) {
      setTotalEarnings((prev) => Number((prev + closeReturnAmount).toFixed(2)));
    }

    setLivestockValue((prev) =>
      Number(Math.max(0, prev - (oldPlan?.minAmount || 0) + tier.minAmount).toFixed(2))
    );
    const validDays = getPlanValidityDays(tier);
    const activatedMs = Date.now();
    const expiresMs = activatedMs + validDays * 86400000;
    setHasDeposited(true);
    setActivePlanId(tier.id);
    setPlanActivatedAt(activatedMs);
    setPlanExpiresAt(expiresMs);
    setFeedingRoundsDone(0);
    setTodayTaskIncome(0);
    setEarningsClaimedToday(false);

    const spinsAwarded =
      tier.minAmount > 0 && siteConfig.dailySpinEnabled !== false
        ? Math.max(0, Math.floor(Number(siteConfig.spinsPerPlanPurchase ?? 1) || 0))
        : 0;
    if (spinsAwarded > 0) {
      setSpinCredits((prev) => prev + spinsAwarded);
    }

    const newTxList: WalletTransaction[] = [
      {
        id: `INV-${Date.now()}`,
        type: 'Investment',
        amount: tier.minAmount,
        method: tier.name,
        date: 'Just now',
        status: 'Approved',
        reference: isSwitchingPlan && oldPlan ? `Closed ${oldPlan.name}` : undefined
      }
    ];

    if (isSwitchingPlan && oldPlan && closeReturnAmount > 0) {
      const returnRecordId = `PCR-${Date.now()}`;
      const returnRecord: PlanUpgradeReturnRecord = {
        id: returnRecordId,
        userId: userProfile.memberId,
        fullName: userProfile.fullName,
        oldPlanId: oldPlan.id,
        oldPlanName: oldPlan.name,
        oldPlanAmount: oldPlan.minAmount,
        unclaimedProfit: oldUnclaimedProfit,
        newPlanId: tier.id,
        newPlanName: tier.name,
        returnAmount: closeReturnAmount,
        status: isAutoReturn ? 'auto-returned' : 'pending',
        mode: isAutoReturn ? 'auto' : 'admin',
        note: isAutoReturn
          ? `Auto-returned on closing ${oldPlan.name} -> ${tier.name}`
          : `Pending Admin release after closing ${oldPlan.name} -> ${tier.name}`,
        createdAt: nowLabel,
        processedAt: isAutoReturn ? nowLabel : undefined
      };
      setPlanUpgradeReturns((prev) => [returnRecord, ...prev]);

      newTxList.unshift({
        id: returnRecordId,
        type: 'Plan Close Return',
        amount: closeReturnAmount,
        method: `${oldPlan.name} Closed`,
        date: 'Just now',
        status: isAutoReturn ? 'Approved' : 'Pending',
        reference: returnRecordId
      });
    }

    setTransactions((prev) => [...newTxList, ...prev]);
    setActiveModal(null);

    const spinMsg =
      spinsAwarded > 0 ? ` +${spinsAwarded} VIP Spin ticket${spinsAwarded > 1 ? 's' : ''} unlocked!` : '';
    const validMsg = ` Valid until ${formatValidDate(expiresMs)} (${validDays} ${validDays === 1 ? 'day' : 'days'}).`;
    if (isSwitchingPlan && oldPlan && closeReturnAmount > 0) {
      if (isAutoReturn) {
        showToast(
          `${oldPlan.name} closed! RM ${closeReturnAmount.toFixed(2)} return bonus auto-credited & ${tier.name} activated.${validMsg}${spinMsg}`
        );
      } else {
        showToast(
          `${oldPlan.name} closed! RM ${closeReturnAmount.toFixed(2)} return bonus sent to Admin. ${tier.name} is now active.${validMsg}${spinMsg}`
        );
      }
    } else {
      showToast(
        `${tier.name} activated! ${tier.maxRounds} daily tasks (RM ${(tier.maxRounds * tier.taskReward).toFixed(2)}/day) ready.${validMsg}${spinMsg}`
      );
    }
  };

  const handlePlanCardClick = (tier: InvestmentTier) => {
    setSelectedTierId(tier.id);
    if (activePlanId === tier.id) {
      setActiveModal('planDetails');
      return;
    }
    if (tier.locked) {
      showToast(`${tier.name} is locked right now (coming soon).`);
      setActiveModal('planDetails');
      return;
    }
    const currentlyActivePlan = activePlanId ? tiers.find((t) => t.id === activePlanId) || null : null;
    const isSwitchingPaidPlan = Boolean(currentlyActivePlan && currentlyActivePlan.minAmount > 0);
    // If switching from an active paid plan, show Plan Details with Old Plan Close Return summary first
    if (!isSwitchingPaidPlan && tier.minAmount > 0 && walletBalance >= tier.minAmount) {
      activateOrAutoBuyTier(tier);
      return;
    }
    setActiveModal('planDetails');
  };

  const handleConfirmInvestment = () => {
    if (!selectedTier) return;
    if (selectedTier.locked) {
      showToast(`${selectedTier.name} is currently locked for future release.`);
      return;
    }
    if (walletBalance < selectedTier.minAmount) {
      showToast(`Insufficient wallet balance! Need RM ${selectedTier.minAmount.toLocaleString()}.`);
      return;
    }
    activateOrAutoBuyTier(selectedTier);
  };

  const enabledGateways = gateways.filter((g) => g.enabled);
  const activeGateway =
    enabledGateways.find((g) => g.id === selectedGatewayId) || enabledGateways[0] || gateways[0];

  const boundForActiveGateway = activeGateway
    ? userProfile.boundAccounts.find((b) => b.gatewayId === activeGateway.id) || null
    : null;

  const handleSaveProfileInfo = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = profileNameInput.trim();
    const cleanEmail = profileEmailInput.trim();
    const cleanPhone = profilePhoneInput.trim();

    if (!cleanName) {
      showToast('Please enter your full name.');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showToast('Please enter a valid email address.');
      return;
    }

    setUserProfile((prev) => ({
      ...prev,
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone || prev.phone
    }));
    showToast('Profile & email settings saved!');
  };

  const handleChangeLoginPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentLoginPass !== userProfile.loginPassword) {
      showToast('Current login password is incorrect.');
      return;
    }
    if (newLoginPass.trim().length < 6) {
      showToast('New login password must be at least 6 characters.');
      return;
    }
    if (newLoginPass !== confirmLoginPass) {
      showToast('New login passwords do not match.');
      return;
    }
    setUserProfile((prev) => ({ ...prev, loginPassword: newLoginPass }));
    setCurrentLoginPass('');
    setNewLoginPass('');
    setConfirmLoginPass('');
    showToast('Login password updated successfully!');
  };

  const handleChangeFundPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (userProfile.fundPassword && currentFundPass !== userProfile.fundPassword) {
      showToast('Current fund password is incorrect.');
      return;
    }
    if (newFundPass.trim().length < 4) {
      showToast('Fund password must be at least 4 characters.');
      return;
    }
    if (newFundPass !== confirmFundPass) {
      showToast('New fund passwords do not match.');
      return;
    }
    setUserProfile((prev) => ({ ...prev, fundPassword: newFundPass }));
    setCurrentFundPass('');
    setNewFundPass('');
    setConfirmFundPass('');
    showToast(
      userProfile.fundPassword
        ? 'Fund password updated successfully!'
        : 'Fund password set successfully!'
    );
  };

  const handleBindPaymentAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const targetGateway = enabledGateways.find((g) => g.id === bindGatewayId);
    if (!targetGateway) {
      showToast('Please select a payment gateway to bind.');
      return;
    }
    const alreadyBound = userProfile.boundAccounts.some(
      (b) => b.gatewayId === targetGateway.id
    );
    if (alreadyBound) {
      showToast(
        `${targetGateway.name} is already bound and locked. You cannot bind the same gateway again.`
      );
      return;
    }
    const cleanHolder = bindAccountName.trim();
    const cleanNumber = bindAccountNumber.trim();
    if (!cleanHolder || cleanNumber.length < 4) {
      showToast('Enter valid recipient full name and account/eWallet number.');
      return;
    }

    const boundAt = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const newBinding: BoundPaymentAccount = {
      id: `BND-${Date.now()}`,
      gatewayId: targetGateway.id,
      gatewayName: targetGateway.name,
      provider: targetGateway.provider,
      accountName: cleanHolder,
      accountNumber: cleanNumber,
      boundAt
    };

    const nextBound = [...userProfile.boundAccounts, newBinding];
    setUserProfile((prev) => ({
      ...prev,
      boundAccounts: nextBound
    }));
    setBindAccountName('');
    setBindAccountNumber('');

    const boundIds = new Set(nextBound.map((b) => b.gatewayId));
    const nextFreeGw = enabledGateways.find((g) => !boundIds.has(g.id));
    if (nextFreeGw) {
      setBindGatewayId(nextFreeGw.id);
    }
    if (activeGateway?.id === targetGateway.id) {
      setWithdrawAccountName(cleanHolder);
      setWithdrawAccountNumber(cleanNumber);
    }
    showToast(`${targetGateway.name} bound & locked! Same gateway cannot be bound again.`);
  };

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
    const chosenBoundAcc = selectedBoundAccId
      ? userProfile.boundAccounts.find((b) => b.id === selectedBoundAccId) || null
      : null;
    const activeBoundAcc = chosenBoundAcc || boundForActiveGateway || userProfile.boundAccounts[0] || null;
    const methodLabel = activeBoundAcc ? activeBoundAcc.gatewayName : (activeGateway ? activeGateway.name : 'DuitNow / Bank Transfer');
    const holderName = activeBoundAcc
      ? activeBoundAcc.accountName
      : withdrawAccountName.trim();
    const accountNum = activeBoundAcc
      ? activeBoundAcc.accountNumber
      : withdrawAccountNumber.trim();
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
      showToast('Please bind your payment account in My → Payment Bind or enter account details.');
      return;
    }
    if (userProfile.fundPassword && withdrawFundPassword !== userProfile.fundPassword) {
      showToast('Incorrect fund password. Check My → Profile Settings.');
      return;
    }
    if (!withdrawFundPassword.trim()) {
      showToast('Please enter your fund password.');
      return;
    }

    const reqId = `REQ-${Date.now()}`;
    const payoutRef = `${holderName} · ${accountNum}`;
    setWalletBalance((prev) => Number((prev - val).toFixed(2)));
    setRequests((prev) => [
      {
        id: reqId,
        userId: userProfile.memberId,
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
    setWithdrawFundPassword('');
    showToast(`Withdrawal of RM ${val.toFixed(2)} submitted for Admin review!`);
    navigateTo('profile');
  };

  const handleCompleteGatewayPayment = (
    gateway: PaymentGateway,
    referenceNote: string,
    mode: 'completed' | 'pending' = 'pending',
    receiptImage?: string
  ): string | null => {
    if (!pendingPaymentOrder) return null;
    const val = pendingPaymentOrder.amount;
    const refText = referenceNote.trim();
    const hasProof = refText.length >= 6 || Boolean(receiptImage);
    if (!hasProof) {
      showToast('Payment proof required: upload receipt screenshot or enter Reference No.');
      return null;
    }

    const displayRef = refText || `RECEIPT-${pendingPaymentOrder.orderId}`;
    const nowStamp = new Date().toLocaleString('en-GB', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    const reqId = `REQ-${Date.now()}`;
    const mustWaitApproval = mode === 'pending' || siteConfig.requireDepositApproval;

    if (mustWaitApproval) {
      const nextReq: DepositWithdrawRequest = {
        id: reqId,
        orderId: pendingPaymentOrder.orderId,
        userId: userProfile.memberId,
        type: 'deposit',
        amount: val,
        method: gateway.name,
        status: 'pending',
        date: nowStamp,
        reference: displayRef,
        receiptImage
      };
      const nextReqs = [nextReq, ...requests];
      setRequests(nextReqs);
      setTransactions((prev) => [
        {
          id: reqId,
          type: 'Recharge',
          amount: val,
          method: gateway.name,
          date: nowStamp,
          status: 'Pending',
          reference: displayRef
        },
        ...prev
      ]);
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
          ch.postMessage({ type: 'requests_sync', requests: nextReqs });
          ch.close();
        }
      } catch {
        // ignore broadcast errors
      }
      showToast(`Proof submitted for RM ${val.toFixed(2)}. Tracking settlement live!`);
      return reqId;
    }

    setWalletBalance((prev) => Number((prev + val).toFixed(2)));
    setHasDeposited(true);
    const approvedReq: DepositWithdrawRequest = {
      id: reqId,
      orderId: pendingPaymentOrder.orderId,
      userId: userProfile.memberId,
      type: 'deposit',
      amount: val,
      method: gateway.name,
      status: 'approved',
      date: nowStamp,
      reference: displayRef,
      receiptImage
    };
    const nextReqs = [approvedReq, ...requests];
    setRequests(nextReqs);
    setTransactions((prev) => [
      {
        id: reqId,
        type: 'Recharge',
        amount: val,
        method: gateway.name,
        date: nowStamp,
        status: 'Approved',
        reference: displayRef
      },
      ...prev
    ]);
    showToast(`Verified: RM ${val.toFixed(2)} credited via ${gateway.name}!`);
    return reqId;
  };

  // ==================== SERVER-AUTHORITATIVE MERCHANT PAYMENT SYNC ====================
  const handleServerOrderPaid = (order: ServerMerchantOrder) => {
    if (order.status !== 'paid') return;

    const existingReq = requests.find(
      (r) => r.orderId === order.orderId && r.type === 'deposit'
    );
    const alreadyCredited = Boolean(
      existingReq?.status === 'approved' || order.userWalletCreditedAt
    );

    const nowStamp = new Date().toLocaleString('en-GB', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
    const reqId = existingReq?.id || order.requestId || `REQ-${Date.now()}`;

    if (!alreadyCredited) {
      let updatedBal: number | undefined;
      if (order.userId === userProfile.memberId && !activeUserDeleted) {
        updatedBal = Number((walletBalance + order.amount).toFixed(2));
        setWalletBalance(updatedBal);
        setHasDeposited(true);
      } else {
        const target = managedUsers.find((u) => u.id === order.userId);
        updatedBal = target
          ? Number((target.walletBalance + order.amount).toFixed(2))
          : undefined;
        setManagedUsers((prev) =>
          prev.map((u) =>
            u.id === order.userId
              ? { ...u, walletBalance: Number((u.walletBalance + order.amount).toFixed(2)) }
              : u
          )
        );
      }

      const nextReqs: DepositWithdrawRequest[] = existingReq
        ? requests.map((r) =>
            r.id === existingReq.id ? { ...r, status: 'approved' as const } : r
          )
        : [
            {
              id: reqId,
              orderId: order.orderId,
              userId: order.userId,
              type: 'deposit',
              amount: order.amount,
              method: order.gatewayName,
              status: 'approved',
              date: nowStamp,
              reference: order.reference
            },
            ...requests
          ];

      setRequests(nextReqs);
      setTransactions((prev) => {
        const hasTx = prev.some((t) => t.id === reqId);
        if (hasTx) {
          return prev.map((t) =>
            t.id === reqId ? { ...t, status: 'Approved' as const } : t
          );
        }
        return [
          {
            id: reqId,
            type: 'Recharge',
            amount: order.amount,
            method: order.gatewayName,
            date: nowStamp,
            status: 'Approved',
            reference: order.reference
          },
          ...prev
        ];
      });

      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
          ch.postMessage({
            type: 'requests_sync',
            requests: nextReqs,
            approvedReqId: reqId,
            approvedUserId: order.userId,
            newWalletBalance: updatedBal
          });
          ch.close();
        }
      } catch {
        // ignore broadcast errors
      }

      void ackServerOrderCredit(order.orderId);
      showToast(
        `Payment confirmed! +RM ${order.amount.toFixed(2)} credited via ${order.gatewayName}.`
      );
    }
  };

  const handleServerOrderSynced = (order: ServerMerchantOrder) => {
    if (order.status === 'paid') {
      handleServerOrderPaid(order);
      return;
    }
    if (order.status === 'rejected') {
      const existingReq = requests.find(
        (r) => r.orderId === order.orderId && r.type === 'deposit'
      );
      if (existingReq && existingReq.status === 'pending') {
        const nextReqs = requests.map((r) =>
          r.id === existingReq.id ? { ...r, status: 'rejected' as const } : r
        );
        setRequests(nextReqs);
        setTransactions((prev) =>
          prev.map((tx) =>
            tx.id === existingReq.id ? { ...tx, status: 'Rejected' as const } : tx
          )
        );
      }
    }
  };

  // ==================== ADMIN ACTION HANDLERS ====================
  const handleApproveRequest = (reqId: string) => {
    const req = requests.find((r) => r.id === reqId);
    if (!req || req.status !== 'pending') return;

    if (req.type === 'deposit' && req.orderId && merchantAdminToken) {
      void approveAdminServerOrder(merchantAdminToken, req.orderId);
    }

    const nextReqs = requests.map((r) =>
      r.id === reqId ? { ...r, status: 'approved' as const } : r
    );
    const nextTxs = transactions.map((tx) =>
      tx.id === reqId ? { ...tx, status: 'Approved' as const } : tx
    );

    setRequests(nextReqs);
    setTransactions(nextTxs);

    if (req.type === 'deposit') {
      let updatedBal: number | undefined;
      if (req.userId === userProfile.memberId && !activeUserDeleted) {
        updatedBal = Number((walletBalance + req.amount).toFixed(2));
        setWalletBalance(updatedBal);
        setHasDeposited(true);
      } else {
        const target = managedUsers.find((u) => u.id === req.userId);
        updatedBal = target ? Number((target.walletBalance + req.amount).toFixed(2)) : undefined;
        setManagedUsers((prev) =>
          prev.map((u) =>
            u.id === req.userId
              ? { ...u, walletBalance: Number((u.walletBalance + req.amount).toFixed(2)) }
              : u
          )
        );
      }
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
          ch.postMessage({
            type: 'requests_sync',
            requests: nextReqs,
            approvedReqId: reqId,
            approvedUserId: req.userId,
            newWalletBalance: updatedBal
          });
          ch.close();
        }
      } catch {
        // ignore broadcast errors
      }
      showToast(`Approved deposit RM ${req.amount.toFixed(2)}! Auto-balance tracker synced.`);
    } else {
      showToast(`Approved withdrawal RM ${req.amount.toFixed(2)}.`);
    }
  };

  const handleRejectRequest = (reqId: string) => {
    const req = requests.find((r) => r.id === reqId);
    if (!req || req.status !== 'pending') return;

    if (req.type === 'deposit' && req.orderId && merchantAdminToken) {
      void rejectAdminServerOrder(merchantAdminToken, req.orderId);
    }

    const nextReqs = requests.map((r) =>
      r.id === reqId ? { ...r, status: 'rejected' as const } : r
    );
    setRequests(nextReqs);
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === reqId ? { ...tx, status: 'Rejected' } : tx))
    );

    if (req.type === 'withdraw') {
      if (req.userId === userProfile.memberId && !activeUserDeleted) {
        setWalletBalance((prev) => Number((prev + req.amount).toFixed(2)));
      } else {
        setManagedUsers((prev) =>
          prev.map((u) =>
            u.id === req.userId
              ? { ...u, walletBalance: Number((u.walletBalance + req.amount).toFixed(2)) }
              : u
          )
        );
      }
    }
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
        ch.postMessage({
          type: 'requests_sync',
          requests: nextReqs,
          rejectedReqId: reqId
        });
        ch.close();
      }
    } catch {
      // ignore broadcast errors
    }
    showToast(`Rejected ${req.type} request RM ${req.amount.toFixed(2)}.`);
  };

  const handleAdminCreditDebit = (amount: number, mode: 'credit' | 'debit', targetUserId?: string) => {
    if (amount <= 0) {
      showToast('Enter a valid amount above 0.');
      return;
    }
    const uid = targetUserId || userProfile.memberId;
    if (uid === userProfile.memberId && !activeUserDeleted) {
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
        showToast(`Credited RM ${amount.toFixed(2)} to ${uid}.`);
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
        showToast(`Debited RM ${amount.toFixed(2)} from ${uid}.`);
      }
      return;
    }

    setManagedUsers((prev) =>
      prev.map((u) => {
        if (u.id !== uid) return u;
        const nextBalance =
          mode === 'credit'
            ? Number((u.walletBalance + amount).toFixed(2))
            : Number(Math.max(0, u.walletBalance - amount).toFixed(2));
        return { ...u, walletBalance: nextBalance };
      })
    );
    showToast(
      mode === 'credit'
        ? `Credited RM ${amount.toFixed(2)} to ${uid}.`
        : `Debited RM ${amount.toFixed(2)} from ${uid}.`
    );
  };

  const handleAdminToggleBanUser = (userId: string, reason?: string) => {
    let nextStatus: 'active' | 'banned' = 'banned';
    setManagedUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        nextStatus = u.status === 'banned' ? 'active' : 'banned';
        return {
          ...u,
          status: nextStatus,
          banReason:
            nextStatus === 'banned'
              ? reason?.trim() || 'Suspended by RGF Admin for policy review.'
              : undefined
        };
      })
    );
    showToast(
      nextStatus === 'banned'
        ? `User ${userId} has been banned.`
        : `User ${userId} has been unbanned.`
    );
  };

  const handleAdminDeleteUser = (userId: string) => {
    setManagedUsers((prev) => prev.filter((u) => u.id !== userId));
    setSupportMessages((prev) => {
      const next = prev.filter((m) => (m.userId || userProfile.memberId) !== userId);
      broadcastSupportMessages(next);
      return next;
    });
    setRequests((prev) => prev.filter((r) => r.userId !== userId));
    if (userId === userProfile.memberId) {
      setActiveUserDeleted(true);
      setWalletBalance(0);
      setLivestockValue(0);
      setTotalEarnings(0);
      setTodayTaskIncome(0);
      setHasDeposited(false);
      setActivePlanId(null);
      setFeedingRoundsDone(0);
      setWorkRecords([]);
      setTransactions([]);
    }
    showToast(`Deleted user ${userId}.`);
  };

  const handleAdminCreateUser = (
    fullName: string,
    email: string,
    phone: string,
    initialBalance: number
  ) => {
    const cleanName = fullName.trim();
    if (!cleanName) {
      showToast('Enter user full name.');
      return;
    }
    const newId = `RGF-${Math.floor(1000 + Math.random() * 9000)}`;
    const newUser: ManagedUser = {
      id: newId,
      fullName: cleanName,
      email: email.trim(),
      phone: phone.trim() || '+60',
      walletBalance: Math.max(0, Number(initialBalance) || 0),
      totalEarnings: 0,
      activePlanId: null,
      status: 'active',
      createdAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    };
    setManagedUsers((prev) => [newUser, ...prev]);
    const welcomeMsg: SupportChatMessage = {
      id: `msg-${Date.now()}`,
      userId: newId,
      sender: 'admin',
      senderName: 'RGF Live Support Admin',
      text: `Hello ${cleanName}! Welcome to RGF Royal Goat Farm support desk.`,
      timestamp: 'Now',
      readByAdmin: true,
      readByUser: false
    };
    setSupportMessages((prev) => {
      const next = [...prev, welcomeMsg];
      broadcastSupportMessages(next);
      return next;
    });
    showToast(`Created user ${cleanName} (${newId}).`);
  };

  const handleAdminUpdateUserFull = (userId: string, patch: AdminUserFullPatch) => {
    setManagedUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        return {
          ...u,
          fullName: patch.fullName,
          email: patch.email,
          phone: patch.phone,
          walletBalance: patch.walletBalance,
          totalEarnings: patch.totalEarnings,
          activePlanId: patch.activePlanId,
          status: patch.status,
          banReason: patch.status === 'banned' ? patch.banReason : undefined,
          loginPassword: patch.loginPassword ?? u.loginPassword,
          fundPassword: patch.fundPassword ?? u.fundPassword,
          referralCode: patch.referralCode ?? u.referralCode,
          validReferralsCount: patch.validReferralsCount,
          teamSizeCount: patch.teamSizeCount,
          managementRole: patch.managementRole,
          spinCredits: patch.spinCredits,
          totalSpinsUsed: patch.totalSpinsUsed
        };
      })
    );

    if (userId === userProfile.memberId) {
      setUserProfile((prev) => ({
        ...prev,
        fullName: patch.fullName,
        email: patch.email,
        phone: patch.phone,
        loginPassword: patch.loginPassword ?? prev.loginPassword,
        fundPassword: patch.fundPassword ?? prev.fundPassword
      }));
      setProfileNameInput(patch.fullName);
      setProfileEmailInput(patch.email);
      setProfilePhoneInput(patch.phone);
      setWalletBalance(patch.walletBalance);
      setTotalEarnings(patch.totalEarnings);
      setActivePlanId(patch.activePlanId);
      setSpinCredits(patch.spinCredits);
      setTotalSpinsUsed(patch.totalSpinsUsed);
      if (patch.activePlanId) {
        const planObj = tiers.find((t) => t.id === patch.activePlanId);
        setHasDeposited(true);
        if (planObj && planObj.minAmount > 0) {
          setLivestockValue(planObj.minAmount);
        }
      } else {
        setHasDeposited(patch.walletBalance > 0);
      }
    }

    showToast(`Saved all changes for ${patch.fullName} (${userId})!`);
  };

  const handleAdminSwitchActiveUser = (userId: string) => {
    const target = managedUsers.find((u) => u.id === userId);
    if (!target) return;
    setActiveUserDeleted(false);
    setUserProfile((prev) => ({
      ...prev,
      memberId: target.id,
      fullName: target.fullName,
      email: target.email,
      phone: target.phone
    }));
    setProfileNameInput(target.fullName);
    setProfileEmailInput(target.email);
    setProfilePhoneInput(target.phone);
    setWalletBalance(target.walletBalance);
    setTotalEarnings(target.totalEarnings);
    setActivePlanId(target.activePlanId);
    setHasDeposited(target.walletBalance > 0 || Boolean(target.activePlanId));
    setSpinCredits(target.spinCredits ?? 0);
    setTotalSpinsUsed(target.totalSpinsUsed ?? 0);
    showToast(`Switched user preview to ${target.fullName} (${target.id}).`);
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
      const bonusSpins =
        target && target.minAmount > 0 && siteConfig.dailySpinEnabled !== false
          ? Math.max(0, Math.floor(Number(siteConfig.spinsPerPlanPurchase ?? 1) || 0))
          : 0;
      if (bonusSpins > 0) {
        setSpinCredits((prev) => prev + bonusSpins);
      }
      showToast(
        `Assigned ${target?.name || 'plan'} (${target?.maxRounds || 0} tasks/day) to user${bonusSpins > 0 ? ` +${bonusSpins} VIP spin!` : '.'}`
      );
    } else {
      showToast('Revoked user active plan.');
    }
  };

  const handleAdminAdjustSpinCredits = (userId: string, mode: 'add1' | 'add3' | 'reset') => {
    if (userId === userProfile.memberId) {
      setSpinCredits((prev) => {
        const next = mode === 'reset' ? 0 : prev + (mode === 'add3' ? 3 : 1);
        return Math.max(0, next);
      });
    }
    setManagedUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const curr = u.spinCredits ?? 0;
        const next = mode === 'reset' ? 0 : curr + (mode === 'add3' ? 3 : 1);
        return { ...u, spinCredits: Math.max(0, next) };
      })
    );
    showToast(
      mode === 'reset'
        ? `Reset spin tickets to 0 for ${userId}.`
        : `Granted +${mode === 'add3' ? 3 : 1} VIP spin ticket(s) to ${userId}.`
    );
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
    setLastSpinAt(null);
    setSpinCredits(0);
    setTotalSpinsUsed(0);
    setCheckInStreak(0);
    setRanchTasks(DEFAULT_RANCH_TASKS);
    showToast('User account reset to RM 0.00 (No Deposit / Locked).');
  };

  const handleAdminResetDailyProgress = () => {
    setFeedingRoundsDone(0);
    setEarningsClaimedToday(false);
    setCheckedInToday(false);
    setLastSpinAt(null);
    setTodayTaskIncome(0);
    setRanchTasks((prev) =>
      prev.map((t) => (t.status === 'completed' ? { ...t, status: 'ready' } : t))
    );
    showToast('Reset daily feeding rounds, Working Hall tasks & spin cooldown.');
  };

  const handleRedeemCashCode = (rawCode: string) => {
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) {
      setCashCodeFeedback({
        ok: false,
        message: 'Please enter a valid Cash Code from RGF Admin.'
      });
      return;
    }
    const target = cashCodes.find((c) => c.code.trim().toUpperCase() === normalized);
    if (!target) {
      setCashCodeFeedback({
        ok: false,
        message: `Cash Code "${normalized}" not found. Verify the code and try again.`
      });
      return;
    }
    if (!target.enabled) {
      setCashCodeFeedback({
        ok: false,
        message: `Cash Code "${target.code}" is currently paused by RGF Admin.`
      });
      return;
    }
    if (target.usedCount >= target.maxUses) {
      setCashCodeFeedback({
        ok: false,
        message: `Cash Code "${target.code}" has reached its maximum claim limit (${target.maxUses}).`
      });
      return;
    }
    if (target.redeemedByUserIds.includes(userProfile.memberId)) {
      setCashCodeFeedback({
        ok: false,
        message: `You already redeemed "${target.code}" on account ${userProfile.memberId}.`
      });
      return;
    }

    const bonus = Number(target.bonusAmount.toFixed(2));
    setCashCodes((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? {
              ...item,
              usedCount: item.usedCount + 1,
              redeemedByUserIds: [...item.redeemedByUserIds, userProfile.memberId]
            }
          : item
      )
    );
    setWalletBalance((prev) => Number((prev + bonus).toFixed(2)));
    setTotalEarnings((prev) => Number((prev + bonus).toFixed(2)));
    setTransactions((prev) => [
      {
        id: `CASH-${Date.now()}`,
        type: 'Cash Code Bonus',
        amount: bonus,
        method: `Cash Code (${target.code})`,
        date: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        status: 'Approved',
        reference: target.code
      },
      ...prev
    ]);
    setCashCodeInput('');
    setCashCodeFeedback({
      ok: true,
      message: `RM ${bonus.toFixed(2)} Cash Code bonus credited directly to your Wallet!`,
      bonus
    });
    showToast(`Redeemed ${target.code}! +RM ${bonus.toFixed(2)} added to Wallet.`);
  };

  const handleAdminCreateCashCode = (input: {
    code: string;
    bonusAmount: number;
    maxUses: number;
    note?: string;
  }): boolean => {
    const cleanCode = input.code.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanCode || cleanCode.length < 3) {
      showToast('Cash Code must be at least 3 characters.');
      return false;
    }
    if (cashCodes.some((c) => c.code.toUpperCase() === cleanCode)) {
      showToast(`Cash Code "${cleanCode}" already exists.`);
      return false;
    }
    const bonus = Number(input.bonusAmount);
    const maxUses = Math.max(1, Math.floor(Number(input.maxUses) || 1));
    if (!Number.isFinite(bonus) || bonus <= 0) {
      showToast('Enter a valid RM bonus amount above 0.');
      return false;
    }
    const newItem: CashCodeItem = {
      id: `cash-${Date.now()}`,
      code: cleanCode,
      bonusAmount: Number(bonus.toFixed(2)),
      maxUses,
      usedCount: 0,
      redeemedByUserIds: [],
      enabled: true,
      note: input.note?.trim() || undefined,
      createdAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    };
    setCashCodes((prev) => [newItem, ...prev]);
    showToast(`Generated Cash Code ${cleanCode} (+RM ${newItem.bonusAmount.toFixed(2)}).`);
    return true;
  };

  const handleAdminToggleCashCode = (id: string) => {
    setCashCodes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))
    );
    showToast('Updated Cash Code status.');
  };

  const handleAdminDeleteCashCode = (id: string) => {
    setCashCodes((prev) => prev.filter((item) => item.id !== id));
    showToast('Cash Code removed.');
  };

  const handleSubmitModeratorApplication = (input: {
    targetRankId: string;
    targetRankTitle: string;
    contactHandle: string;
    experienceNote: string;
  }): boolean => {
    if (siteConfig.moderatorApplicationsEnabled === false) {
      showToast('Online Moderator applications are currently paused by RGF Admin.');
      return false;
    }
    const minRef = siteConfig.moderatorMinReferrals ?? 15;
    const activeMember = managedUsers.find((u) => u.id === userProfile.memberId);
    const validReferralsCount = activeMember?.validReferralsCount ?? 0;
    const teamSizeCount = activeMember?.teamSizeCount ?? validReferralsCount;

    if (validReferralsCount < minRef) {
      showToast(`Need at least ${minRef} valid direct referrals to apply (you have ${validReferralsCount}).`);
      return false;
    }
    const hasPending = moderatorApplications.some(
      (app) => app.userId === userProfile.memberId && app.status === 'pending'
    );
    if (hasPending) {
      showToast('You already have a pending Moderator application under Admin review.');
      return false;
    }
    const cleanContact = input.contactHandle.trim();
    if (cleanContact.length < 4) {
      showToast('Enter a valid WhatsApp or Telegram contact for RGF HR interview.');
      return false;
    }

    const newApp: ModeratorApplication = {
      id: `MOD-${Date.now()}`,
      userId: userProfile.memberId,
      fullName: userProfile.fullName,
      phone: userProfile.phone,
      email: userProfile.email,
      contactHandle: cleanContact,
      targetRankId: input.targetRankId,
      targetRankTitle: input.targetRankTitle,
      validReferralsCount,
      teamSizeCount,
      experienceNote: input.experienceNote.trim(),
      status: 'pending',
      appliedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    };

    setModeratorApplications((prev) => [newApp, ...prev]);
    showToast(`Online Moderator application (${input.targetRankTitle}) submitted to RGF Admin!`);
    return true;
  };

  const handleAdminUpdateUserReferrals = (
    userId: string,
    validReferralsCount: number,
    teamSizeCount: number,
    managementRole?: string | null
  ) => {
    const cleanRef = Math.max(0, Math.floor(validReferralsCount || 0));
    const cleanTeam = Math.max(cleanRef, Math.floor(teamSizeCount || 0));
    setManagedUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        return {
          ...u,
          validReferralsCount: cleanRef,
          teamSizeCount: cleanTeam,
          managementRole: managementRole === undefined ? u.managementRole : managementRole
        };
      })
    );
    showToast(`Updated ${userId}: ${cleanRef} valid referrals · Team ${cleanTeam}.`);
  };

  const handleAdminPayModeratorSalary = (userId: string, amount: number, roleLabel: string) => {
    const cleanAmount = Number(Number(amount || 0).toFixed(2));
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      showToast('Enter a valid RM salary amount above 0.');
      return;
    }
    const cleanRole = roleLabel.trim() || 'Online Moderator';
    setManagedUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              walletBalance: Number((u.walletBalance + cleanAmount).toFixed(2)),
              totalEarnings: Number((u.totalEarnings + cleanAmount).toFixed(2))
            }
          : u
      )
    );
    if (userId === userProfile.memberId && !activeUserDeleted) {
      setWalletBalance((prev) => Number((prev + cleanAmount).toFixed(2)));
      setTotalEarnings((prev) => Number((prev + cleanAmount).toFixed(2)));
      setHasDeposited(true);
      setTransactions((prev) => [
        {
          id: `MODSAL-${Date.now()}`,
          type: 'Moderator Salary',
          amount: cleanAmount,
          method: `${cleanRole} Monthly Salary`,
          date: new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
          }),
          status: 'Approved',
          reference: cleanRole
        },
        ...prev
      ]);
    }
    showToast(`Paid RM ${cleanAmount.toFixed(2)} Moderator Salary to ${userId}.`);
  };

  const handleAdminReviewModeratorApp = (
    appId: string,
    decision: 'approved' | 'rejected' | 'revoked',
    remark?: string,
    bonusAmount?: number
  ) => {
    const targetApp = moderatorApplications.find((a) => a.id === appId);
    if (!targetApp) return;

    const cleanRemark = remark?.trim() || undefined;
    const cleanBonus = Math.max(0, Number(Number(bonusAmount || 0).toFixed(2)));
    const reviewedDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    setModeratorApplications((prev) =>
      prev.map((app) =>
        app.id === appId
          ? {
              ...app,
              status: decision,
              adminRemark: cleanRemark,
              assignedSalary: decision === 'approved' && cleanBonus > 0 ? cleanBonus : app.assignedSalary,
              reviewedAt: reviewedDate
            }
          : app
      )
    );

    if (decision === 'approved') {
      setManagedUsers((prev) =>
        prev.map((u) => {
          if (u.id !== targetApp.userId) return u;
          return {
            ...u,
            managementRole: targetApp.targetRankTitle,
            walletBalance:
              cleanBonus > 0 ? Number((u.walletBalance + cleanBonus).toFixed(2)) : u.walletBalance,
            totalEarnings:
              cleanBonus > 0 ? Number((u.totalEarnings + cleanBonus).toFixed(2)) : u.totalEarnings
          };
        })
      );
      if (cleanBonus > 0 && targetApp.userId === userProfile.memberId && !activeUserDeleted) {
        setWalletBalance((prev) => Number((prev + cleanBonus).toFixed(2)));
        setTotalEarnings((prev) => Number((prev + cleanBonus).toFixed(2)));
        setHasDeposited(true);
        setTransactions((prev) => [
          {
            id: `MODAPP-${Date.now()}`,
            type: 'Moderator Salary',
            amount: cleanBonus,
            method: `${targetApp.targetRankTitle} Welcome Stipend`,
            date: reviewedDate,
            status: 'Approved',
            reference: targetApp.id
          },
          ...prev
        ]);
      }
      showToast(
        `Approved ${targetApp.fullName} as ${targetApp.targetRankTitle}${
          cleanBonus > 0 ? ` (+RM ${cleanBonus.toFixed(2)})` : ''
        }.`
      );
    } else if (decision === 'revoked') {
      setManagedUsers((prev) =>
        prev.map((u) => (u.id === targetApp.userId ? { ...u, managementRole: null } : u))
      );
      showToast(`Revoked Moderator position for ${targetApp.userId}.`);
    } else {
      showToast(`Rejected Moderator application ${targetApp.id}.`);
    }
  };

  const handleAdminDeleteModeratorApp = (appId: string) => {
    setModeratorApplications((prev) => prev.filter((a) => a.id !== appId));
    showToast('Moderator application record removed.');
  };

  const handleAdminProcessPlanReturn = (
    returnId: string,
    decision: 'returned' | 'rejected',
    customAmount?: number,
    note?: string
  ) => {
    const target = planUpgradeReturns.find((r) => r.id === returnId);
    if (!target || target.status !== 'pending') return;

    const finalAmount =
      customAmount !== undefined && Number.isFinite(customAmount) && customAmount >= 0
        ? Number(customAmount.toFixed(2))
        : target.returnAmount;
    const processedDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const cleanNote = note?.trim() || target.note;

    setPlanUpgradeReturns((prev) =>
      prev.map((item) =>
        item.id === returnId
          ? {
              ...item,
              returnAmount: finalAmount,
              status: decision,
              mode: 'admin',
              note: cleanNote,
              processedAt: processedDate
            }
          : item
      )
    );

    if (decision === 'returned') {
      if (finalAmount > 0) {
        setManagedUsers((prev) =>
          prev.map((u) =>
            u.id === target.userId
              ? {
                  ...u,
                  walletBalance: Number((u.walletBalance + finalAmount).toFixed(2)),
                  totalEarnings: Number((u.totalEarnings + finalAmount).toFixed(2))
                }
              : u
          )
        );
        if (target.userId === userProfile.memberId && !activeUserDeleted) {
          setWalletBalance((prev) => Number((prev + finalAmount).toFixed(2)));
          setTotalEarnings((prev) => Number((prev + finalAmount).toFixed(2)));
          setTransactions((prev) => {
            const hasTx = prev.some((tx) => tx.id === target.id || tx.reference === target.id);
            if (hasTx) {
              return prev.map((tx) =>
                tx.id === target.id || tx.reference === target.id
                  ? { ...tx, amount: finalAmount, status: 'Approved' as const }
                  : tx
              );
            }
            return [
              {
                id: target.id,
                type: 'Plan Close Return' as const,
                amount: finalAmount,
                method: `${target.oldPlanName} Closed (Admin Return)`,
                date: processedDate,
                status: 'Approved' as const,
                reference: target.id
              },
              ...prev
            ];
          });
        }
      }
      showToast(`Returned RM ${finalAmount.toFixed(2)} plan close bonus to ${target.fullName}.`);
    } else {
      if (target.userId === userProfile.memberId && !activeUserDeleted) {
        setTransactions((prev) =>
          prev.map((tx) =>
            tx.id === target.id || tx.reference === target.id
              ? { ...tx, status: 'Rejected' as const }
              : tx
          )
        );
      }
      showToast(`Rejected plan close return ${target.id}.`);
    }
  };

  const handleAdminManualPlanCloseBonus = (userId: string, amount: number, note?: string) => {
    const cleanAmount = Number(Number(amount || 0).toFixed(2));
    if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
      showToast('Enter a valid positive RM return bonus amount.');
      return;
    }
    const targetUser = managedUsers.find((u) => u.id === userId);
    if (!targetUser) {
      showToast('Selected member not found.');
      return;
    }
    const currentPlan = targetUser.activePlanId
      ? tiers.find((t) => t.id === targetUser.activePlanId) || null
      : null;
    const processedDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const recordId = `PCR-ADM-${Date.now()}`;
    const cleanNote = note?.trim() || 'Admin Plan Close Return Bonus';

    setManagedUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              walletBalance: Number((u.walletBalance + cleanAmount).toFixed(2)),
              totalEarnings: Number((u.totalEarnings + cleanAmount).toFixed(2))
            }
          : u
      )
    );

    if (userId === userProfile.memberId && !activeUserDeleted) {
      setWalletBalance((prev) => Number((prev + cleanAmount).toFixed(2)));
      setTotalEarnings((prev) => Number((prev + cleanAmount).toFixed(2)));
      setHasDeposited(true);
      setTransactions((prev) => [
        {
          id: recordId,
          type: 'Plan Close Return',
          amount: cleanAmount,
          method: cleanNote,
          date: processedDate,
          status: 'Approved',
          reference: recordId
        },
        ...prev
      ]);
    }

    const record: PlanUpgradeReturnRecord = {
      id: recordId,
      userId: targetUser.id,
      fullName: targetUser.fullName,
      oldPlanId: 'manual-close',
      oldPlanName: cleanNote,
      oldPlanAmount: 0,
      unclaimedProfit: 0,
      newPlanId: currentPlan?.id || 'active',
      newPlanName: currentPlan?.name || 'Active Package',
      returnAmount: cleanAmount,
      status: 'returned',
      mode: 'admin',
      note: cleanNote,
      createdAt: processedDate,
      processedAt: processedDate
    };
    setPlanUpgradeReturns((prev) => [record, ...prev]);
    showToast(`Sent RM ${cleanAmount.toFixed(2)} Plan Close Return Bonus to ${targetUser.fullName}.`);
  };

  const handleResetAllDefaults = () => {
    setSiteConfig(DEFAULT_SITE_CONFIG);
    setGateways(DEFAULT_GATEWAYS);
    setTiers(DEFAULT_TIERS);
    setRanchTasks(DEFAULT_RANCH_TASKS);
    setCashCodes(DEFAULT_CASH_CODES);
    setManagementRanks(DEFAULT_MANAGEMENT_RANKS);
    showToast('All CMS text, gateways, plans, tasks, cash codes, and rank rules reset to defaults.');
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
      setAdminEmailInput(siteConfig.adminEmail);
      setAdminPasscodeInput('');
      setAdminLoginError('');
    } else {
      setAdminLoginError('Invalid admin email or password.');
    }
  };

  // ==================== USER LOGIN, QUICK REGISTER & LOGOUT ====================
  const applyAuthenticatedMember = (target: ManagedUser) => {
    setActiveUserDeleted(false);
    setUserProfile({
      memberId: target.id,
      fullName: target.fullName,
      email: target.email,
      phone: target.phone,
      loginPassword: target.loginPassword || '123456',
      fundPassword: target.fundPassword || '',
      avatarLogo: target.avatarLogo || LOGOS.darkGreenGold,
      boundAccounts: Array.isArray(target.boundAccounts) ? target.boundAccounts : []
    });
    setProfileNameInput(target.fullName);
    setProfileEmailInput(target.email);
    setProfilePhoneInput(target.phone);
    setWalletBalance(target.walletBalance);
    setTotalEarnings(target.totalEarnings);
    setActivePlanId(target.activePlanId);
    setHasDeposited(target.walletBalance > 0 || Boolean(target.activePlanId));
    setSpinCredits(target.spinCredits ?? 0);
    setTotalSpinsUsed(target.totalSpinsUsed ?? 0);
    setIsAuthenticated(true);
    setScreen('home');
  };

  const handleUserLogin = (identifier: string, password: string): string | null => {
    const cleanId = identifier.trim().toLowerCase();
    const target = managedUsers.find(
      (u) =>
        u.id.toLowerCase() === cleanId ||
        (u.phone && u.phone.replace(/\s+/g, '').toLowerCase() === cleanId.replace(/\s+/g, '')) ||
        (u.email && u.email.toLowerCase() === cleanId)
    );
    if (!target) {
      return 'Account not found. Try RGF-5647 or create a new account.';
    }
    const expectedPass = target.loginPassword || '123456';
    if (password !== expectedPass) {
      return 'Incorrect password. Please try again.';
    }
    if (target.status === 'banned') {
      return target.banReason || 'Account restricted. Please contact Live Support.';
    }
    applyAuthenticatedMember(target);
    showToast(`Welcome back, ${target.fullName} (${target.id})!`);
    return null;
  };

  const handleQuickUserLogin = (userId: string): string | null => {
    const target = managedUsers.find((u) => u.id === userId);
    if (!target) return 'Selected account not found.';
    if (target.status === 'banned') {
      return target.banReason || 'Account restricted. Please contact Live Support.';
    }
    applyAuthenticatedMember(target);
    showToast(`Signed in as ${target.fullName} (${target.id})!`);
    return null;
  };

  const handleUserRegister = (payload: {
    memberId: string;
    fullName: string;
    phone: string;
    email: string;
    password: string;
    fundPassword: string;
    referralCode: string;
    avatarLogo: string;
  }): string | null => {
    const cleanName = payload.fullName.trim();
    const cleanPhone = payload.phone.trim();
    const cleanEmail = payload.email.trim();
    const cleanPass = payload.password;

    if (cleanName.length < 2) {
      return 'Please enter your full name.';
    }
    if (cleanPhone.replace(/[^0-9]/g, '').length < 6 && !cleanEmail) {
      return 'Please enter a valid phone number or email address.';
    }
    if (cleanPass.length < 4) {
      return 'Password must be at least 4 characters.';
    }

    const duplicate = managedUsers.some(
      (u) =>
        u.id.toLowerCase() === payload.memberId.toLowerCase() ||
        (cleanEmail && u.email.toLowerCase() === cleanEmail.toLowerCase())
    );
    if (duplicate) {
      return 'This Member ID or email is already registered. Tap New ID or Sign In.';
    }

    const newUser: ManagedUser = {
      id: payload.memberId,
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone || '+60',
      walletBalance: 0,
      totalEarnings: 0,
      activePlanId: null,
      status: 'active',
      createdAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }),
      loginPassword: cleanPass,
      fundPassword: payload.fundPassword.trim(),
      avatarLogo: payload.avatarLogo || LOGOS.darkGreenGold,
      referralCode: payload.referralCode.trim(),
      boundAccounts: []
    };

    setManagedUsers((prev) => [newUser, ...prev]);
    setFeedingRoundsDone(0);
    setTodayTaskIncome(0);
    setWorkRecords([]);
    setTransactions([]);
    setLivestockValue(0);
    setEarningsClaimedToday(false);
    setCheckedInToday(false);
    setLastSpinAt(null);
    setRanchTasks(DEFAULT_RANCH_TASKS);

    const welcomeMsg: SupportChatMessage = {
      id: `msg-${Date.now()}`,
      userId: newUser.id,
      sender: 'admin',
      senderName: 'RGF Live Support Admin',
      text: `Welcome ${cleanName} (${newUser.id})! Your RGF Royal Goat Farm account is active.`,
      timestamp: 'Now',
      readByAdmin: true,
      readByUser: false
    };
    setSupportMessages((prev) => {
      const next = [...prev, welcomeMsg];
      broadcastSupportMessages(next);
      return next;
    });

    applyAuthenticatedMember(newUser);
    showToast(`Account created! Welcome ${cleanName} (${newUser.id}).`);
    return null;
  };

  const handleUserLogout = () => {
    setIsAuthenticated(false);
    setScreen('home');
    showToast('Signed out cleanly. Sign in anytime with your Member ID or Phone.');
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
          onAdminAdjustSpinCredits={handleAdminAdjustSpinCredits}
          activeSpinCredits={spinCredits}
          activeTotalSpinsUsed={totalSpinsUsed}
          onResetAllDefaults={handleResetAllDefaults}
          userProfile={userProfile}
          managedUsers={managedUsers}
          onAdminToggleBanUser={handleAdminToggleBanUser}
          onAdminDeleteUser={handleAdminDeleteUser}
          onAdminCreateUser={handleAdminCreateUser}
          onAdminSwitchActiveUser={handleAdminSwitchActiveUser}
          onAdminUpdateUserFull={handleAdminUpdateUserFull}
          cashCodes={cashCodes}
          onAdminCreateCashCode={handleAdminCreateCashCode}
          onAdminToggleCashCode={handleAdminToggleCashCode}
          onAdminDeleteCashCode={handleAdminDeleteCashCode}
          moderatorApplications={moderatorApplications}
          managementRanks={managementRanks}
          setManagementRanks={setManagementRanks}
          onAdminUpdateUserReferrals={handleAdminUpdateUserReferrals}
          onAdminReviewModeratorApp={handleAdminReviewModeratorApp}
          onAdminPayModeratorSalary={handleAdminPayModeratorSalary}
          onAdminDeleteModeratorApp={handleAdminDeleteModeratorApp}
          planUpgradeReturns={planUpgradeReturns}
          onAdminProcessPlanReturn={handleAdminProcessPlanReturn}
          onAdminManualPlanCloseBonus={handleAdminManualPlanCloseBonus}
          merchantAdminToken={merchantAdminToken}
          setMerchantAdminToken={setMerchantAdminToken}
          onServerOrderSynced={handleServerOrderSynced}
          onClose={() => {
            setAdminOpen(false);
            exitAdminUrl();
          }}
          showToast={showToast}
        />
      </>
    );
  }

  const currentManagedUser = managedUsers.find((u) => u.id === userProfile.memberId) || null;
  const userUnreadSupportCount = supportMessages.filter(
    (m) =>
      m.sender === 'admin' &&
      !m.readByUser &&
      (m.userId || userProfile.memberId) === userProfile.memberId
  ).length;
  const activeUserChatMessages = supportMessages.filter(
    (m) => (m.userId || userProfile.memberId) === userProfile.memberId
  );

  const topLevelInstallUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?install=1` : '/?install=1';

  const runDirectPwaInstall = async () => {
    const outcome = await triggerPwaInstall();
    if (outcome === 'accepted') {
      setActiveModal(null);
      showToast('RGF Royal Goat Farm App installed successfully!');
    } else if (outcome === 'unavailable') {
      setShowManualPwaGuide(true);
    }
  };

  const downloadAppModal = activeModal === 'download' && (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[65] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-[400px] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl text-center animate-pop-in">
        {/* Top Gradient Brand Banner */}
        <div className="bg-gradient-to-r from-[#14532d] via-[#15803d] to-[#166534] px-4 py-3.5 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="RGF App"
              className="w-8 h-8 rounded-xl border border-amber-300 object-cover bg-white shrink-0"
            />
            <div className="text-left min-w-0">
              <h3 className="text-sm font-extrabold leading-tight truncate">
                Download Our App
              </h3>
              <p className="text-[10.5px] text-emerald-100/90 truncate">
                Official RGF · All Devices (PWA)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close Download Our App modal"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[78vh] overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-[#f7f9f5]">
          {/* App Preview Card (clicking card also fires native install prompt when ready) */}
          <div
            onClick={() => {
              if (isInstallable && !isInstalled) {
                void runDirectPwaInstall();
              }
            }}
            className={`bg-white border border-[#cde0d1] rounded-2xl p-3.5 flex items-center gap-3.5 text-left shadow-xs ${
              isInstallable && !isInstalled ? 'cursor-pointer hover:border-[#16a34a] transition' : ''
            }`}
          >
            <div className="relative shrink-0">
              <img
                src="/pwa-192x192.png"
                alt="RGF App Icon"
                className="w-[64px] h-[64px] rounded-2xl object-cover border-2 border-[#16a34a] shadow-md"
              />
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-[1px] rounded-md bg-[#14532d] text-[#fef08a] text-[8px] font-black whitespace-nowrap border border-[#facc15]/60">
                PWA APP
              </span>
            </div>
            <div className="min-w-0 space-y-0.5">
              <span className="inline-block px-2 py-0.5 rounded bg-[#dcfce7] text-[#14532d] text-[9px] font-black">
                {isInstallable
                  ? 'READY TO INSTALL'
                  : isInstalled
                  ? 'INSTALLED'
                  : 'ALL-DEVICE BUILD'}
              </span>
              <p className="text-sm font-extrabold text-[#132a1c] leading-tight truncate">
                RGF · Royal Goat Farm
              </p>
              <p className="text-[11px] text-[#5c7264] leading-snug">
                1-Tap Launch · Full-Screen UI · Offline Ready
              </p>
            </div>
          </div>

          {isInstalled ? (
            <div className="bg-[#dcfce7] border border-[#86efac] rounded-2xl p-3.5 text-xs font-extrabold text-[#14532d] flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0" />
              <span>RGF App is already installed on this device!</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {/* Primary Auto / 1-Tap Action */}
              {isInstallable ? (
                <div className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => void runDirectPwaInstall()}
                    className="relative overflow-hidden w-full min-h-[50px] bg-gradient-to-r from-[#14532d] via-[#16a34a] to-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white font-extrabold text-sm py-3.5 px-4 rounded-2xl inline-flex items-center justify-center gap-2 shadow-md transition-all"
                  >
                    <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
                    <Download className="w-4 h-4 relative shrink-0" />
                    <span className="relative">Install App Now (1-Tap)</span>
                  </button>
                  <p className="text-[10.5px] text-[#5c7264]">
                    Tap once above to open your device&apos;s official install popup immediately.
                  </p>
                </div>
              ) : isInIframe ? (
                <div className="space-y-1.5">
                  <a
                    href={topLevelInstallUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative overflow-hidden w-full min-h-[50px] bg-gradient-to-r from-[#14532d] via-[#16a34a] to-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white font-extrabold text-xs py-3.5 px-4 rounded-2xl inline-flex items-center justify-center gap-2 shadow-md transition-all"
                  >
                    <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
                    <ExternalLink className="w-4 h-4 relative shrink-0" />
                    <span className="relative">Launch &amp; Auto-Install PWA App</span>
                  </a>
                  <p className="text-[10.5px] text-[#5c7264]">
                    Opens directly in your main browser so 1-tap install activates automatically.
                  </p>
                </div>
              ) : isCheckingPrompt ? (
                <div className="w-full min-h-[50px] rounded-2xl bg-[#eef7f0] border border-[#b7dcc1] px-4 py-3 text-xs font-extrabold text-[#14532d] flex items-center justify-center gap-2">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-[#16a34a] border-t-transparent animate-spin shrink-0" />
                  <span>Preparing automatic installer…</span>
                </div>
              ) : isIOS ? (
                <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 text-left space-y-1.5 text-[11.5px] text-[#3f5949]">
                  <p className="font-extrabold text-[#14532d] flex items-center gap-1.5">
                    <Share className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                    <span>iPhone / iPad Quick Install (Safari)</span>
                  </p>
                  <p>
                    Tap <strong>Share</strong> → <strong>Add to Home Screen</strong> → <strong>Add</strong>.
                  </p>
                </div>
              ) : (
                <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 text-left space-y-1.5 text-[11.5px] text-[#3f5949]">
                  <p className="font-extrabold text-[#14532d]">
                    Install from your browser menu
                  </p>
                  <p>
                    Your browser already holds the install button: tap <strong>Install (⊕)</strong> in the address bar or menu <strong>⋮ → Install app</strong>.
                  </p>
                </div>
              )}

              {/* In-App Browser Notice */}
              {isInAppBrowser && (
                <div className="bg-[#fef3c7] border border-[#f59e0b]/45 rounded-xl p-2.5 text-left flex items-start gap-2 text-[11px] text-[#78350f]">
                  <Globe className="w-4 h-4 shrink-0 mt-0.5 text-[#b45309]" />
                  <span>
                    In-app browser detected. Tap <strong>⋮ / Share</strong> →{' '}
                    <strong>Open in Chrome / Safari</strong> to install automatically.
                  </span>
                </div>
              )}

              {/* Collapsible Manual Steps (hidden by default so launch flow stays clean) */}
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowManualPwaGuide((prev) => !prev)}
                  className="text-[11px] font-bold text-[#15803d] hover:text-[#14532d] underline underline-offset-2"
                >
                  {showManualPwaGuide
                    ? 'Hide manual browser steps'
                    : 'Manual steps (Android · iPhone · PC)'}
                </button>
              </div>

              {showManualPwaGuide && (
                <div className="space-y-2 text-left pt-1">
                  <div className="grid grid-cols-3 gap-1.5 bg-[#e6efe8] p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setPwaGuideTab('android')}
                      className={`min-h-[34px] rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-all ${
                        pwaGuideTab === 'android'
                          ? 'bg-[#14532d] text-white shadow-xs'
                          : 'text-[#3f5949] hover:text-[#14532d]'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5 shrink-0" />
                      <span>Android</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPwaGuideTab('ios')}
                      className={`min-h-[34px] rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-all ${
                        pwaGuideTab === 'ios'
                          ? 'bg-[#14532d] text-white shadow-xs'
                          : 'text-[#3f5949] hover:text-[#14532d]'
                      }`}
                    >
                      <Share className="w-3.5 h-3.5 shrink-0" />
                      <span>iPhone/iPad</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPwaGuideTab('desktop')}
                      className={`min-h-[34px] rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-all ${
                        pwaGuideTab === 'desktop'
                          ? 'bg-[#14532d] text-white shadow-xs'
                          : 'text-[#3f5949] hover:text-[#14532d]'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5 shrink-0" />
                      <span>PC / Mac</span>
                    </button>
                  </div>

                  <div className="bg-white border border-[#cde0d1] rounded-2xl p-3 space-y-1.5 text-[11px] text-[#3f5949] leading-snug">
                    {pwaGuideTab === 'android' && (
                      <>
                        <p className="font-extrabold text-[#14532d]">Android (Chrome / Samsung / Edge)</p>
                        <p><strong>1.</strong> Tap menu (<strong>⋮</strong>) top-right → <strong>Install app</strong> / <strong>Add to Home screen</strong>.</p>
                        <p><strong>2.</strong> Confirm <strong>Install</strong>.</p>
                      </>
                    )}
                    {pwaGuideTab === 'ios' && (
                      <>
                        <p className="font-extrabold text-[#14532d]">iPhone / iPad (Safari)</p>
                        <p><strong>1.</strong> Tap <strong>Share</strong> icon in Safari.</p>
                        <p><strong>2.</strong> Tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.</p>
                      </>
                    )}
                    {pwaGuideTab === 'desktop' && (
                      <>
                        <p className="font-extrabold text-[#14532d]">Windows / Mac / Chromebook</p>
                        <p><strong>1.</strong> Click <strong>Install (⊕)</strong> in the address bar (or menu <strong>⋮ → Apps → Install</strong>).</p>
                        <p><strong>2.</strong> Click <strong>Install</strong>.</p>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (siteConfig.maintenanceMode) {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-[#eef3ec] flex items-center justify-center p-4 text-[#132a1c]">
        {adminAuthModal}
        <div className="bg-white border border-[#cde0d1] rounded-3xl p-6 max-w-[360px] w-full mx-auto text-center space-y-4 shadow-md">
          <img
            src={LOGOS.darkGreenGold}
            alt={siteConfig.brandName}
            className="w-16 h-16 rounded-full mx-auto object-cover border-2 border-[#16a34a]"
          />
          <div className="space-y-1.5">
            <h1 className="text-base font-extrabold text-[#14532d]">{siteConfig.brandName}</h1>
            <p className="text-xs text-[#4b6355] leading-relaxed">{siteConfig.maintenanceMessage}</p>
          </div>
        </div>
      </div>
    );
  }

  if (activeUserDeleted || currentManagedUser?.status === 'banned') {
    return (
      <div className="min-h-screen w-full overflow-x-hidden bg-[#eef3ec] flex items-center justify-center p-4 text-[#132a1c]">
        {adminAuthModal}
        <div className="bg-white border border-[#fecaca] rounded-3xl p-6 max-w-[380px] w-full mx-auto text-center space-y-4 shadow-md">
          <img
            src={LOGOS.darkGreenGold}
            alt={siteConfig.brandName}
            className="w-16 h-16 rounded-full mx-auto object-cover border-2 border-[#ef4444]"
          />
          <div className="space-y-1.5">
            <h1 className="text-base font-extrabold text-[#991b1b]">
              {activeUserDeleted ? 'Account Removed' : 'Account Suspended'}
            </h1>
            <p className="text-xs text-[#4b6355] leading-relaxed">
              {activeUserDeleted
                ? 'This member account has been removed from RGF Royal Goat Farm.'
                : currentManagedUser?.banReason ||
                  'Your account has been temporarily restricted. Please contact 24/7 Live Support.'}
            </p>
          </div>
          {!activeUserDeleted ? (
            <button
              type="button"
              onClick={() => {
                handleMarkSupportReadByUser();
                setActiveModal('help');
              }}
              className="w-full px-4 py-2.5 rounded-xl bg-[#16a34a] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Contact Live Support</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActiveUserDeleted(false);
                setUserProfile(DEFAULT_USER_PROFILE);
                setManagedUsers(DEFAULT_MANAGED_USERS);
              }}
              className="w-full px-4 py-2.5 rounded-xl bg-[#16a34a] text-white text-xs font-extrabold"
            >
              Start Fresh Member Session
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        {adminAuthModal}
        {downloadAppModal}
        {toast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[450px] z-[70] bg-[#14532d] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 border border-emerald-400/30">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <p className="text-xs font-semibold leading-snug">{toast}</p>
          </div>
        )}
        <AuthScreen
          siteConfig={siteConfig}
          managedUsers={managedUsers}
          onLogin={handleUserLogin}
          onQuickUserLogin={handleQuickUserLogin}
          onRegister={handleUserRegister}
          onOpenDownloadApp={handleDownloadAppClick}
          isPwaInstalled={isInstalled}
          lang={lang}
          onChangeLang={setLang}
        />
      </>
    );
  }

  return (
    <div
      data-rgf-theme={themeMode}
      className="rgf-outer min-h-screen w-full overflow-x-hidden flex justify-center"
    >
      {adminAuthModal}
      {/* Clean Responsive Web App Shell (No fake phone frame or 9:41 bar) */}
      <div className="rgf-shell w-full max-w-[480px] md:max-w-[540px] min-h-screen sm:border-x sm:shadow-sm flex flex-col relative overflow-x-hidden">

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
              <header className="rgf-header px-3 py-2.5 flex items-center justify-between gap-2 backdrop-blur-xs border-b sticky top-0 z-20">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-10 h-10 rounded-full border-2 border-[#15803d] bg-[#f7f9f5] overflow-hidden shadow-xs shrink-0">
                    <img
                      src={LOGOS.darkGreenGold}
                      alt="RGF Royal Goat Farm Logo"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-[12.5px] sm:text-[14.5px] font-extrabold tracking-tight text-[#14532d] leading-tight truncate">
                      {siteConfig.brandName}
                    </h1>
                    <p className="text-[9.5px] sm:text-[10px] text-[#4b6355] font-semibold mt-0.5 truncate">
                      {siteConfig.tagline}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <LanguageToggle lang={lang} onChange={setLang} compact />
                  <button
                    onClick={() => setShowThemePicker(true)}
                    aria-label={t.colorMode}
                    title={t.colorMode}
                    className="w-8 h-8 rounded-full bg-white border border-[#dce6de] flex items-center justify-center text-[#14532d] hover:bg-[#edf3ee] transition relative"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    {themeMode !== 'sage' && (
                      <span
                        className="absolute bottom-1 right-1 w-2 h-2 rounded-full border border-white"
                        style={{
                          backgroundColor: (
                            RGF_THEME_MODES.find((t) => t.id === themeMode) ||
                            RGF_THEME_MODES[0]
                          ).swatchAccent
                        }}
                      />
                    )}
                  </button>
                  <button
                    onClick={() => navigateTo('profile')}
                    aria-label={t.my}
                    className="w-8 h-8 rounded-full bg-[#e4ece6] border border-[#c6d7cb] flex items-center justify-center text-[#14532d] font-bold text-xs hover:bg-[#d6e4da] transition"
                  >
                    <User className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setActiveModal('notifications')}
                    aria-label="Notifications"
                    className="w-8 h-8 rounded-full bg-white border border-[#dce6de] flex items-center justify-center text-[#132a1c] hover:bg-[#edf3ee] transition relative"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-red-500" />
                  </button>
                </div>
              </header>

              {/* Top Notification: Official WhatsApp & Telegram Community Groups (Admin-managed, × returns on reload) */}
              {showCommunityNotif && (
                <TopCommunityNotifBar
                  siteConfig={siteConfig}
                  isDarkTheme={themeMode === 'midnight'}
                  onDismiss={() => setShowCommunityNotif(false)}
                  lang={lang}
                />
              )}

              {/* Live Completed Big Tasks Ticker Bar (Auto-rotating + Real Work Records + Expandable Feed) */}
              <LiveTaskTicker
                siteConfig={siteConfig}
                workRecords={workRecords}
                managedUsers={managedUsers}
                isDarkTheme={themeMode === 'midnight'}
                onOpenTasks={() => navigateTo('ranch')}
                lang={lang}
              />

              {/* Interactive Multi-Slide Hero Goat Farm Slider (Photo Slides + Live Animated Goat Grazing Video & Voice -> Opens Income Plans) */}
              <HeroFarmSlider
                siteConfig={siteConfig}
                onOpenIncomePlans={(tab) => {
                  setIncomeTab(tab || 'dairy');
                  navigateTo('income');
                }}
              />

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
                      {t.totalGoatAssets}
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
                      {t.dailyGoatTasks}
                    </span>
                    <span
                      className={`text-[13.5px] font-extrabold tabular-nums block mt-0.5 truncate ${
                        canProcessPlanWork ? 'text-[#14532d]' : 'text-[#b45309]'
                      }`}
                    >
                      {canProcessPlanWork
                        ? `${feedingRoundsDone} / ${maxFeedingRounds} ${t.complete}`
                        : t.planRequired}
                    </span>
                  </div>
                </button>
              </div>

              {/* Quick Action Cards (Deposit & Withdraw First, 3x3 Animated 2D Grid) */}
              <div className="mx-3.5 grid grid-cols-3 gap-2.5">
                <button
                  onClick={() => openDepositFlow()}
                  className="relative overflow-hidden bg-gradient-to-b from-[#f0fdf4] to-[#dcfce7] border border-[#86efac] border-b-[3px] hover:border-[#16a34a] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-2.5 px-2 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <span className="h-[72px] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <QuickActionIcon type="deposit" />
                  </span>
                  <span className="text-[11.5px] font-extrabold text-[#14532d] mt-1 leading-tight">
                    {t.deposit}
                  </span>
                  <span className="text-[9.5px] text-[#15803d] font-semibold mt-0.5 leading-tight">
                    {tr(lang, 'Top-Up RM Wallet', 'Tambah Nilai RM')}
                  </span>
                </button>

                <button
                  onClick={openWithdrawFlow}
                  className="relative overflow-hidden bg-gradient-to-b from-[#fffbeb] to-[#fef3c7] border border-[#fcd34d] border-b-[3px] hover:border-[#f59e0b] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-2.5 px-2 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <span className="h-[72px] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                    <QuickActionIcon type="withdraw" />
                  </span>
                  <span className="text-[11.5px] font-extrabold text-[#92400e] mt-1 leading-tight">
                    {t.withdraw}
                  </span>
                  <span className="text-[9.5px] text-[#b45309] font-semibold mt-0.5 leading-tight">
                    {tr(lang, 'Cash Out Payout', 'Tarik Keluar Tunai')}
                  </span>
                </button>

                <button
                  onClick={() => setActiveModal('checkin')}
                  className="relative overflow-hidden bg-gradient-to-b from-[#fefce8] via-[#f0fdf4] to-[#dcfce7] border border-[#86efac] border-b-[3px] hover:border-[#eab308] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-2.5 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <div className="relative w-full h-[72px] flex items-center justify-center overflow-hidden group-hover:scale-105 transition-transform">
                    <QuickActionIcon type="checkin" />
                    <span className="absolute inset-y-0 w-8 bg-white/35 animate-shine-sweep pointer-events-none" />
                  </div>
                  <span className="text-[11px] font-extrabold text-[#14532d] mt-1 leading-tight">
                    {tr(lang, 'Daily Try Luck +Job', 'Spin Bertuah +Kerja')}
                  </span>
                  <span className="text-[9.5px] text-[#15803d] font-semibold mt-0.5 leading-tight">
                    {tr(lang, 'My Position & Luck', 'Jawatan & Tuah')}
                  </span>
                </button>

                <button
                  onClick={() => {
                    setCashCodeFeedback(null);
                    setActiveModal('cashcode');
                  }}
                  className="relative overflow-hidden bg-gradient-to-b from-[#f0fdf4] to-[#dcfce7] border border-[#86efac] border-b-[3px] hover:border-[#16a34a] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-2.5 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <div className="relative w-full h-[72px] flex items-center justify-center overflow-hidden group-hover:scale-105 transition-transform">
                    <CashMoneyLogo2D size="sm" />
                    <span className="absolute inset-y-0 w-8 bg-white/35 animate-shine-sweep pointer-events-none" />
                  </div>
                  <span className="text-[11.5px] font-extrabold text-[#14532d] mt-1 leading-tight">
                    {t.cashCode}
                  </span>
                  <span className="text-[9.5px] text-[#15803d] font-semibold mt-0.5 leading-tight">
                    {tr(lang, 'Redeem Cash Bonus', 'Tebus Bonus Tunai')}
                  </span>
                </button>

                <button
                  onClick={() => setActiveModal('about')}
                  className="relative overflow-hidden bg-gradient-to-br from-[#e0f2fe] via-[#fef9c3] to-[#fde047]/65 border border-[#eab308]/80 border-b-[3px] hover:border-[#0284c7] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-2.5 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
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
                    {t.aboutUs}
                  </span>
                  <span className="text-[9.5px] text-[#3f5949] font-semibold mt-0.5 leading-tight">
                    {tr(lang, 'RGF Heritage & Licence', 'Lesen & Profil RGF')}
                  </span>
                </button>

                <button
                  onClick={() => setActiveModal('referral')}
                  className="relative overflow-hidden bg-gradient-to-br from-[#e0f2fe] via-[#fef9c3] to-[#fde047]/65 border border-[#eab308]/80 border-b-[3px] hover:border-[#0284c7] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-3 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <span className="transition-transform duration-200 group-hover:scale-105">
                    <QuickActionIcon type="team" />
                  </span>
                  <span className="text-[11.5px] font-extrabold text-[#132a1c] mt-1.5 leading-tight">
                    {t.teamReferral}
                  </span>
                  <span className="text-[9.5px] text-[#3f5949] font-semibold mt-0.5 leading-tight">
                    {tr(lang, 'Referral & Reward', 'Rujukan & Ganjaran')}
                  </span>
                </button>

                <button
                  onClick={handleDownloadAppClick}
                  className="relative overflow-hidden bg-gradient-to-br from-[#e0f2fe] via-[#fef9c3] to-[#fde047]/65 border border-[#eab308]/80 border-b-[3px] hover:border-[#0284c7] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-2.5 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <div className="relative w-full h-[72px] flex items-center justify-center">
                    <div className="relative w-[58px] h-[58px] rounded-2xl border-2 border-[#16a34a] bg-white shadow-sm overflow-hidden group-hover:scale-105 transition-transform duration-200">
                      <img
                        src="/pwa-192x192.png"
                        alt="Download Our App"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-y-0 w-7 bg-white/30 animate-shine-sweep pointer-events-none" />
                    </div>
                    <span className="absolute bottom-0.5 right-3 w-6 h-6 rounded-full bg-[#16a34a] border-2 border-white text-white flex items-center justify-center shadow-sm">
                      {isInstalled ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      ) : (
                        <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                      )}
                    </span>
                  </div>
                  <span className="text-[11.5px] font-extrabold text-[#132a1c] mt-1 leading-tight">
                    {t.downloadApp}
                  </span>
                  <span className="text-[9.5px] text-[#15803d] font-bold mt-0.5 leading-tight">
                    {isInstalled
                      ? tr(lang, 'PWA Installed ✓', 'App Dipasang ✓')
                      : tr(lang, 'Install Official PWA', 'Pasang App Rasmi')}
                  </span>
                </button>

                <button
                  onClick={() => {
                    handleMarkSupportReadByUser();
                    setActiveModal('help');
                  }}
                  className="relative overflow-hidden bg-gradient-to-br from-[#e0f2fe] via-[#fef9c3] to-[#fde047]/65 border border-[#eab308]/80 border-b-[3px] hover:border-[#0284c7] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-3 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  {userUnreadSupportCount > 0 && (
                    <span className="absolute top-2 right-2 bg-[#ef4444] text-white text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                      {userUnreadSupportCount}
                    </span>
                  )}
                  <span className="transition-transform duration-200 group-hover:scale-105">
                    <QuickActionIcon type="help" />
                  </span>
                  <span className="text-[11.5px] font-extrabold text-[#132a1c] mt-1.5 leading-tight">
                    {t.helpCenter}
                  </span>
                  <span className="text-[9.5px] text-[#3f5949] font-semibold mt-0.5 leading-tight">
                    {tr(lang, '24/7 Live Support', 'Sokongan 24/7')}
                  </span>
                </button>

                <button
                  onClick={() => navigateTo('profile')}
                  className="relative overflow-hidden bg-gradient-to-br from-[#e0f2fe] via-[#fef9c3] to-[#fde047]/65 border border-[#eab308]/80 border-b-[3px] hover:border-[#0284c7] hover:-translate-y-0.5 active:translate-y-[2px] active:border-b rounded-2xl py-3 px-1.5 flex flex-col items-center text-center shadow-xs transition-all duration-200 group"
                >
                  <span className="transition-transform duration-200 group-hover:scale-105">
                    <QuickActionIcon type="profile" />
                  </span>
                  <span className="text-[11.5px] font-extrabold text-[#132a1c] mt-1.5 leading-tight">
                    My Account
                  </span>
                  <span className="text-[9.5px] text-[#3f5949] font-semibold mt-0.5 leading-tight">
                    Profile &amp; Bind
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
                    <div className="grid grid-cols-3 gap-2 text-left bg-[#f4faf5] border border-[#cde0d1] rounded-xl p-2.5 tabular-nums">
                      <div>
                        <span className="text-[9.5px] font-bold text-[#5c7264] block">Active Plan</span>
                        <strong className="text-[11.5px] font-extrabold text-[#14532d] block truncate">
                          {activePlan ? (activePlan.levelCode || activePlan.name) : 'None'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[9.5px] font-bold text-[#5c7264] block">Unit / Daily</span>
                        <strong className="text-[11.5px] font-extrabold text-[#132a1c] block">
                          RM {activeTaskReward.toFixed(2)} • RM {(maxFeedingRounds * activeTaskReward).toFixed(0)}
                        </strong>
                      </div>
                      <div className="text-right">
                        <span className="text-[9.5px] font-bold text-[#5c7264] block">Daily Tasks</span>
                        <strong className="text-[11.5px] font-extrabold text-[#15803d] block">
                          {Math.min(feedingRoundsDone, maxFeedingRounds)} / {maxFeedingRounds}
                        </strong>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        if (!canProcessPlanWork) {
                          navigateTo('ranch');
                          return;
                        }
                        handleStartFeedingWork();
                      }}
                      disabled={canProcessPlanWork && feedingRoundsDone >= maxFeedingRounds}
                      className={`relative overflow-hidden w-full font-extrabold text-[13px] py-3.5 rounded-xl border-b-[4px] active:border-b active:translate-y-[2px] shadow-sm transition-all flex items-center justify-center gap-2 ${
                        !canProcessPlanWork
                          ? 'bg-[#14532d] hover:bg-[#166534] border-[#052e16] text-white'
                          : feedingRoundsDone >= maxFeedingRounds
                          ? 'bg-[#dce6de] border-[#9fb5a5] text-[#4b6355] cursor-default'
                          : 'bg-[#16a34a] hover:bg-[#15803d] border-[#14532d] text-white'
                      }`}
                    >
                      {(!canProcessPlanWork || feedingRoundsDone < maxFeedingRounds) && (
                        <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
                      )}
                      {!canProcessPlanWork ? (
                        <>
                          <ArrowRight className="w-4 h-4 relative" />
                          <span className="relative">Select a Ranch Plan to Start Daily Tasks</span>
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

                {/* Plan-Based Daily Task Queue (Windowed for up to 600 tasks/day) */}
                {canProcessPlanWork && maxFeedingRounds > 0 && (() => {
                  const pageSize = 10;
                  const totalPages = Math.max(1, Math.ceil(maxFeedingRounds / pageSize));
                  const defaultPage = Math.min(
                    totalPages - 1,
                    Math.floor(Math.min(feedingRoundsDone, maxFeedingRounds - 1) / pageSize)
                  );
                  const activePage = Math.min(totalPages - 1, Math.max(0, taskQueuePage || defaultPage));
                  const startIdx = activePage * pageSize;
                  const endIdx = Math.min(maxFeedingRounds, startIdx + pageSize);
                  const paddockImgs = [
                    LOGOS.goatFarmWide,
                    LOGOS.rgfSilhouettes,
                    LOGOS.emeraldMeadowCrest,
                    LOGOS.sunsetBarnCrest,
                    LOGOS.goldLaurelBadge
                  ];
                  return (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[13px] font-extrabold text-[#132a1c]">
                          Today&apos;s Task Queue ({Math.min(feedingRoundsDone, maxFeedingRounds)} / {maxFeedingRounds})
                        </h3>
                        <span className="text-[10.5px] font-bold text-[#15803d] tabular-nums">
                          Earned: RM {todayTaskIncome.toFixed(2)}
                        </span>
                      </div>

                      {totalPages > 1 && (
                        <div className="flex items-center justify-between bg-[#edf6ef] border border-[#cde0d1] rounded-xl px-3 py-1.5 text-[11px] font-bold text-[#14532d]">
                          <span>
                            Tasks {startIdx + 1}–{endIdx} of {maxFeedingRounds}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={activePage === 0}
                              onClick={() => setTaskQueuePage(Math.max(0, activePage - 1))}
                              className="px-2 py-0.5 rounded-lg bg-white border border-[#cde0d1] disabled:opacity-40"
                            >
                              Prev
                            </button>
                            <button
                              type="button"
                              disabled={activePage >= totalPages - 1}
                              onClick={() => setTaskQueuePage(Math.min(totalPages - 1, activePage + 1))}
                              className="px-2 py-0.5 rounded-lg bg-white border border-[#cde0d1] disabled:opacity-40"
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        {Array.from({ length: endIdx - startIdx }).map((_, offset) => {
                          const idx = startIdx + offset;
                          const taskNum = idx + 1;
                          const isDone = idx < feedingRoundsDone;
                          const isCurrent = idx === feedingRoundsDone;
                          const thumb = paddockImgs[idx % paddockImgs.length];
                          return (
                            <div
                              key={`plan-task-${taskNum}`}
                              className={`rounded-2xl p-2.5 border border-b-[3px] flex items-center justify-between gap-2.5 transition-all ${
                                isDone
                                  ? 'bg-[#edf9f0] border-[#86efac]'
                                  : isCurrent
                                  ? 'bg-white border-[#16a34a] ring-1 ring-[#16a34a]/25 shadow-xs'
                                  : 'bg-white/75 border-[#dce6de] opacity-85'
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
                  );
                })()}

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
                      {workRecords.slice(0, 12).map((rec) => (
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
                  <div className="bg-white border border-[#cde0d1] rounded-2xl p-5 text-center space-y-3">
                    <img
                      src={LOGOS.darkGreenGold}
                      alt="RGF"
                      className="w-16 h-16 rounded-full mx-auto object-cover border-2 border-[#16a34a]"
                    />
                    <h3 className="text-sm font-extrabold text-[#132a1c]">
                      Select an RGF Plan
                    </h3>
                    <p className="text-xs text-[#5c7264]">
                      View plan packages on Ranch to start your daily goat feeding tasks.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateTo('ranch')}
                      className="w-full bg-[#16a34a] text-white font-bold text-xs py-2.5 rounded-xl"
                    >
                      View Ranch Plans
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
              SCREEN 4: INCOME · PLAN TASKS & DAILY GOAT TASKS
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
                      Income &amp; Plan Tasks
                    </h2>
                    <p className="text-[11px] text-[#5c7264]">
                      Wallet: RM {walletBalance.toFixed(2)} • Tap plan to view or auto-buy
                    </p>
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
                {/* BANNER 1 (ABOVE PLAN CARDS): RG Digital Farm Story & Dairy Plans Banner */}
                <div className="relative rounded-2xl overflow-hidden border border-[#166534]/50 shadow-sm bg-[#0f3d21]">
                  <div className="relative h-32 w-full">
                    <img
                      src={LOGOS.digitalFarmPanorama}
                      alt="RGF Digital Farm Plans Banner"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#052e16]/92 via-[#052e16]/40 to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[#facc15] text-[#451a03] text-[9.5px] font-black mb-1">
                          RG DIGITAL GOAT FARM PLANS
                        </span>
                        <h3 className="text-sm font-extrabold leading-tight truncate">
                          R-Level &amp; Breeding Packages · Daily Yield
                        </h3>
                      </div>
                      <img
                        src={LOGOS.darkGreenGold}
                        alt="RGF Seal"
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border-2 border-[#facc15] shrink-0 animate-float-gentle"
                      />
                    </div>
                  </div>
                </div>

                {/* 2D Segmented Toggle: R-Level Plan Tasks | Breeding Flock Plans */}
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
                    R-Level Plans (Intern–R9)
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
                    Breeding Flock (G1–G3)
                  </button>
                </div>

                {/* Active Summary Card */}
                <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3.5 shadow-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] text-[#4b6355]">
                      Active: <strong className="text-[#132a1c]">{activePlanName}</strong>
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateTo('ranch')}
                      className="text-[10.5px] font-extrabold text-[#15803d] bg-[#edf6ef] px-2.5 py-1 rounded-lg border border-[#cde0d1] shrink-0"
                    >
                      Income Table →
                    </button>
                  </div>
                  <p className="text-[12px] text-[#4b6355]">
                    Active Stock: <strong className="text-[#132a1c]">{activeStockText}</strong>
                  </p>
                  <div className="flex items-center justify-between pt-0.5">
                    <p className="text-[12px] text-[#4b6355] tabular-nums">
                      Daily Income: <strong className="text-[#15803d]">RM {dailyReturnAmount.toFixed(2)}</strong>
                    </p>
                    <p className="text-[11px] text-[#4b6355] tabular-nums">
                      Daily Tasks: <strong className="text-[#132a1c]">{maxFeedingRounds} Tasks</strong>
                    </p>
                  </div>
                </div>

                {/* Unique Plan Package Cards with Continuous Logo Motion */}
                <div className="space-y-3.5">
                  {visibleTiers.map((tier, idx) => {
                    const isSelected = selectedTier?.id === tier.id;
                    const isActive = activePlanId === tier.id;
                    const isLocked = Boolean(tier.locked) && !isActive;
                    const canAfford = !isLocked && walletBalance >= tier.minAmount && tier.minAmount > 0;
                    const dailyIncome = Number((tier.maxRounds * tier.taskReward).toFixed(2));
                    const monthlyIncome = Number((dailyIncome * 30).toFixed(0));
                    const isGoldTier =
                      tier.featured ||
                      tier.category === 'breeding' ||
                      ['R5', 'R6', 'R7', 'R8', 'R9', 'G1', 'G2', 'G3'].includes(
                        tier.levelCode || ''
                      );

                    return (
                      <div
                        key={tier.id}
                        onClick={() => handlePlanCardClick(tier)}
                        className={`relative overflow-hidden rounded-2xl border border-b-[4px] transition-all cursor-pointer ${
                          isActive
                            ? 'bg-gradient-to-br from-[#ecfdf5] via-[#dcfce7] to-[#f0fdf4] border-[#15803d] ring-2 ring-[#16a34a]/40 shadow-md'
                            : isLocked
                            ? 'bg-[#f8fafc] border-[#cbd5e1] opacity-85 hover:border-[#94a3b8]'
                            : isSelected
                            ? 'bg-gradient-to-br from-[#f0fdf4] to-[#ffffff] border-[#16a34a] ring-1 ring-[#16a34a]/30 shadow-sm'
                            : isGoldTier
                            ? 'bg-gradient-to-br from-[#fffef7] via-white to-[#f0fdf4] border-[#d4af37] hover:border-[#b45309] shadow-xs'
                            : 'bg-white border-[#cde0d1] hover:border-[#86efac] shadow-2xs'
                        }`}
                      >
                        {(isActive || (tier.featured && !isLocked)) && (
                          <span className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-shine-sweep pointer-events-none" />
                        )}

                        {/* Top Package Crest Strip */}
                        <div
                          className={`px-3.5 py-2 flex items-center justify-between gap-2 border-b ${
                            isActive
                              ? 'bg-[#14532d] text-white border-[#166534]'
                              : isLocked
                              ? 'bg-[#e2e8f0] text-[#334155] border-[#cbd5e1]'
                              : isGoldTier
                              ? 'bg-gradient-to-r from-[#14532d] via-[#166534] to-[#15803d] text-white border-[#eab308]/40'
                              : 'bg-[#f1f8f3] text-[#132a1c] border-[#dce6de]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {tier.levelCode && (
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-black tracking-wide shrink-0 ${
                                  isLocked
                                    ? 'bg-[#475569] text-white'
                                    : isActive || isGoldTier
                                    ? 'bg-[#facc15] text-[#451a03]'
                                    : 'bg-[#14532d] text-white'
                                }`}
                              >
                                {tier.levelCode}
                              </span>
                            )}
                            <h3 className="text-[12.5px] font-extrabold leading-tight truncate">
                              {tier.name}
                            </h3>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-md text-[9.5px] font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                              isActive
                                ? 'bg-[#4ade80] text-[#052e16]'
                                : isLocked
                                ? 'bg-[#334155] text-[#f8fafc]'
                                : tier.featured
                                ? 'bg-[#ea580c] text-white'
                                : isGoldTier
                                ? 'bg-white/15 text-[#fef08a]'
                                : 'bg-white text-[#3f5949] border border-[#cde0d1]'
                            }`}
                          >
                            {isActive ? (
                              planExpiresAt
                                ? `Active · ${formatValidDate(planExpiresAt)}`
                                : 'Active Plan ✓'
                            ) : isLocked ? (
                              <>
                                <Lock className="w-2.5 h-2.5" />
                                <span>Locked</span>
                              </>
                            ) : tier.minAmount === 0 ? (
                              tr(lang, '1 Day Only', '1 Hari Sahaja')
                            ) : (
                              tr(lang, `${getPlanValidityDays(tier)} Days Valid`, `Sah ${getPlanValidityDays(tier)} Hari`)
                            )}
                          </span>
                        </div>

                        {/* Card Main Body with Motion Logo & Structured Profit Telemetry */}
                        <div className="p-3.5 flex items-center gap-3.5 relative">
                          {/* Animated Floating Plan Package Logo */}
                          <div className="relative shrink-0">
                            <div
                              className={`w-[72px] h-[72px] rounded-2xl p-[3px] ${
                                isLocked
                                  ? 'bg-[#cbd5e1]'
                                  : isActive || isGoldTier
                                  ? 'animate-plan-halo bg-gradient-to-br from-[#fde047] via-[#16a34a] to-[#14532d]'
                                  : 'animate-plan-halo bg-gradient-to-br from-[#86efac] to-[#16a34a]'
                              }`}
                              style={{ animationDelay: `${(idx % 5) * 0.28}s` }}
                            >
                              <div className="w-full h-full rounded-[13px] overflow-hidden bg-[#f7f9f5] relative">
                                <img
                                  src={tier.logoSrc}
                                  alt={tier.name}
                                  referrerPolicy="no-referrer"
                                  className={`w-full h-full object-cover ${
                                    isLocked ? 'grayscale opacity-60' : 'animate-plan-logo-motion'
                                  }`}
                                  style={{ animationDelay: `${(idx % 6) * 0.24}s` }}
                                />
                                {isLocked && (
                                  <div className="absolute inset-0 bg-slate-900/35 flex items-center justify-center">
                                    <Lock className="w-5 h-5 text-white drop-shadow" />
                                  </div>
                                )}
                              </div>
                            </div>
                            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-[1px] rounded-md bg-[#14532d] text-[#fef08a] text-[9px] font-black border border-[#facc15]/60 whitespace-nowrap shadow-2xs tabular-nums">
                              RM {tier.taskReward.toFixed(2)}/task
                            </span>
                          </div>

                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[11px] font-semibold text-[#4b6355] truncate">
                                {tier.stockLabel}
                              </p>
                              <span
                                className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded whitespace-nowrap shrink-0 tabular-nums ${
                                  isLocked
                                    ? 'text-[#475569] bg-[#e2e8f0]'
                                    : 'text-[#15803d] bg-[#dcfce7]'
                                }`}
                              >
                                {isLocked
                                  ? t.comingSoon
                                  : tier.minAmount > 0
                                  ? `${((dailyIncome / tier.minAmount) * 100).toFixed(1)}% / ${tr(lang, 'day', 'hari')}`
                                  : `${tier.durationDays}d ${tr(lang, 'Free', 'Percuma')}`}
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#f4faf5] border border-[#dce6de] p-2 text-center text-[10.5px] tabular-nums">
                              <div className="flex flex-col items-center justify-center">
                                <span className="text-[#4b6355] inline-flex items-center justify-center gap-1 text-[9.5px] font-bold">
                                  <Coins className="w-3 h-3 text-[#b45309] shrink-0" />
                                  <span>{t.price}</span>
                                </span>
                                <strong className="text-[#132a1c] font-extrabold mt-0.5 text-[11.5px]">
                                  {tier.minAmount === 0
                                    ? tr(lang, 'Free', 'Percuma')
                                    : `RM ${tier.minAmount.toLocaleString()}`}
                                </strong>
                                <span className="text-[8.5px] text-[#64796c] font-semibold">
                                  {tr(lang, 'Entry Capital', 'Modal Masuk')}
                                </span>
                              </div>
                              <div className="border-x border-[#dce6de] px-1 flex flex-col items-center justify-center">
                                <span className="text-[#15803d] inline-flex items-center justify-center gap-1 text-[9.5px] font-bold">
                                  <TrendingUp className="w-3 h-3 text-[#16a34a] shrink-0" />
                                  <span>{t.dailyYield}</span>
                                </span>
                                <strong className="text-[#15803d] font-extrabold mt-0.5 text-[11.5px]">
                                  RM {dailyIncome.toLocaleString()}
                                </strong>
                                <span className="text-[8.5px] text-[#16a34a] font-semibold">
                                  {tier.minAmount > 0
                                    ? `+${((dailyIncome / tier.minAmount) * 100).toFixed(1)}% ROI`
                                    : tr(lang, 'Starter Bonus', 'Bonus Permulaan')}
                                </span>
                              </div>
                              <div className="flex flex-col items-center justify-center">
                                <span className="text-[#b45309] inline-flex items-center justify-center gap-1 text-[9.5px] font-bold">
                                  <BarChart2 className="w-3 h-3 text-[#d97706] shrink-0" />
                                  <span>{tier.minAmount === 0 ? t.validity : tr(lang, '30-Day', '30-Hari')}</span>
                                </span>
                                <strong className="text-[#b45309] font-extrabold mt-0.5 text-[11.5px]">
                                  {tier.minAmount === 0
                                    ? `${tier.durationDays}d ${tr(lang, 'Trial', 'Percubaan')}`
                                    : `RM ${monthlyIncome.toLocaleString()}`}
                                </strong>
                                <span className="text-[8.5px] text-[#64796c] font-semibold">
                                  {tier.minAmount === 0 ? t.freePeriod : t.monthlyEst}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[10.5px] font-extrabold tabular-nums">
                              <span className="text-[#3f5949] inline-flex items-center gap-1 min-w-0 truncate">
                                <Clock className="w-3 h-3 text-[#15803d] shrink-0" />
                                <span className="truncate">
                                  {isActive && planExpiresAt
                                    ? `${tr(lang, 'Valid till', 'Sah hingga')} ${formatValidDate(planExpiresAt)}`
                                    : `${tier.maxRounds} ${t.tasksPerDay} · ${getPlanValidityDays(tier)}d ${tr(lang, 'Valid', 'Sah')}`}
                                </span>
                              </span>
                              <span
                                className={`px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                                  isActive
                                    ? 'bg-[#14532d] text-[#fef08a]'
                                    : isLocked
                                    ? 'bg-[#e2e8f0] text-[#475569] border border-[#cbd5e1]'
                                    : canAfford
                                    ? 'bg-[#16a34a] text-white shadow-2xs'
                                    : 'bg-[#edf6ef] text-[#14532d] border border-[#cde0d1]'
                                }`}
                              >
                                {isActive ? (
                                  t.running
                                ) : isLocked ? (
                                  <>
                                    <Lock className="w-3 h-3" />
                                    <span>{t.lockedSoon}</span>
                                  </>
                                ) : canAfford ? (
                                  t.buyActivate
                                ) : tier.minAmount === 0 ? (
                                  `${tr(lang, 'Start', 'Mula')} ${tier.durationDays}d ${tr(lang, 'Free', 'Percuma')} →`
                                ) : (
                                  t.planDetails
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Plan Action CTA */}
                {selectedTier && (
                  <button
                    onClick={() => handlePlanCardClick(selectedTier)}
                    className="relative overflow-hidden w-full bg-[#16a34a] hover:bg-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white font-extrabold text-[13px] py-3.5 rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
                  >
                    <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
                    <span className="relative">
                      {walletBalance >= selectedTier.minAmount && selectedTier.minAmount > 0
                        ? `Buy & Activate ${selectedTier.levelCode || selectedTier.name} (RM ${selectedTier.minAmount.toLocaleString()})`
                        : `View ${selectedTier.levelCode || selectedTier.name} Plan Details`}
                    </span>
                    <ArrowRight className="w-4 h-4 relative" />
                  </button>
                )}

                {/* Active Task Duty Progress Card */}
                <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3.5 shadow-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[13px] font-extrabold text-[#132a1c] truncate">
                      Active Task Duty • {activePlan ? activePlan.name : 'Select a Plan'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => navigateTo('tasks')}
                      className="text-[10.5px] font-extrabold text-[#15803d] bg-[#edf6ef] px-2.5 py-1 rounded-lg border border-[#cde0d1] shrink-0"
                    >
                      Daily Tasks →
                    </button>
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

                {/* Live Royal Goat Task Cards (Strictly within Active Plan's Daily Profit Cap) */}
                <div className="space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[13px] font-extrabold text-[#132a1c]">
                      Live Royal Goat Task Cards
                    </h3>
                    <span className="text-[10.5px] font-semibold text-[#15803d] tabular-nums">
                      {activePlan
                        ? `Today Earned: RM ${todayTaskIncome.toFixed(2)} / RM ${dailyReturnAmount.toFixed(2)}`
                        : 'Select a Plan First'}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {visibleRanchTasks.map((task) => {
                      const planReward = getRanchTaskEffectiveReward(task);
                      return (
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
                                {activePlan && remainingPlanProfitToday <= 0 && task.status !== 'completed'
                                  ? `Plan Cap Reached (RM ${dailyReturnAmount.toFixed(2)}/day)`
                                  : `Earn RM ${planReward.toFixed(2)}`}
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
                                    : 'bg-[#edf6ef] border-[#86efac] text-[#14532d]'
                                }`}
                              >
                                {canProcessPlanWork ? (
                                  <>
                                    {planReward > 0 ? 'Start Task' : 'Check Unit'} <ArrowRight className="w-3 h-3" />
                                  </>
                                ) : (
                                  <>
                                    Select Plan <ArrowRight className="w-3 h-3" />
                                  </>
                                )}
                              </button>
                            )}
                            {task.status === 'locked' && (
                              <span className="bg-[#edf2ee] text-[#64796c] text-[10.5px] font-semibold px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {task.lockText || 'Queued'}
                              </span>
                            )}
                            <ChevronRight className="w-4 h-4 text-[#8ca394]" />
                          </div>
                        </div>
                      );
                    })}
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
                        {activePlan ? `${activePlan.name} — Active` : 'Royal Goat Unit — View Daily Tasks'}
                      </h4>
                      <p className="text-[11px] text-[#4b6355] mt-1 tabular-nums">
                        • Daily Plan Profit Cap: <strong className="text-[#132a1c]">RM {dailyReturnAmount.toFixed(2)}</strong>
                      </p>
                      <p className="text-[11px] text-[#4b6355] tabular-nums">
                        • Feeding Rounds: <strong className="text-[#132a1c]">{feedingRoundsDone} / {maxFeedingRounds}</strong>
                      </p>
                      {activePlan && planExpiresAt && (
                        <p className="text-[11px] text-[#15803d] font-semibold tabular-nums">
                          • {tr(lang, 'Valid Until', 'Sah Hingga')}:{' '}
                          <strong>{formatValidDate(planExpiresAt)}</strong>{' '}
                          ({Math.max(1, Math.ceil((planExpiresAt - Date.now()) / 86400000))}d{' '}
                          {tr(lang, 'left', 'baki')})
                        </p>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8ca394] shrink-0" />
                  </div>
                </div>

                {/* Bottom Claim Remaining Yield CTA */}
                <button
                  onClick={handleClaimTodayRanchEarnings}
                  disabled={earningsClaimedToday || (Boolean(activePlan) && remainingPlanProfitToday <= 0)}
                  className={`w-full font-bold text-[13px] py-3.5 rounded-xl shadow-sm transition tabular-nums ${
                    !canProcessPlanWork || !activePlan
                      ? 'bg-[#edf6ef] border border-[#cde0d1] text-[#14532d]'
                      : earningsClaimedToday || remainingPlanProfitToday <= 0
                      ? 'bg-[#dce6de] text-[#4b6355] cursor-default'
                      : 'bg-[#14532d] hover:bg-[#166534] border-b-[3px] border-[#052e16] active:translate-y-[1px] text-white'
                  }`}
                >
                  {!canProcessPlanWork || !activePlan
                    ? 'Select a Ranch Plan to Claim Daily Yield'
                    : earningsClaimedToday || remainingPlanProfitToday <= 0
                    ? `Daily Plan Profit Complete (RM ${dailyReturnAmount.toFixed(2)} / RM ${dailyReturnAmount.toFixed(2)}) ✓`
                    : `Claim Remaining Plan Yield (RM ${remainingPlanProfitToday.toFixed(2)})`}
                </button>

                {/* JOB POSITION DETAILS BANNER (Below Plan Packages & Tasks) */}
                <div className="rounded-2xl bg-gradient-to-br from-[#0e4223] via-[#14532d] to-[#166534] border-2 border-[#eab308]/65 p-4 text-white space-y-3 shadow-sm">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-[#facc15] text-[#451a03] text-[9.5px] font-black mb-1">
                        RGF JOB POSITION DETAILS
                      </span>
                      <h3 className="text-sm font-extrabold leading-tight">
                        Farm Staff Positions &amp; Online Moderator Career
                      </h3>
                      <p className="text-[11px] text-emerald-100/90 mt-0.5">
                        Unlock Online Moderator monthly salary when 15+ valid referrals &amp; rank tasks are completed.
                      </p>
                    </div>
                    <img
                      src={LOGOS.goldLaurelBadge}
                      alt="RGF Position Badge"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover border border-[#facc15] shrink-0"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-xl bg-black/25 border border-white/15 p-2.5 space-y-0.5">
                      <span className="text-[10px] text-[#fef08a] font-bold block">Farm Staff Positions</span>
                      <strong className="block font-extrabold">Intern (Free) → R9</strong>
                      <span className="text-[10px] text-emerald-100/85 block tabular-nums">
                        RM 5/day – RM 10,800/day
                      </span>
                    </div>
                    <div className="rounded-xl bg-black/25 border border-white/15 p-2.5 space-y-0.5">
                      <span className="text-[10px] text-[#fef08a] font-bold block">Online Moderator (15+ Ref)</span>
                      <strong className="block font-extrabold">Intern → Founding Partner</strong>
                      <span className="text-[10px] text-emerald-100/85 block tabular-nums">
                        RM 600 – RM 100,000+/mo
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModal('checkin')}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#451a03] text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition"
                  >
                    <span>Open Job Position &amp; Promotion Hub</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* BANNER 2 (BOTTOM CARD 1): Boer & Saanen Automated Herd Operations */}
                <div className="relative rounded-2xl overflow-hidden border border-[#cde0d1] bg-white shadow-xs">
                  <div className="relative h-28 w-full bg-[#0f3d21]">
                    <img
                      src={LOGOS.goatFarmWide}
                      alt="RGF Boer & Saanen Dairy Pasture Banner"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-70"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#052e16]/90 via-[#14532d]/65 to-transparent" />
                    <div className="absolute inset-0 p-3.5 flex items-center justify-between gap-2 text-white">
                      <div className="min-w-0 space-y-0.5">
                        <span className="text-[10px] font-black text-[#fef08a] uppercase">
                          1000+ Dairy Goats · Automated Milking
                        </span>
                        <h4 className="text-xs font-extrabold leading-tight truncate">
                          RGF Commercial Goat Breeding &amp; Milk Logistics
                        </h4>
                        <p className="text-[10.5px] text-emerald-100/90 truncate">
                          10+ Refrigerated Delivery Vans · Daily Settled Yield
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateTo('ranch')}
                        className="px-3 py-1.5 rounded-xl bg-white text-[#14532d] text-[10.5px] font-extrabold whitespace-nowrap shrink-0"
                      >
                        Income Table
                      </button>
                    </div>
                  </div>
                </div>

                {/* BANNER 3 (BOTTOM CARD 2): Partner Recruitment & Monthly Salary */}
                <div className="relative rounded-2xl overflow-hidden border border-[#cde0d1] bg-white shadow-xs">
                  <div className="relative h-28 w-full bg-[#0f3d21]">
                    <img
                      src={LOGOS.emeraldMeadowCrest}
                      alt="RGF Online Moderator Recruitment Banner"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-65"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#052e16]/92 via-[#14532d]/70 to-transparent" />
                    <div className="absolute inset-0 p-3.5 flex items-center justify-between gap-2 text-white">
                      <div className="min-w-0 space-y-0.5">
                        <span className="text-[10px] font-black text-[#fef08a] uppercase">
                          6-Tier RGF Management Ladder
                        </span>
                        <h4 className="text-xs font-extrabold leading-tight truncate">
                          Invite {siteConfig.moderatorMinReferrals ?? 15}+ Friends · Unlock Moderator Salary
                        </h4>
                        <p className="text-[10.5px] text-emerald-100/90 truncate">
                          Monthly Evaluation 1st · Credited Directly 15th
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveModal('checkin')}
                        className="px-3 py-1.5 rounded-xl bg-[#facc15] text-[#451a03] text-[10.5px] font-extrabold whitespace-nowrap shrink-0"
                      >
                        Check Rank
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              SCREEN 5: RANCH · RGF STAFF & HERD INCOME SCHEDULE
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
                      Royal Goat Ranch &amp; Schedule
                    </h2>
                    <p className="text-[11px] text-[#5c7264]">
                      RGF Official Level Income Table &amp; Herd Stock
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
                {/* BANNER 1 (ABOVE CARD): RG Digital Farm Story & Income Schedule Banner */}
                <div className="relative rounded-2xl overflow-hidden border border-[#166534]/50 shadow-sm bg-[#0f3d21]">
                  <div className="relative h-36 w-full">
                    <img
                      src={LOGOS.digitalFarmPanorama}
                      alt="RGF Digital Farm Banner"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#052e16]/90 via-[#052e16]/35 to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
                      <div className="min-w-0">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-[#facc15] text-[#451a03] text-[9.5px] font-black mb-1">
                          RG DIGITAL FARM SCHEDULE
                        </span>
                        <h3 className="text-sm font-extrabold leading-tight truncate">
                          RGF Staff Levels &amp; Daily Dairy Yield Table
                        </h3>
                      </div>
                      <img
                        src={LOGOS.darkGreenGold}
                        alt="RGF Crest"
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border-2 border-[#facc15] shrink-0"
                      />
                    </div>
                  </div>
                </div>

                {/* RGF Goat Logo + Official Income Schedule Card (Moved to Ranch Page) */}
                <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl overflow-hidden shadow-xs">
                  <div className="bg-[#0e4223] px-3.5 py-3 text-white flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={LOGOS.darkGreenGold}
                        alt="RGF Royal Goat Farm Logo"
                        className="w-11 h-11 rounded-full object-cover border-2 border-amber-300 shrink-0"
                      />
                      <div className="min-w-0">
                        <h3 className="text-[13.5px] font-extrabold leading-tight truncate">
                          RGF Staff &amp; Herd Income Schedule
                        </h3>
                        <p className="text-[10px] text-emerald-100/90 truncate">
                          Tap any level to inspect details or buy with wallet balance
                        </p>
                      </div>
                    </div>
                    <img
                      src={LOGOS.goatFarmWide}
                      alt="RGF Goat Herd"
                      className="w-11 h-11 rounded-xl object-cover border border-white/30 shrink-0"
                    />
                  </div>

                  {/* Dynamic Official RGF Table matching uploaded schedule (Intern, R1..R9) */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-center border-collapse text-[10.5px] tabular-nums">
                      <thead>
                        <tr className="bg-[#14532d] text-white font-extrabold border-b border-[#16a34a]">
                          <th className="py-2 px-1.5">Level</th>
                          <th className="py-2 px-1.5">Price</th>
                          <th className="py-2 px-1">Tasks</th>
                          <th className="py-2 px-1">Unit</th>
                          <th className="py-2 px-1.5">Daily</th>
                          <th className="py-2 px-1.5">30 Days</th>
                          <th className="py-2 px-1.5">365-Day</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tiers
                          .filter((t) => t.enabled && t.category === 'dairy')
                          .map((tier) => {
                            const daily = Number((tier.maxRounds * tier.taskReward).toFixed(2));
                            const monthly = daily * 30;
                            const yearly = daily * 365;
                            const isIntern = tier.minAmount === 0;
                            const isActive = activePlanId === tier.id;
                            return (
                              <tr
                                key={tier.id}
                                onClick={() => handlePlanCardClick(tier)}
                                className={`border-b border-[#d1fae5] cursor-pointer transition hover:bg-[#ecfdf5] ${
                                  isActive ? 'bg-[#dcfce7] font-extrabold' : 'bg-white'
                                }`}
                              >
                                <td className="py-2 px-1.5 font-extrabold text-[#14532d]">
                                  {tier.levelCode || tier.id.toUpperCase()}
                                  {isActive && ' ✓'}
                                </td>
                                <td className="py-2 px-1.5 font-bold text-[#132a1c]">
                                  {isIntern ? '-' : tier.minAmount.toLocaleString()}
                                </td>
                                <td className="py-2 px-1">{tier.maxRounds}</td>
                                <td className="py-2 px-1">{tier.taskReward}</td>
                                <td className="py-2 px-1.5 font-extrabold text-[#15803d]">{daily}</td>
                                <td className="py-2 px-1.5">{isIntern ? '-' : monthly.toLocaleString()}</td>
                                <td className="py-2 px-1.5 font-semibold">{isIntern ? '-' : yearly.toLocaleString()}</td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Active Ranch Herd Summary + Quick Jump to Income Plan Tasks */}
                <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3.5 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] text-[#4b6355]">
                      Active Plan: <strong className="text-[#132a1c]">{activePlanName}</strong>
                    </p>
                    <span className="text-[11px] font-extrabold text-[#15803d] tabular-nums">
                      Balance: RM {walletBalance.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-[12px] text-[#4b6355]">
                    Active Stock: <strong className="text-[#132a1c]">{activeStockText}</strong>
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => navigateTo('income')}
                      className="py-2.5 px-3 rounded-xl bg-[#16a34a] border-b-[3px] border-[#14532d] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <span>Open Plan Tasks</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('tasks')}
                      className="py-2.5 px-3 rounded-xl bg-[#edf6ef] border border-[#cde0d1] text-[#14532d] text-xs font-extrabold flex items-center justify-center gap-1.5"
                    >
                      <span>Daily Goat Tasks</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* JOB POSITION DETAILS BANNER (Directly below Income Schedule) */}
                <div className="rounded-2xl bg-gradient-to-br from-[#0e4223] via-[#14532d] to-[#166534] border-2 border-[#eab308]/65 p-4 text-white space-y-3 shadow-sm">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-[#facc15] text-[#451a03] text-[9.5px] font-black mb-1">
                        RGF JOB POSITION DETAILS
                      </span>
                      <h3 className="text-sm font-extrabold leading-tight">
                        Farm Staff Roles &amp; Online Moderator Career
                      </h3>
                      <p className="text-[11px] text-emerald-100/90 mt-0.5">
                        Complete daily herd rounds or invite 15+ valid members to unlock monthly Partner salary.
                      </p>
                    </div>
                    <img
                      src={LOGOS.goldLaurelBadge}
                      alt="RGF Position Badge"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-xl object-cover border border-[#facc15] shrink-0"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-xl bg-black/25 border border-white/15 p-2.5 space-y-0.5">
                      <span className="text-[10px] text-[#fef08a] font-bold block">Farm Staff Positions</span>
                      <strong className="block font-extrabold">Intern (Free) → R9</strong>
                      <span className="text-[10px] text-emerald-100/85 block tabular-nums">
                        RM 5/day – RM 10,800/day
                      </span>
                    </div>
                    <div className="rounded-xl bg-black/25 border border-white/15 p-2.5 space-y-0.5">
                      <span className="text-[10px] text-[#fef08a] font-bold block">Online Moderator (15+ Ref)</span>
                      <strong className="block font-extrabold">Intern → Founding Partner</strong>
                      <span className="text-[10px] text-emerald-100/85 block tabular-nums">
                        RM 600 – RM 100,000+/mo
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-white/10 border border-white/15 p-2.5 text-[10.5px] text-emerald-50 space-y-1 leading-snug">
                    <p>
                      <strong>Work Schedule:</strong> Intern (Mon–Sun) · R1–R9 Staff (Mon–Fri) · Withdrawal 10:00 AM–5:00 PM (Min RM {siteConfig.minWithdraw.toFixed(0)} MYR).
                    </p>
                    <p>
                      <strong>Promotion Rule:</strong> 15+ Direct Tier-1 valid invites (≥ RM {siteConfig.moderatorMinInviteBalance ?? 150} balance) auto-unlocks Online Moderator application. Salary evaluated 1st, paid 15th.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModal('checkin')}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#facc15] hover:bg-[#fde047] text-[#451a03] text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs transition"
                  >
                    <span>Open Job Position &amp; Promotion Hub</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* BANNER 2 (BOTTOM SECTION 1): Boer & Saanen Automated Herd Operations Banner */}
                <div className="relative rounded-2xl overflow-hidden border border-[#cde0d1] bg-white shadow-xs">
                  <div className="relative h-28 w-full bg-[#0f3d21]">
                    <img
                      src={LOGOS.goatFarmWide}
                      alt="RGF Boer & Saanen Dairy Pasture Banner"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-70"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#052e16]/90 via-[#14532d]/65 to-transparent" />
                    <div className="absolute inset-0 p-3.5 flex items-center justify-between gap-2 text-white">
                      <div className="min-w-0 space-y-0.5">
                        <span className="text-[10px] font-black text-[#fef08a] uppercase">
                          1000+ Dairy Goats · Automated Milking
                        </span>
                        <h4 className="text-xs font-extrabold leading-tight truncate">
                          RGF Commercial Goat Breeding &amp; Milk Logistics
                        </h4>
                        <p className="text-[10.5px] text-emerald-100/90 truncate">
                          10+ Refrigerated Delivery Vans · Daily Settled Yield
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateTo('income')}
                        className="px-3 py-1.5 rounded-xl bg-white text-[#14532d] text-[10.5px] font-extrabold whitespace-nowrap shrink-0"
                      >
                        View Plans
                      </button>
                    </div>
                  </div>
                </div>

                {/* BANNER 3 (BOTTOM SECTION 2): Partner Recruitment & Monthly Salary Banner */}
                <div className="relative rounded-2xl overflow-hidden border border-[#cde0d1] bg-white shadow-xs">
                  <div className="relative h-28 w-full bg-[#0f3d21]">
                    <img
                      src={LOGOS.emeraldMeadowCrest}
                      alt="RGF Online Moderator Recruitment Banner"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-65"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#052e16]/92 via-[#14532d]/70 to-transparent" />
                    <div className="absolute inset-0 p-3.5 flex items-center justify-between gap-2 text-white">
                      <div className="min-w-0 space-y-0.5">
                        <span className="text-[10px] font-black text-[#fef08a] uppercase">
                          6-Tier RGF Management Ladder
                        </span>
                        <h4 className="text-xs font-extrabold leading-tight truncate">
                          Invite {siteConfig.moderatorMinReferrals ?? 15}+ Friends · Unlock Moderator Salary
                        </h4>
                        <p className="text-[10.5px] text-emerald-100/90 truncate">
                          Monthly Evaluation 1st · Credited Directly 15th
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveModal('checkin')}
                        className="px-3 py-1.5 rounded-xl bg-[#facc15] text-[#451a03] text-[10.5px] font-extrabold whitespace-nowrap shrink-0"
                      >
                        Check Rank
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------------------
              SCREEN 6: MY ACCOUNT · USER PROFILE, SETTINGS & PAYMENT BINDING
             --------------------------------------------------------------- */}
          {screen === 'profile' && (() => {
            const boundGatewayIds = new Set(userProfile.boundAccounts.map((b) => b.gatewayId));
            const unboundGateways = enabledGateways.filter((g) => !boundGatewayIds.has(g.id));
            const selectedBindGateway =
              enabledGateways.find((g) => g.id === bindGatewayId) || unboundGateways[0] || null;
            const isSelectedBindGatewayLocked = selectedBindGateway
              ? boundGatewayIds.has(selectedBindGateway.id)
              : true;

            return (
              <div className="space-y-3.5 pb-8">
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
                    <div className="min-w-0">
                      <h2 className="text-[14px] font-extrabold text-[#132a1c] leading-tight truncate">
                        {t.myAccountProfile}
                      </h2>
                      <p className="text-[10.5px] text-[#5c7264] truncate">
                        {t.profileSub}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <LanguageToggle lang={lang} onChange={setLang} compact />
                    <button
                      type="button"
                      onClick={() => setProfileTab('settings')}
                      aria-label="Profile Settings"
                      className="w-8 h-8 rounded-xl bg-[#edf6ef] border border-[#cde0d1] flex items-center justify-center text-[#14532d]"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleUserLogout}
                      aria-label={t.signOut}
                      className="px-2 h-8 rounded-xl bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fecaca] text-[#b91c1c] text-[10.5px] font-extrabold inline-flex items-center gap-1 transition"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{t.signOut}</span>
                    </button>
                  </div>
                </div>

                <div className="px-4 space-y-3.5">
                  {/* Member Profile Summary Card */}
                  <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3.5 shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#16a34a] shrink-0 shadow-2xs">
                          <img
                            src={userProfile.avatarLogo || LOGOS.darkGreenGold}
                            alt="Member Crest"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-[14px] font-extrabold text-[#132a1c] truncate">
                              {userProfile.fullName}
                            </h3>
                            <span className="px-1.5 py-0.5 rounded-md bg-[#dcfce7] text-[#15803d] text-[9.5px] font-extrabold shrink-0">
                              {userProfile.memberId}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#5c7264] truncate flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3 text-[#16a34a] shrink-0" />
                            <span>{userProfile.email || 'Email not set — tap Profile Settings'}</span>
                          </p>
                          <p className="text-[10.5px] text-[#64796c] truncate">
                            Phone: {userProfile.phone || '+60'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-[#edf3ee] text-[10px] font-bold">
                      <div className="bg-[#f7faf7] border border-[#dce6de] rounded-xl px-2 py-1.5 text-center">
                        <span className="text-[#64796c] block">Bound Gateways</span>
                        <strong className="text-[#14532d]">
                          {userProfile.boundAccounts.length} / {enabledGateways.length}
                        </strong>
                      </div>
                      <div className="bg-[#f7faf7] border border-[#dce6de] rounded-xl px-2 py-1.5 text-center">
                        <span className="text-[#64796c] block">Fund Password</span>
                        <strong className={userProfile.fundPassword ? 'text-[#15803d]' : 'text-[#b45309]'}>
                          {userProfile.fundPassword ? 'Set ✓' : 'Not Set'}
                        </strong>
                      </div>
                      <div className="bg-[#f7faf7] border border-[#dce6de] rounded-xl px-2 py-1.5 text-center">
                        <span className="text-[#64796c] block">Email Status</span>
                        <strong className={userProfile.email ? 'text-[#15803d]' : 'text-[#b45309]'}>
                          {userProfile.email ? 'Saved ✓' : 'Unset'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Compact Download Our App (PWA) Banner in Account */}
                  {!isInstalled && (
                    <div className="bg-gradient-to-r from-[#e0f2fe] via-[#fef9c3] to-[#fde047]/65 border border-[#eab308]/80 rounded-2xl p-3 flex items-center justify-between gap-2.5 shadow-2xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src="/pwa-192x192.png"
                          alt="Download Our App"
                          className="w-10 h-10 rounded-xl border border-[#16a34a] object-cover shrink-0 bg-white"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#132a1c] truncate">
                            Download Our App
                          </p>
                          <p className="text-[10.5px] text-[#3f5949] truncate">
                            Install RGF standalone PWA on Home Screen
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleDownloadAppClick}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#14532d] hover:bg-[#166534] text-[#fef08a] text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>Install PWA</span>
                      </button>
                    </div>
                  )}

                  {/* Clean 3-Tab Profile Switcher */}
                  <div className="bg-[#e3eee5] border border-[#cde0d1] border-b-[3px] p-1 rounded-2xl grid grid-cols-3 gap-1">
                    {[
                      { id: 'wallet' as const, label: 'My Wallet' },
                      { id: 'binding' as const, label: 'Payment Bind' },
                      { id: 'settings' as const, label: 'Profile Settings' }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setProfileTab(tab.id)}
                        className={`py-2 px-2 rounded-xl text-[11px] font-extrabold transition-all border-b-[2px] ${
                          profileTab === tab.id
                            ? 'bg-[#16a34a] border-[#14532d] text-white shadow-xs'
                            : 'bg-white/75 border-transparent text-[#3f5949] hover:text-[#132a1c]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* TAB 1: MY WALLET & ACCOUNT OVERVIEW */}
                  {profileTab === 'wallet' && (
                    <div className="space-y-3.5">
                      {/* 2D Royal Goat Farm Balance Vault Card */}
                      <div className="relative rounded-2xl bg-gradient-to-br from-[#0e4223] via-[#14532d] to-[#082814] border border-[#1f6b3d] border-b-[4px] border-b-[#052e16] text-white p-4 shadow-md overflow-hidden">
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
                              {activePlan ? activePlan.name : hasDeposited ? 'Ready to Pick Plan' : 'Deposit Ready'}
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* Quick Bound Payment & Settings Menu */}
                      <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3.5 space-y-2.5 shadow-xs">
                        <div className="flex items-center justify-between">
                          <h4 className="text-[12.5px] font-extrabold text-[#132a1c]">
                            Account Security &amp; Bound Payment
                          </h4>
                          <button
                            type="button"
                            onClick={() => setProfileTab('binding')}
                            className="text-[10.5px] font-extrabold text-[#15803d] hover:underline"
                          >
                            Manage →
                          </button>
                        </div>

                        {userProfile.boundAccounts.length === 0 ? (
                          <div className="bg-[#f7faf7] border border-[#dce6de] rounded-xl p-2.5 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#5c7264]">
                              No payment account bound yet.
                            </span>
                            <button
                              type="button"
                              onClick={() => setProfileTab('binding')}
                              className="px-2.5 py-1 rounded-lg bg-[#16a34a] text-white text-[10.5px] font-extrabold shrink-0"
                            >
                              Bind Now
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {userProfile.boundAccounts.map((acc) => (
                              <div
                                key={acc.id}
                                className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                              >
                                <div className="min-w-0">
                                  <span className="font-extrabold text-[#14532d] block truncate">
                                    {acc.gatewayName}
                                  </span>
                                  <span className="text-[#4b6355] block truncate">
                                    {acc.accountName} · {acc.accountNumber}
                                  </span>
                                </div>
                                <span className="px-2 py-0.5 rounded-md bg-[#14532d] text-white text-[9.5px] font-extrabold shrink-0 inline-flex items-center gap-1">
                                  <Lock className="w-2.5 h-2.5" /> Bound
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setProfileTab('settings')}
                            className="py-2 px-3 rounded-xl bg-[#edf6ef] border border-[#cde0d1] text-[#14532d] text-[11px] font-extrabold flex items-center justify-center gap-1.5"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Password &amp; Email</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveModal('help');
                              handleMarkSupportReadByUser();
                            }}
                            className="py-2 px-3 rounded-xl bg-[#edf6ef] border border-[#cde0d1] text-[#14532d] text-[11px] font-extrabold flex items-center justify-center gap-1.5"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Live Support</span>
                          </button>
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
                  )}

                  {/* TAB 2: PAYMENT ACCOUNT BINDING (ONE-TIME LOCK PER GATEWAY) */}
                  {profileTab === 'binding' && (
                    <div className="space-y-3.5">
                      {/* Bound Accounts Display */}
                      <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-4 space-y-3 shadow-xs">
                        <div className="flex items-center justify-between border-b border-[#e4ece6] pb-2.5">
                          <div className="flex items-center gap-2">
                            <CreditCard className="w-4 h-4 text-[#16a34a]" />
                            <h3 className="text-[13.5px] font-extrabold text-[#132a1c]">
                              Bound Payment Accounts
                            </h3>
                          </div>
                          <span className="text-[10px] font-extrabold bg-[#edf6ef] text-[#14532d] px-2 py-0.5 rounded-full">
                            One-Time Bind Lock
                          </span>
                        </div>

                        <p className="text-[11px] text-[#5c7264] leading-snug bg-[#f7faf7] border border-[#dce6de] rounded-xl p-2.5">
                          Each payment gateway can only be bound <strong>once</strong> for withdrawal security. Once a gateway is bound, it is locked and cannot be bound again.
                        </p>

                        {userProfile.boundAccounts.length === 0 ? (
                          <div className="text-center py-4 text-xs text-[#64796c] bg-[#f9fcf9] border border-dashed border-[#cde0d1] rounded-xl">
                            No payment gateways bound yet. Bind your first account below.
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {userProfile.boundAccounts.map((acc) => (
                              <div
                                key={acc.id}
                                className="bg-[#f0fdf4] border border-[#86efac] rounded-xl p-3 flex items-center justify-between gap-2.5"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                                    <span className="text-xs font-extrabold text-[#14532d] truncate">
                                      {acc.gatewayName}
                                    </span>
                                  </div>
                                  <p className="text-[11.5px] font-bold text-[#132a1c] mt-0.5 truncate">
                                    {acc.accountName}
                                  </p>
                                  <p className="text-[11px] font-mono text-[#3f5949] truncate">
                                    {acc.accountNumber} · Bound {acc.boundAt}
                                  </p>
                                </div>
                                <span className="px-2.5 py-1 rounded-lg bg-[#14532d] text-white text-[10px] font-extrabold shrink-0 inline-flex items-center gap-1">
                                  <Lock className="w-3 h-3" />
                                  Locked
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Bind New Gateway Form */}
                      <form
                        onSubmit={handleBindPaymentAccount}
                        className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-4 space-y-3 shadow-xs"
                      >
                        <h3 className="text-[13.5px] font-extrabold text-[#132a1c] border-b border-[#e4ece6] pb-2">
                          Bind Payment Gateway Account
                        </h3>

                        <div className="space-y-1.5">
                          <label className="text-[11.5px] font-bold text-[#3f5949] block">
                            1. Select Payment Gateway
                          </label>
                          <div className="space-y-2">
                            {enabledGateways.map((gw) => {
                              const isLocked = boundGatewayIds.has(gw.id);
                              const isChosen = !isLocked && selectedBindGateway?.id === gw.id;
                              return (
                                <button
                                  key={gw.id}
                                  type="button"
                                  disabled={isLocked}
                                  onClick={() => setBindGatewayId(gw.id)}
                                  className={`w-full rounded-xl px-3 py-2.5 border flex items-center justify-between gap-2 text-left transition ${
                                    isLocked
                                      ? 'bg-[#f1f5f9] border-[#cbd5e1] text-[#64748b] cursor-not-allowed opacity-75'
                                      : isChosen
                                      ? 'bg-[#ecf7ee] border-[#16a34a] ring-1 ring-[#16a34a]/30 text-[#132a1c]'
                                      : 'bg-white border-[#cde0d1] hover:border-[#86efac] text-[#132a1c]'
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <span className="text-xs font-extrabold block truncate">
                                      {gw.name}
                                    </span>
                                    <span className="text-[10px] text-[#64796c] block truncate">
                                      {isLocked
                                        ? 'Already bound — cannot bind this gateway again'
                                        : gw.subtitle}
                                    </span>
                                  </div>
                                  {isLocked ? (
                                    <span className="px-2 py-0.5 rounded-md bg-[#475569] text-white text-[9.5px] font-extrabold shrink-0 inline-flex items-center gap-1">
                                      <Lock className="w-2.5 h-2.5" /> Bound
                                    </span>
                                  ) : isChosen ? (
                                    <span className="w-5 h-5 rounded-full bg-[#16a34a] text-white flex items-center justify-center shrink-0">
                                      <Check className="w-3 h-3 stroke-[3]" />
                                    </span>
                                  ) : null}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {unboundGateways.length === 0 ? (
                          <div className="bg-[#dcfce7] border border-[#86efac] rounded-xl p-3 text-center text-xs font-bold text-[#14532d]">
                            All available payment gateways are already bound and locked to your profile.
                          </div>
                        ) : (
                          <>
                            <div className="space-y-1.5 text-xs">
                              <label className="font-bold text-[#3f5949] block">
                                2. Account Holder Full Name
                              </label>
                              <input
                                type="text"
                                value={bindAccountName}
                                onChange={(e) => setBindAccountName(e.target.value)}
                                placeholder="e.g. Ahmad Bin Abdullah"
                                className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
                              />
                            </div>

                            <div className="space-y-1.5 text-xs">
                              <label className="font-bold text-[#3f5949] block">
                                3. Account / eWallet Number ({selectedBindGateway?.name})
                              </label>
                              <input
                                type="text"
                                value={bindAccountNumber}
                                onChange={(e) => setBindAccountNumber(e.target.value)}
                                placeholder="e.g. 0123456789 or Bank Account No."
                                className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold font-mono outline-none"
                              />
                            </div>

                            <button
                              type="submit"
                              disabled={isSelectedBindGatewayLocked}
                              className="w-full py-3 rounded-xl bg-[#16a34a] hover:bg-[#15803d] disabled:bg-[#cbd5e1] border-b-[3px] border-[#14532d] text-white text-xs font-extrabold transition"
                            >
                              Bind &amp; Lock Payment Account
                            </button>
                          </>
                        )}
                      </form>
                    </div>
                  )}

                  {/* TAB 3: PROFILE SETTINGS (EMAIL, NAME, LOGIN PASSWORD, FUND PASSWORD) */}
                  {profileTab === 'settings' && (
                    <div className="space-y-3.5">
                      {/* Profile Info & Email Setup */}
                      <form
                        onSubmit={handleSaveProfileInfo}
                        className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-4 space-y-3 shadow-xs text-xs"
                      >
                        <div className="flex items-center gap-2 border-b border-[#e4ece6] pb-2">
                          <UserCheck className="w-4 h-4 text-[#16a34a]" />
                          <h3 className="text-[13.5px] font-extrabold text-[#132a1c]">
                            Personal Info &amp; Email Settings
                          </h3>
                        </div>

                        <div>
                          <label className="font-bold text-[#3f5949] block mb-1">Full Name</label>
                          <input
                            type="text"
                            value={profileNameInput}
                            onChange={(e) => setProfileNameInput(e.target.value)}
                            placeholder="Enter your full name"
                            className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
                          />
                        </div>

                        <div>
                          <label className="font-bold text-[#3f5949] block mb-1">Email Address</label>
                          <input
                            type="email"
                            value={profileEmailInput}
                            onChange={(e) => setProfileEmailInput(e.target.value)}
                            placeholder="name@example.com"
                            className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
                          />
                        </div>

                        <div>
                          <label className="font-bold text-[#3f5949] block mb-1">Phone Number</label>
                          <input
                            type="text"
                            value={profilePhoneInput}
                            onChange={(e) => setProfilePhoneInput(e.target.value)}
                            placeholder="+60 12-345 6789"
                            className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] border-b-[3px] border-[#14532d] text-white font-extrabold transition"
                        >
                          Save Profile &amp; Email
                        </button>
                      </form>

                      {/* Change Login Password */}
                      <form
                        onSubmit={handleChangeLoginPassword}
                        className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-4 space-y-3 shadow-xs text-xs"
                      >
                        <div className="flex items-center justify-between border-b border-[#e4ece6] pb-2">
                          <div className="flex items-center gap-2">
                            <KeyRound className="w-4 h-4 text-[#16a34a]" />
                            <h3 className="text-[13.5px] font-extrabold text-[#132a1c]">
                              Change Login Password
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowUserLoginPass((prev) => !prev)}
                            className="text-[10.5px] font-bold text-[#5c7264] inline-flex items-center gap-1"
                          >
                            {showUserLoginPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{showUserLoginPass ? 'Hide' : 'Show'}</span>
                          </button>
                        </div>

                        {userProfile.loginPassword === '123456' && (
                          <p className="text-[10.5px] text-[#5c7264] bg-[#f7faf7] border border-[#dce6de] rounded-xl px-2.5 py-1.5">
                            Default current password is <strong className="font-mono text-[#14532d]">123456</strong> until changed.
                          </p>
                        )}

                        <div>
                          <label className="font-bold text-[#3f5949] block mb-1">Current Password</label>
                          <input
                            type={showUserLoginPass ? 'text' : 'password'}
                            value={currentLoginPass}
                            onChange={(e) => setCurrentLoginPass(e.target.value)}
                            placeholder="Enter current password"
                            className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="font-bold text-[#3f5949] block mb-1">New Password</label>
                            <input
                              type={showUserLoginPass ? 'text' : 'password'}
                              value={newLoginPass}
                              onChange={(e) => setNewLoginPass(e.target.value)}
                              placeholder="Min 6 chars"
                              className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
                            />
                          </div>
                          <div>
                            <label className="font-bold text-[#3f5949] block mb-1">Confirm New</label>
                            <input
                              type={showUserLoginPass ? 'text' : 'password'}
                              value={confirmLoginPass}
                              onChange={(e) => setConfirmLoginPass(e.target.value)}
                              placeholder="Repeat password"
                              className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-xl bg-[#14532d] hover:bg-[#166534] border-b-[3px] border-[#052e16] text-white font-extrabold transition"
                        >
                          Update Login Password
                        </button>
                      </form>

                      {/* Set / Change Fund Password (Withdrawal PIN) */}
                      <form
                        onSubmit={handleChangeFundPassword}
                        className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-4 space-y-3 shadow-xs text-xs"
                      >
                        <div className="flex items-center justify-between border-b border-[#e4ece6] pb-2">
                          <div className="flex items-center gap-2">
                            <Lock className="w-4 h-4 text-[#16a34a]" />
                            <h3 className="text-[13.5px] font-extrabold text-[#132a1c]">
                              {userProfile.fundPassword ? 'Change Fund Password' : 'Set Fund Password'}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowUserFundPass((prev) => !prev)}
                            className="text-[10.5px] font-bold text-[#5c7264] inline-flex items-center gap-1"
                          >
                            {showUserFundPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{showUserFundPass ? 'Hide' : 'Show'}</span>
                          </button>
                        </div>

                        {userProfile.fundPassword && (
                          <div>
                            <label className="font-bold text-[#3f5949] block mb-1">Current Fund Password</label>
                            <input
                              type={showUserFundPass ? 'text' : 'password'}
                              value={currentFundPass}
                              onChange={(e) => setCurrentFundPass(e.target.value)}
                              placeholder="Enter current fund password"
                              className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="font-bold text-[#3f5949] block mb-1">New Fund PIN</label>
                            <input
                              type={showUserFundPass ? 'text' : 'password'}
                              value={newFundPass}
                              onChange={(e) => setNewFundPass(e.target.value)}
                              placeholder="Min 4 chars"
                              className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
                            />
                          </div>
                          <div>
                            <label className="font-bold text-[#3f5949] block mb-1">Confirm Fund PIN</label>
                            <input
                              type={showUserFundPass ? 'text' : 'password'}
                              value={confirmFundPass}
                              onChange={(e) => setConfirmFundPass(e.target.value)}
                              placeholder="Repeat PIN"
                              className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] bg-[#f9fcf9] font-bold outline-none"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] border-b-[3px] border-[#14532d] text-white font-extrabold transition"
                        >
                          {userProfile.fundPassword ? 'Update Fund Password' : 'Save Fund Password'}
                        </button>
                      </form>

                      {/* Support & Account Sign Out Actions */}
                      <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveModal('help');
                            handleMarkSupportReadByUser();
                          }}
                          className="w-full py-2.5 px-3 rounded-xl bg-[#edf6ef] border border-[#cde0d1] text-[#14532d] text-xs font-extrabold flex items-center justify-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Live Support</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleUserLogout}
                          className="w-full py-2.5 px-3 rounded-xl bg-[#fef2f2] hover:bg-[#fee2e2] border border-[#fecaca] text-[#b91c1c] text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Switch / Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* ---------------------------------------------------------------
              SCREEN 6B: DEDICATED DEPOSIT & WITHDRAW PAGE WITH TOP SWITCHER
             --------------------------------------------------------------- */}
          {(screen === 'deposit' || screen === 'withdraw') && (() => {
            const isWithdrawPage = screen === 'withdraw';
            const presets = isWithdrawPage
              ? ['10', '20', '70', '200', '700', '2000', '7000', '15000', '30000']
              : ['100', '150', '450', '1350', '4480', '13440', '32400', '65000', '130000'];

            const renderGoldCoins = () => (
              <svg viewBox="0 0 36 28" className="w-8 h-6 mx-auto shrink-0" aria-hidden="true">
                <ellipse cx="18" cy="22" rx="11" ry="3.6" fill="#d97706" />
                <ellipse cx="18" cy="20.5" rx="11" ry="3.6" fill="#fbbf24" stroke="#b45309" strokeWidth="1" />
                <ellipse cx="18" cy="17.5" rx="11" ry="3.6" fill="#d97706" />
                <ellipse cx="18" cy="16" rx="11" ry="3.6" fill="#fcd34d" stroke="#b45309" strokeWidth="1" />
                <ellipse cx="18" cy="13" rx="11" ry="3.6" fill="#d97706" />
                <ellipse cx="18" cy="11.5" rx="11" ry="3.6" fill="#fde68a" stroke="#b45309" strokeWidth="1" />
                <ellipse cx="18" cy="8.5" rx="11" ry="3.6" fill="#f59e0b" />
                <ellipse cx="18" cy="7" rx="11" ry="3.6" fill="#fef08a" stroke="#b45309" strokeWidth="1" />
              </svg>
            );

            return (
              <div className="space-y-3.5 pb-10">
                {/* Sticky Header */}
                <div className="px-4 py-3 bg-[#22c55e] text-white flex items-center justify-between sticky top-0 z-10 shadow-xs">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => navigateTo('profile')}
                      aria-label="Back to Wallet"
                      className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center text-white transition"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                      <h2 className="text-[15.5px] font-extrabold leading-tight">
                        {isWithdrawPage ? 'Withdrawal' : 'Deposit Funds'}
                      </h2>
                      <p className="text-[10.5px] text-white/90">
                        {isWithdrawPage ? 'RGF Royal Goat Farm Payout' : 'CHOW KONG MING · National QR'}
                      </p>
                    </div>
                  </div>
                  <img
                    src={LOGOS.darkGreenGold}
                    alt="RGF Logo"
                    className="w-9 h-9 rounded-full object-cover border-2 border-amber-300 shadow-xs"
                  />
                </div>

                <div className="px-4 space-y-3.5">
                  {/* Top 2D Segmented Switcher: Deposit | Withdraw */}
                  <div className="bg-[#e3eee5] border border-[#cde0d1] border-b-[3px] p-1 rounded-2xl grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => {
                        setWalletMode('recharge');
                        if (!amountInput || parseFloat(amountInput) < siteConfig.minDeposit) {
                          setAmountInput(String(Math.max(siteConfig.minDeposit, 150)));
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
                        setAmountInput(String(Math.max(siteConfig.minWithdraw, 20)));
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

                  {/* Withdraw Account & Fund Password Section */}
                  {isWithdrawPage && (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1 h-4 rounded-full bg-[#22c55e]" />
                            <span className="text-[13px] font-extrabold text-[#132a1c]">Account</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setProfileTab('binding');
                              navigateTo('profile');
                            }}
                            className="text-[10.5px] font-extrabold text-[#15803d] hover:underline"
                          >
                            {boundForActiveGateway ? 'View Bound Account →' : 'Bind Account in Profile →'}
                          </button>
                        </div>

                        <div className="bg-white border border-[#cde0d1] rounded-2xl p-3 space-y-2.5 shadow-2xs">
                          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#3f5949] border-b border-[#edf3ee] pb-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <User className="w-4 h-4 text-[#16a34a] shrink-0" />
                              <span className="truncate">{activeGateway?.name || "Touch 'n GO"}</span>
                            </div>
                            {boundForActiveGateway && (
                              <span className="px-2 py-0.5 rounded-md bg-[#dcfce7] text-[#15803d] text-[10px] font-extrabold shrink-0 inline-flex items-center gap-1">
                                <Lock className="w-2.5 h-2.5" /> Bound
                              </span>
                            )}
                          </div>

                        {userProfile.boundAccounts.length > 0 && (
                          <div className="mb-2">
                            <label className="text-[11px] font-bold text-[#3f5949] block mb-1">
                              Select from Bound Accounts ({userProfile.boundAccounts.length})
                            </label>
                            <select
                              value={selectedBoundAccId}
                              onChange={(e) => setSelectedBoundAccId(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-white text-xs font-bold text-[#132a1c] outline-none"
                            >
                              <option value="">-- Choose Bound Withdrawal Account --</option>
                              {userProfile.boundAccounts.map((acc) => (
                                <option key={acc.id} value={acc.id}>
                                  {acc.gatewayName} - {acc.accountName} ({acc.accountNumber})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                          {boundForActiveGateway ? (
                            <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl px-3 py-2.5 space-y-0.5 text-xs">
                              <p className="font-extrabold text-[#132a1c]">{boundForActiveGateway.accountName}</p>
                              <p className="font-mono font-bold text-[#14532d]">{boundForActiveGateway.accountNumber}</p>
                            </div>
                          ) : (
                            <>
                              <input
                                type="text"
                                value={withdrawAccountName}
                                onChange={(e) => setWithdrawAccountName(e.target.value)}
                                placeholder="Recipient Full Name (e.g. Ahmad Bin Abdullah)"
                                className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] text-xs font-bold text-[#132a1c] outline-none bg-[#f9fcf9]"
                              />
                              <input
                                type="text"
                                value={withdrawAccountNumber}
                                onChange={(e) => setWithdrawAccountNumber(e.target.value)}
                                placeholder="Bank / Touch 'n Go / DuitNow Account Number"
                                className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] focus:border-[#16a34a] text-xs font-bold text-[#132a1c] outline-none bg-[#f9fcf9]"
                              />
                            </>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1 h-4 rounded-full bg-[#22c55e]" />
                            <span className="text-[13px] font-extrabold text-[#132a1c]">Fund password</span>
                          </div>
                          {!userProfile.fundPassword && (
                            <button
                              type="button"
                              onClick={() => {
                                setProfileTab('settings');
                                navigateTo('profile');
                              }}
                              className="text-[10px] font-extrabold text-[#b45309] hover:underline"
                            >
                              Set in Profile Settings →
                            </button>
                          )}
                        </div>
                        <div className="bg-white border border-[#cde0d1] rounded-2xl px-3 py-2.5 flex items-center gap-2.5 shadow-2xs focus-within:border-[#16a34a]">
                          <Lock className="w-4 h-4 text-[#94a3b8] shrink-0" />
                          <input
                            type="password"
                            value={withdrawFundPassword}
                            onChange={(e) => setWithdrawFundPassword(e.target.value)}
                            placeholder="Please enter fund password"
                            className="w-full text-xs font-bold text-[#132a1c] outline-none bg-transparent"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Amount Header + Balance Card */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-1 h-4 rounded-full bg-[#22c55e]" />
                        <label className="text-[13px] font-extrabold text-[#132a1c]">
                          {isWithdrawPage ? 'Withdraw amount' : 'Deposit Amount'}
                        </label>
                      </div>
                      <span className="text-[10.5px] font-bold text-[#5c7264] tabular-nums">
                        Min: RM {(isWithdrawPage ? siteConfig.minWithdraw : siteConfig.minDeposit).toFixed(2)}
                      </span>
                    </div>

                    <div className="bg-white border border-[#cde0d1] rounded-2xl px-3.5 py-2.5 flex items-center justify-between shadow-2xs">
                      <span className="text-xs font-extrabold text-[#132a1c]">Balance</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-[#64796c] font-semibold">RM</span>
                        <strong className="text-[17px] font-extrabold text-[#22c55e] tabular-nums">
                          {walletBalance.toFixed(2)}
                        </strong>
                        <span className="w-9 h-9 rounded-full bg-[#86efac]/35 border border-[#4ade80] flex items-center justify-center text-[#15803d]">
                          <Wallet className="w-4 h-4" />
                        </span>
                      </div>
                    </div>

                    {/* Editable / Preset Large Amount Box */}
                    <div className="bg-white border-2 border-[#c7dfd0] border-b-[3px] focus-within:border-[#22c55e] rounded-2xl px-3.5 py-2.5 flex items-center gap-2 shadow-2xs transition">
                      <span className="text-sm font-extrabold text-[#14532d] bg-[#edf6ef] px-2.5 py-1 rounded-lg">
                        RM
                      </span>
                      <input
                        type="number"
                        min="1"
                        readOnly={isWithdrawPage}
                        value={amountInput}
                        onChange={(e) => {
                          if (!isWithdrawPage) setAmountInput(e.target.value);
                        }}
                        className={`w-full text-xl font-extrabold text-[#132a1c] bg-transparent outline-none tabular-nums text-center pr-8 ${
                          isWithdrawPage ? 'cursor-pointer select-none text-[#15803d]' : ''
                        }`}
                        placeholder={isWithdrawPage ? 'Select preset amount below' : 'Enter amount'}
                      />
                    </div>

                    {/* 3-Column Coin-Icon Preset Amount Grid matching uploaded UI */}
                    <div className="grid grid-cols-3 gap-2.5">
                      {presets.map((preset) => {
                        const isSelectedPreset = amountInput === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setAmountInput(preset)}
                            className={`rounded-2xl py-2.5 px-2 flex flex-col items-center justify-center gap-1 border-2 transition-all active:scale-95 tabular-nums ${
                              isSelectedPreset
                                ? 'bg-[#f0fdf4] border-[#22c55e] text-[#14532d] shadow-xs'
                                : 'bg-white border-[#e4ece6] text-[#132a1c] hover:border-[#86efac]'
                            }`}
                          >
                            {renderGoldCoins()}
                            <span className="text-[12.5px] font-extrabold">
                              {Number(preset).toLocaleString()}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2D Malaysia Payment Gateways */}
                  <div className="space-y-2">
                    <h3 className="text-[12.5px] font-extrabold text-[#132a1c]">
                      {isWithdrawPage ? 'Withdraw To Method' : 'Select Malaysia Payment Gateway'}
                    </h3>
                    <div className="space-y-2">
                      {enabledGateways.map((gw) => {
                        const active = activeGateway?.id === gw.id;
                        const boundMatch = userProfile.boundAccounts.find((b) => b.gatewayId === gw.id);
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
                                  {isWithdrawPage
                                    ? boundMatch
                                      ? `Bound: ${boundMatch.accountName} · ${boundMatch.accountNumber}`
                                      : 'Not bound yet — enter above or bind in Profile'
                                    : `${gw.accountName} · ${gw.accountNumber}`}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isWithdrawPage && boundMatch && (
                                <span className="px-2 py-0.5 rounded-md bg-[#dcfce7] text-[#15803d] text-[9.5px] font-extrabold">
                                  Bound
                                </span>
                              )}
                              {active && (
                                <span className="w-6 h-6 rounded-full bg-[#16a34a] border-b-2 border-[#14532d] text-white flex items-center justify-center shadow-2xs shrink-0">
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Auto-Amount Readiness Summary on Deposit */}
                  {!isWithdrawPage && activeGateway && (
                    <div className="rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] px-3 py-2 flex items-center justify-between gap-2 text-[11px] text-[#14532d] tabular-nums">
                      <span className="font-bold truncate">
                        Auto-Fill QR via {activeGateway.name}
                      </span>
                      <span className="font-extrabold whitespace-nowrap shrink-0">
                        RM {(Number(amountInput) || 0).toFixed(2)} · {siteConfig.requireDepositApproval ? 'Admin Review' : 'Instant Approve'}
                      </span>
                    </div>
                  )}

                  {/* Submit / Deposit QR CTA */}
                  <button
                    onClick={() => handleWalletSubmit(isWithdrawPage ? 'withdraw' : 'recharge')}
                    className="relative overflow-hidden w-full bg-[#22c55e] hover:bg-[#16a34a] border-b-[4px] border-[#15803d] active:border-b active:translate-y-[2px] text-white font-extrabold text-[14px] py-3.5 rounded-2xl shadow-sm transition-all"
                  >
                    <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
                    <span className="relative">
                      {isWithdrawPage ? 'Submit' : 'Proceed to Auto-Amount Deposit QR'}
                    </span>
                  </button>

                  {/* RGF Withdrawal Instructions Section (Logo + Official Graphic + Exact 5-Point Text) */}
                  {isWithdrawPage && (
                    <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl overflow-hidden shadow-xs">
                      <div className="bg-gradient-to-r from-[#0c356a] via-[#134e9b] to-[#0c356a] px-3.5 py-2.5 text-white flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={LOGOS.darkGreenGold}
                            alt="RGF Logo"
                            className="w-8 h-8 rounded-full border border-amber-300 object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-[12px] font-extrabold leading-tight truncate">
                              RGF – ROYAL GOAT FARM
                            </p>
                            <p className="text-[10px] text-amber-300 font-bold truncate">
                              WITHDRAWAL INSTRUCTIONS
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowWithdrawGuideBanner((prev) => !prev)}
                          className="px-2.5 py-1 rounded-lg bg-amber-400 text-[#0c356a] text-[10px] font-extrabold shrink-0"
                        >
                          {showWithdrawGuideBanner ? 'Hide Poster' : 'View Poster'}
                        </button>
                      </div>

                      {showWithdrawGuideBanner && (
                        <div className="p-2.5 bg-[#f0f7ff] border-b border-[#dbeafe]">
                          <img
                            src={LOGOS.withdrawalGuideImg}
                            alt="RGF Withdrawal Instructions"
                            className="w-full h-auto rounded-xl border border-[#bfdbfe]"
                          />
                        </div>
                      )}

                      <div className="p-3.5 space-y-2 text-[11.5px] text-[#1e293b]">
                        <p className="font-extrabold text-center text-[#0c356a] bg-[#fef08a] py-1 rounded-lg">
                          Withdrawal Information
                        </p>
                        {siteConfig.withdrawalInstructions &&
                        siteConfig.withdrawalInstructions.trim() !== DEFAULT_WITHDRAWAL_INSTRUCTIONS.trim() ? (
                          <div className="whitespace-pre-line leading-relaxed text-[#1e293b]">
                            {siteConfig.withdrawalInstructions}
                          </div>
                        ) : (
                          <div className="space-y-1.5 leading-snug">
                            <p>
                              <strong className="text-[#0c356a]">1. Withdrawal Hours:</strong> 10:00 AM to 5:00 PM
                            </p>
                            <p>
                              <strong className="text-[#0c356a]">2. Availability:</strong> Interns: Monday to Sunday · R-Level Staff: Monday to Friday
                            </p>
                            <p>
                              <strong className="text-[#0c356a]">3. Withdrawal Limits:</strong> One withdrawal allowed per day. Minimum withdrawal amount is 10 MYR.
                            </p>
                            <p>
                              <strong className="text-[#0c356a]">4. Processing Time:</strong> 10 minutes to 72 hours.
                            </p>
                            <p>
                              <strong className="text-[#0c356a]">5. For Any Inquiries:</strong> Please contact RGF online customer service or your recruitment manager.
                            </p>
                          </div>
                        )}
                        <div className="pt-2 border-t border-[#e4ece6] text-center">
                          <p className="text-[11px] font-extrabold text-[#14532d]">
                            RGF – Your Trusted Partner
                          </p>
                          <p className="text-[10.5px] font-bold text-[#0c356a]">
                            Grow Together, Prosper Together.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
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
              walletBalance={walletBalance}
              memberId={userProfile.memberId}
              gateways={gateways}
              initialGatewayId={pendingPaymentOrder.gatewayId}
              countdownSeconds={siteConfig.paymentCountdownSeconds}
              paymentNoticeText={siteConfig.paymentNoticeText}
              requireDepositApproval={siteConfig.requireDepositApproval}
              requests={requests}
              onBack={() => {
                setPendingPaymentOrder(null);
                navigateTo('deposit');
              }}
              onFinishOrder={(destination) => {
                setPendingPaymentOrder(null);
                navigateTo(destination);
              }}
              onSubmitPayment={handleCompleteGatewayPayment}
              onServerOrderPaid={handleServerOrderPaid}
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
            <span className="text-[10px] leading-none whitespace-nowrap">{t.home}</span>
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
            <span className="text-[10px] leading-none whitespace-nowrap">{t.income}</span>
          </button>

          {/* Center Animated 2D Spinning Royal Goat Medallion Button with Daily Task Label */}
          <button
            onClick={() => navigateTo('tasks')}
            aria-label={t.dailyTask}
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
              {t.dailyTask}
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
            <span className="text-[10px] leading-none whitespace-nowrap">{t.ranch}</span>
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
            <span className="text-[10px] leading-none whitespace-nowrap">{t.my}</span>
          </button>
        </nav>
        )}

        {/* ==================== MODALS ==================== */}

        {/* Color Mode & Background Filter Picker Modal */}
        <ThemeModePickerModal
          isOpen={showThemePicker}
          themeMode={themeMode}
          onSelectTheme={handleSelectThemeMode}
          onToggleCustomMode={handleToggleCustomThemeMode}
          onClose={() => setShowThemePicker(false)}
        />

        {/* Daily Try Luck + Job (My Position / Job Position / Story & Job) Modal */}
        <DailyLuckJobModal
          isOpen={activeModal === 'checkin'}
          onClose={() => setActiveModal(null)}
          siteConfig={siteConfig}
          userProfile={userProfile}
          activePlan={activePlan}
          tiers={tiers}
          managedUsers={managedUsers}
          managementRanks={managementRanks}
          moderatorApplications={moderatorApplications}
          hasDeposited={hasDeposited}
          walletBalance={walletBalance}
          livestockValue={livestockValue}
          totalEarnings={totalEarnings}
          transactions={transactions}
          checkedInToday={checkedInToday}
          checkInStreak={checkInStreak}
          lastSpinAt={lastSpinAt}
          spinCredits={spinCredits}
          totalSpinsUsed={totalSpinsUsed}
          lastLuckBonus={lastLuckBonus}
          onSpinDailyLuck={handleDailyCheckIn}
          onSelectTierAction={(tier) => activateOrAutoBuyTier(tier)}
          onOpenDeposit={openDepositFlow}
          onOpenRanch={() => navigateTo('ranch')}
          onSubmitModeratorApplication={handleSubmitModeratorApplication}
          onShowToast={showToast}
        />

        {/* Magic Cash Gift Box Redeem Modal */}
        {activeModal === 'cashcode' && (() => {
          const userClaimedCodes = cashCodes.filter((c) =>
            c.redeemedByUserIds.includes(userProfile.memberId)
          );
          const giftBoxState: 'sealed' | 'typing' | 'opened' = cashCodeFeedback?.ok
            ? 'opened'
            : cashCodeInput.trim().length > 0
            ? 'typing'
            : 'sealed';

          return (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
              <div className="bg-white w-full sm:max-w-[400px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto animate-pop-in">
                <div className="flex items-center justify-between border-b border-[#e4ece6] pb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Gift className="w-4 h-4 text-[#ca8a04] shrink-0" />
                    <h3 className="text-sm font-extrabold text-[#132a1c] truncate">
                      Royal Magic Cash Gift Box
                    </h3>
                  </div>
                  <button
                    onClick={() => {
                      setCashCodeFeedback(null);
                      setActiveModal(null);
                    }}
                    aria-label="Close Cash Code modal"
                    className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Magic Gift Chest Interactive Stage */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b331b] via-[#14532d] to-[#166534] border-2 border-[#eab308]/55 px-4 pt-3 pb-4 text-center text-white shadow-sm">
                  <div className="flex justify-center">
                    <MagicGiftBox2D
                      state={giftBoxState}
                      bonusAmount={cashCodeFeedback?.ok ? cashCodeFeedback.bonus : undefined}
                    />
                  </div>
                  <p className="text-[13px] font-extrabold text-[#fef08a] tracking-tight">
                    {giftBoxState === 'opened'
                      ? `Magic Cash Gift Unlocked! (+RM ${cashCodeFeedback?.bonus?.toFixed(2)})`
                      : giftBoxState === 'typing'
                      ? 'Magic Lid Peeking... Tap Open Gift to Claim'
                      : 'Tap Your Magic Cash Gift Box'}
                  </p>
                  <p className="text-[11px] text-emerald-100/90 mt-1 tabular-nums">
                    Account: <strong className="text-white">{userProfile.memberId}</strong>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    Wallet: <strong className="text-[#fef08a]">RM {walletBalance.toFixed(2)}</strong>
                  </p>
                </div>

                {/* Magic Ribbon-Wrapped Gift Redeem Box */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRedeemCashCode(cashCodeInput);
                  }}
                  className="relative overflow-hidden rounded-2xl border-2 border-[#eab308] bg-gradient-to-b from-[#fffef7] to-[#fef9e2] shadow-sm"
                >
                  {/* Golden Gift Box Ribbon Lid Header */}
                  <div className="relative bg-gradient-to-r from-[#ca8a04] via-[#eab308] to-[#ca8a04] px-3.5 py-2 flex items-center justify-between text-[#451a03] border-b border-[#ca8a04]/40">
                    <span className="text-[11.5px] font-extrabold inline-flex items-center gap-1.5">
                      <Gift className="w-3.5 h-3.5 text-[#451a03] shrink-0" />
                      <span>Magic Gift Redeem Box</span>
                    </span>
                    <span className="text-[10.5px] font-bold">Instant RM Bonus</span>
                  </div>

                  {/* Gift Box Ribbon Body Content */}
                  <div className="p-3.5 space-y-2.5">
                    <div className="relative">
                      <Ticket className="w-4 h-4 text-[#ca8a04] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={cashCodeInput}
                        onChange={(e) => {
                          setCashCodeInput(e.target.value.toUpperCase());
                          if (cashCodeFeedback) setCashCodeFeedback(null);
                        }}
                        placeholder="Enter Magic Cash Code (e.g. RGF-CASH10)"
                        autoCapitalize="characters"
                        autoComplete="off"
                        className="w-full min-h-[48px] pl-10 pr-9 py-2.5 rounded-xl border-2 border-[#fde047] bg-white font-mono text-sm font-extrabold tracking-wider text-[#14532d] uppercase outline-none focus:border-[#16a34a] shadow-2xs"
                      />
                      {cashCodeInput.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setCashCodeInput('');
                            setCashCodeFeedback(null);
                          }}
                          aria-label="Clear code"
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-[#fef3c7] flex items-center justify-center text-[#92400e]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full min-h-[48px] px-4 rounded-xl bg-gradient-to-r from-[#14532d] via-[#16a34a] to-[#15803d] hover:from-[#166534] hover:to-[#16a34a] border-b-[3px] border-[#052e16] active:border-b active:translate-y-[1px] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-sm transition"
                    >
                      <Gift className="w-4 h-4 text-[#fef08a] shrink-0" />
                      <span>Open Gift &amp; Claim RM Bonus</span>
                    </button>

                    <p className="text-[11px] text-[#78350f] text-center leading-snug">
                      Paste the Cash Code sent by RGF Admin to unwrap instant cash into your Wallet.
                    </p>
                  </div>
                </form>

                {/* Inline Gift Reveal / Error Notice */}
                {cashCodeFeedback && (
                  <div
                    className={`rounded-2xl p-3.5 border text-xs flex items-start gap-2.5 animate-pop-in ${
                      cashCodeFeedback.ok
                        ? 'bg-[#dcfce7] border-[#4ade80] text-[#14532d]'
                        : 'bg-[#fef2f2] border-[#fecaca] text-[#991b1b]'
                    }`}
                  >
                    {cashCodeFeedback.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                    ) : (
                      <X className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="font-extrabold">
                        {cashCodeFeedback.ok ? 'Magic Cash Gift Unwrapped!' : 'Could Not Open Gift'}
                      </p>
                      <p className="text-[11px] mt-0.5 leading-snug">{cashCodeFeedback.message}</p>
                    </div>
                  </div>
                )}

                {/* User's Claimed Cash Gifts Receipt List */}
                <div className="pt-2 border-t border-[#e4ece6] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-extrabold text-[#132a1c]">Your Opened Cash Gifts</span>
                    <span className="text-[#5c7264] tabular-nums">
                      {userClaimedCodes.length} opened
                    </span>
                  </div>
                  {userClaimedCodes.length === 0 ? (
                    <p className="text-[11px] text-[#5c7264] bg-[#f7f9f5] border border-[#e4ece6] rounded-xl px-3 py-2.5 text-center">
                      No cash gifts unwrapped yet on {userProfile.memberId}.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#e4ece6] bg-[#f7f9f5] border border-[#dce6de] rounded-xl px-3">
                      {userClaimedCodes.slice(0, 5).map((item) => (
                        <div
                          key={item.id}
                          className="py-2 flex items-center justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <span className="font-mono font-extrabold text-[#14532d] block truncate">
                              {item.code}
                            </span>
                            {item.note && (
                              <span className="text-[10px] text-[#5c7264] block truncate">
                                {item.note}
                              </span>
                            )}
                          </div>
                          <span className="font-extrabold text-[#15803d] tabular-nums whitespace-nowrap shrink-0">
                            +RM {item.bonusAmount.toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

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
                <div className="rounded-2xl overflow-hidden border border-[#dce6de] bg-[#f7f9f5] p-1.5 space-y-2">
                  <img
                    src={LOGOS.staffScheduleNotice}
                    alt="RGF Jadual Pengeluaran Staf RS"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto rounded-xl object-contain"
                  />
                  <p className="text-[10px] font-bold text-[#14532d] text-center">
                    Jadual Pengeluaran Staf RS (RGF-FN-2027-001)
                  </p>
                  <img
                    src={LOGOS.farmLicenceCert}
                    alt="RGF Royal Goat Farm Operation Licence RGF-2030-001"
                    referrerPolicy="no-referrer"
                    className="w-full h-auto rounded-xl object-contain"
                  />
                  <p className="text-[10px] font-bold text-[#14532d] text-center">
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

        {/* Team & Referral Hub Modal (R1-R9 Commission Table + Personal QR + Link + 3-Level Breakdown) */}
        <TeamReferralModal
          isOpen={activeModal === 'referral'}
          onClose={() => setActiveModal(null)}
          siteConfig={siteConfig}
          userProfile={userProfile}
          managedUsers={managedUsers}
          tiers={tiers}
          transactions={transactions}
          showToast={showToast}
        />

        {/* Download Our App (Universal Cross-Device PWA Installer Modal) */}
        {downloadAppModal}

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

              {/* Live Messages Feed (Filtered for current user) */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[#f7f9f5] min-h-[260px]">
                {activeUserChatMessages.map((msg) => {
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

        {/* Plan Details & Smart Auto-Buy Modal */}
        {(activeModal === 'confirmInvest' || activeModal === 'planDetails') && selectedTier && (() => {
          const dailyIncome = Number((selectedTier.maxRounds * selectedTier.taskReward).toFixed(2));
          const isIntern = selectedTier.minAmount === 0;
          const hasEnoughBalance = walletBalance >= selectedTier.minAmount;
          const isActivePlan = activePlanId === selectedTier.id;
          return (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
              <div className="bg-white w-full sm:max-w-[380px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#e4ece6] pb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    {selectedTier.levelCode && (
                      <span className="px-2 py-0.5 rounded-md bg-[#14532d] text-white text-[11px] font-extrabold shrink-0">
                        {selectedTier.levelCode}
                      </span>
                    )}
                    <h3 className="text-sm font-extrabold text-[#132a1c] truncate">
                      Plan Details
                    </h3>
                  </div>
                  <button
                    onClick={() => setActiveModal(null)}
                    className="w-8 h-8 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#5c7264]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-3 bg-[#f7f9f5] border border-[#dce6de] rounded-2xl p-3">
                  <img
                    src={selectedTier.logoSrc}
                    alt={selectedTier.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-2xl object-cover border border-[#cde0d1] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[13px] font-extrabold text-[#132a1c] leading-tight">
                      {selectedTier.name}
                    </p>
                    <p className="text-[11px] text-[#5c7264] mt-0.5">{selectedTier.stockLabel}</p>
                  </div>
                </div>

                <div className="bg-[#f4faf5] border border-[#cde0d1] rounded-2xl p-3.5 space-y-2 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#5c7264]">Plan Price</span>
                    <strong className="text-[#14532d]">
                      {isIntern ? 'Free (Intern)' : `RM ${selectedTier.minAmount.toLocaleString()}`}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5c7264]">Daily Order Quantity</span>
                    <strong className="text-[#132a1c]">{selectedTier.maxRounds} Tasks / Day</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5c7264]">Unit Price (Per Task)</span>
                    <strong className="text-[#132a1c]">RM {selectedTier.taskReward.toFixed(2)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5c7264]">Daily Income</span>
                    <strong className="text-[#15803d]">RM {dailyIncome.toLocaleString()} / day</strong>
                  </div>
                  {!isIntern && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-[#5c7264]">30-Day Income</span>
                        <strong className="text-[#132a1c]">RM {(dailyIncome * 30).toLocaleString()}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#5c7264]">365-Day Income</span>
                        <strong className="text-[#15803d]">RM {(dailyIncome * 365).toLocaleString()}</strong>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#5c7264]">{tr(lang, 'Plan Validity', 'Tempoh Sah Pelan')}</span>
                    <strong className={isIntern ? 'text-[#b45309]' : 'text-[#15803d]'}>
                      {isIntern
                        ? tr(lang, '1 Day Only (Free Trial)', '1 Hari Sahaja (Percuma)')
                        : tr(lang, `${getPlanValidityDays(selectedTier)} Days (1 Year)`, `${getPlanValidityDays(selectedTier)} Hari (1 Tahun)`)}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5c7264]">{tr(lang, 'Valid Date', 'Tarikh Sah')}</span>
                    <strong className="text-[#132a1c]">
                      {isActivePlan && planActivatedAt && planExpiresAt
                        ? `${formatValidDate(planActivatedAt)} → ${formatValidDate(planExpiresAt)}`
                        : `${formatValidDate(Date.now())} → ${formatValidDate(
                            Date.now() + getPlanValidityDays(selectedTier) * 86400000
                          )}`}
                    </strong>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-[#dce6de]">
                    <span className="text-[#5c7264]">Your Wallet Balance</span>
                    <strong className={hasEnoughBalance ? 'text-[#15803d]' : 'text-[#b45309]'}>
                      RM {walletBalance.toFixed(2)}
                    </strong>
                  </div>
                </div>

                {!isActivePlan &&
                  activePlan &&
                  activePlan.id !== selectedTier.id &&
                  (activePlan.minAmount > 0 || (activePlan.closeReturnBonus ?? 0) > 0) && (() => {
                    const oldDailyCap = Number((activePlan.maxRounds * activePlan.taskReward).toFixed(2));
                    const oldUnclaimed =
                      activePlan.minAmount > 0
                        ? Math.max(0, Number((oldDailyCap - todayTaskIncome).toFixed(2)))
                        : 0;
                    const estCloseReturn = computeOldPlanCloseReturn(activePlan, oldUnclaimed);
                    const isAutoReturn = siteConfig.planCloseAutoReturnEnabled !== false;
                    return (
                      <div className="bg-[#fffbeb] border border-[#fde68a] rounded-2xl p-3 space-y-1.5 text-[11.5px] tabular-nums">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-[#92400e]">
                            Old Plan Close &amp; Return Bonus
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#fef3c7] text-[#92400e] text-[10px] font-extrabold">
                            {isAutoReturn ? 'Auto-Return ON' : 'Admin Return'}
                          </span>
                        </div>
                        <div className="flex justify-between text-[#78350f]">
                          <span>Closing Current Plan</span>
                          <strong className="truncate max-w-[175px]">{activePlan.name}</strong>
                        </div>
                        <div className="flex justify-between text-[#15803d]">
                          <span>Old Plan Balance Return</span>
                          <strong>+RM {estCloseReturn.toFixed(2)}</strong>
                        </div>
                        <p className="text-[10.5px] text-[#78350f] leading-snug pt-0.5">
                          {isAutoReturn
                            ? `Activating ${selectedTier.name} will close ${activePlan.name} and auto-credit RM ${estCloseReturn.toFixed(2)} back to your Wallet immediately.`
                            : `Activating ${selectedTier.name} will close ${activePlan.name} and submit RM ${estCloseReturn.toFixed(2)} return bonus for Admin payout.`}
                        </p>
                      </div>
                    );
                  })()}

                {isActivePlan ? (
                  <button
                    onClick={() => {
                      setActiveModal(null);
                      navigateTo('tasks');
                    }}
                    className="w-full bg-[#14532d] hover:bg-[#166534] text-white font-extrabold text-xs py-3 rounded-xl shadow-sm transition"
                  >
                    Active Plan ✓ · Go to Daily Tasks
                  </button>
                ) : selectedTier.locked ? (
                  <div className="rounded-xl border border-[#cbd5e1] bg-[#f1f5f9] p-3 text-center space-y-1">
                    <div className="inline-flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#334155]">
                      <Lock className="w-4 h-4" />
                      <span>Locked · Coming Soon</span>
                    </div>
                    <p className="text-[11px] text-[#475569]">
                      This plan is locked for future release. Currently Free (1-day), R1, R2 &amp; R3 are open.
                    </p>
                  </div>
                ) : !hasEnoughBalance ? (
                  <div className="space-y-2">
                    <p className="text-[11px] text-center text-[#5c7264] font-semibold">
                      Add RM {(selectedTier.minAmount - walletBalance).toFixed(2)} to wallet to purchase this plan.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveModal(null)}
                        className="w-full bg-[#edf6ef] text-[#14532d] font-bold text-xs py-3 rounded-xl transition"
                      >
                        Close Details
                      </button>
                      <button
                        type="button"
                        onClick={() => openDepositFlow(selectedTier.minAmount)}
                        className="w-full bg-[#16a34a] hover:bg-[#15803d] text-white font-extrabold text-xs py-3 rounded-xl shadow-sm transition"
                      >
                        Deposit RM {selectedTier.minAmount.toLocaleString()}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={handleConfirmInvestment}
                    className="w-full bg-[#16a34a] hover:bg-[#15803d] text-white font-extrabold text-xs py-3 rounded-xl shadow-sm transition"
                  >
                    {isIntern
                      ? 'Activate Free Intern Plan (5 Tasks/Day)'
                      : activePlan && activePlan.minAmount > 0 && activePlan.id !== selectedTier.id
                      ? `Close Old Plan & Activate Now (RM ${selectedTier.minAmount.toLocaleString()})`
                      : `Buy & Activate Now (RM ${selectedTier.minAmount.toLocaleString()})`}
                  </button>
                )}
              </div>
            </div>
          );
        })()}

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
