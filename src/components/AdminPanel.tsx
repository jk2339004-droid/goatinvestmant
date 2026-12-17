import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Sliders,
  Layers,
  Wallet,
  ClipboardCheck,
  Globe,
  Plus,
  Trash2,
  Edit3,
  Check,
  X,
  RotateCcw,
  Download,
  Lock,
  Unlock,
  QrCode,
  Eye,
  EyeOff,
  Upload,
  Copy,
  MessageCircle,
  Send,
  Users,
  Ban,
  UserPlus,
  UserCheck,
  Search,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import {
  SiteConfig,
  InvestmentTier,
  RanchTaskItem,
  DepositWithdrawRequest,
  WalletTransaction,
  PaymentGateway,
  GatewayProvider,
  SupportChatMessage,
  UserProfile,
  ManagedUser,
  LOGO_OPTIONS,
  LOGOS
} from '../types/rgf';
import { processUploadedQrImage, isEmvCoPayload } from '../utils/duitnowQr';

type AdminTab = 'system' | 'gateways' | 'plans' | 'finance' | 'tasks' | 'support' | 'cms';

interface AdminPanelProps {
  siteConfig: SiteConfig;
  setSiteConfig: React.Dispatch<React.SetStateAction<SiteConfig>>;
  gateways: PaymentGateway[];
  setGateways: React.Dispatch<React.SetStateAction<PaymentGateway[]>>;
  tiers: InvestmentTier[];
  setTiers: React.Dispatch<React.SetStateAction<InvestmentTier[]>>;
  ranchTasks: RanchTaskItem[];
  setRanchTasks: React.Dispatch<React.SetStateAction<RanchTaskItem[]>>;
  requests: DepositWithdrawRequest[];
  onApproveRequest: (id: string) => void;
  onRejectRequest: (id: string) => void;
  walletBalance: number;
  livestockValue: number;
  totalEarnings: number;
  hasDeposited: boolean;
  activePlanId: string | null;
  feedingRoundsDone: number;
  transactions: WalletTransaction[];
  supportMessages: SupportChatMessage[];
  onAdminSendSupportReply: (userId: string, text: string) => void;
  onMarkSupportReadByAdmin: (userId?: string) => void;
  onClearSupportChat: (userId?: string) => void;
  onAdminCreditDebit: (amount: number, mode: 'credit' | 'debit', userId?: string) => void;
  onAdminAssignPlan: (planId: string | null) => void;
  onAdminResetUserToZero: () => void;
  onAdminResetDailyProgress: () => void;
  onResetAllDefaults: () => void;
  userProfile?: UserProfile;
  managedUsers: ManagedUser[];
  onAdminToggleBanUser: (userId: string, reason?: string) => void;
  onAdminDeleteUser: (userId: string) => void;
  onAdminCreateUser: (
    fullName: string,
    email: string,
    phone: string,
    initialBalance: number
  ) => void;
  onAdminSwitchActiveUser: (userId: string) => void;
  onClose: () => void;
  showToast: (msg: string) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  siteConfig,
  setSiteConfig,
  gateways,
  setGateways,
  tiers,
  setTiers,
  ranchTasks,
  setRanchTasks,
  requests,
  onApproveRequest,
  onRejectRequest,
  walletBalance,
  livestockValue,
  totalEarnings,
  hasDeposited,
  activePlanId,
  feedingRoundsDone,
  transactions,
  supportMessages,
  onAdminSendSupportReply,
  onMarkSupportReadByAdmin,
  onClearSupportChat,
  onAdminCreditDebit,
  onAdminAssignPlan,
  onAdminResetUserToZero,
  onAdminResetDailyProgress,
  onResetAllDefaults,
  userProfile,
  managedUsers,
  onAdminToggleBanUser,
  onAdminDeleteUser,
  onAdminCreateUser,
  onAdminSwitchActiveUser,
  onClose,
  showToast
}) => {
  const activeSessionUserId = userProfile?.memberId || managedUsers[0]?.id || 'RGF-5647';
  const [activeTab, setActiveTab] = useState<AdminTab>('system');
  const [adminBalanceInput, setAdminBalanceInput] = useState<string>('500');
  const [selectedUserId, setSelectedUserId] = useState<string>(activeSessionUserId);
  const [selectedChatUserId, setSelectedChatUserId] = useState<string>(activeSessionUserId);
  const [userSearch, setUserSearch] = useState<string>('');
  const [showAddUserForm, setShowAddUserForm] = useState<boolean>(false);
  const [newUserName, setNewUserName] = useState<string>('');
  const [newUserEmail, setNewUserEmail] = useState<string>('');
  const [newUserPhone, setNewUserPhone] = useState<string>('+60');
  const [newUserBalance, setNewUserBalance] = useState<string>('0');
  const [banningUserId, setBanningUserId] = useState<string | null>(null);
  const [banReasonInput, setBanReasonInput] = useState<string>('');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  const [showAdminPass, setShowAdminPass] = useState<boolean>(true);
  const [adminChatInput, setAdminChatInput] = useState<string>('');

  // Plan editor state
  const [editingPlan, setEditingPlan] = useState<InvestmentTier | null>(null);
  const [isCreatingPlan, setIsCreatingPlan] = useState<boolean>(false);

  // Gateway editor state
  const [editingGateway, setEditingGateway] = useState<PaymentGateway | null>(null);
  const [isCreatingGateway, setIsCreatingGateway] = useState<boolean>(false);
  const [qrUploading, setQrUploading] = useState<boolean>(false);

  // Task editor state
  const [editingTask, setEditingTask] = useState<RanchTaskItem | null>(null);
  const [isCreatingTask, setIsCreatingTask] = useState<boolean>(false);

  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const activePlan = tiers.find((t) => t.id === activePlanId) || null;
  const adminUrl = typeof window !== 'undefined' ? `${window.location.origin}/admin` : '/admin';

  const totalUnreadSupport = supportMessages.filter(
    (m) => m.sender === 'user' && !m.readByAdmin
  ).length;

  const effectiveSelectedUserId = useMemo(() => {
    if (managedUsers.some((u) => u.id === selectedUserId)) return selectedUserId;
    return managedUsers[0]?.id || activeSessionUserId;
  }, [managedUsers, selectedUserId, activeSessionUserId]);

  const selectedManagedUser =
    managedUsers.find((u) => u.id === effectiveSelectedUserId) || managedUsers[0] || null;

  const chatThreadUserIds = useMemo(() => {
    const ids = new Set<string>();
    managedUsers.forEach((u) => ids.add(u.id));
    supportMessages.forEach((m) => {
      ids.add(m.userId || activeSessionUserId);
    });
    return Array.from(ids);
  }, [managedUsers, supportMessages, activeSessionUserId]);

  const effectiveChatUserId = useMemo(() => {
    if (chatThreadUserIds.includes(selectedChatUserId)) return selectedChatUserId;
    return chatThreadUserIds[0] || activeSessionUserId;
  }, [chatThreadUserIds, selectedChatUserId, activeSessionUserId]);

  const activeThreadMessages = useMemo(
    () =>
      supportMessages.filter(
        (m) => (m.userId || activeSessionUserId) === effectiveChatUserId
      ),
    [supportMessages, activeSessionUserId, effectiveChatUserId]
  );

  const activeChatUser =
    managedUsers.find((u) => u.id === effectiveChatUserId) || null;

  const filteredManagedUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return managedUsers;
    return managedUsers.filter(
      (u) =>
        u.id.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
    );
  }, [managedUsers, userSearch]);

  const adminNavTabs = [
    {
      id: 'system' as const,
      label: 'Rules & Access',
      step: 1,
      desc: 'Rules, Min Deposit & Credentials',
      icon: Sliders
    },
    {
      id: 'gateways' as const,
      label: `Gateways & QR (${gateways.length})`,
      step: 2,
      desc: 'DuitNow / TNG QR & EMVCo',
      icon: QrCode
    },
    {
      id: 'plans' as const,
      label: `Plans (${tiers.length})`,
      step: 3,
      desc: 'Packages, Daily Tasks & Yield',
      icon: Layers
    },
    {
      id: 'finance' as const,
      label:
        pendingRequests.length > 0
          ? `Users & Finance (${pendingRequests.length})`
          : `Users & Finance (${managedUsers.length})`,
      step: 4,
      desc: 'Deposits, Balances, Ban & Delete',
      icon: Users
    },
    {
      id: 'tasks' as const,
      label: `Tasks (${ranchTasks.length})`,
      step: 5,
      desc: 'Working Hall Tasks & Photos',
      icon: ClipboardCheck
    },
    {
      id: 'support' as const,
      label: totalUnreadSupport > 0 ? `Live Chat (${totalUnreadSupport})` : 'Live Chat',
      step: 6,
      desc: 'Personal 1-on-1 User Support',
      icon: MessageCircle
    },
    {
      id: 'cms' as const,
      label: 'Frontend CMS',
      step: 7,
      desc: 'Banner, Headlines & Instructions',
      icon: Globe
    }
  ];

  const handleTabSelect = (tabId: AdminTab) => {
    setActiveTab(tabId);
    if (tabId === 'support') {
      onMarkSupportReadByAdmin(effectiveChatUserId);
    }
  };

  const updateConfig = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) => {
    setSiteConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    if (!editingPlan.name.trim()) {
      showToast('Plan name is required.');
      return;
    }
    if (isCreatingPlan) {
      setTiers((prev) => [...prev, editingPlan]);
      showToast(`Added new plan: ${editingPlan.name}`);
    } else {
      setTiers((prev) => prev.map((t) => (t.id === editingPlan.id ? editingPlan : t)));
      showToast(`Updated plan: ${editingPlan.name}`);
    }
    setEditingPlan(null);
    setIsCreatingPlan(false);
  };

  const handleDeletePlan = (id: string) => {
    if (tiers.length <= 1) {
      showToast('At least one plan must remain.');
      return;
    }
    setTiers((prev) => prev.filter((t) => t.id !== id));
    if (activePlanId === id) {
      onAdminAssignPlan(null);
    }
    showToast('Plan deleted.');
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    if (!editingTask.title.trim()) {
      showToast('Task title is required.');
      return;
    }
    if (isCreatingTask) {
      setRanchTasks((prev) => [...prev, editingTask]);
      showToast(`Added task: ${editingTask.title}`);
    } else {
      setRanchTasks((prev) => prev.map((t) => (t.id === editingTask.id ? editingTask : t)));
      showToast(`Updated task: ${editingTask.title}`);
    }
    setEditingTask(null);
    setIsCreatingTask(false);
  };

  const handleSaveGateway = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGateway) return;
    if (!editingGateway.name.trim()) {
      showToast('Gateway name is required.');
      return;
    }
    if (isCreatingGateway) {
      setGateways((prev) => [...prev, editingGateway]);
      showToast(`Added Malaysia gateway: ${editingGateway.name}`);
    } else {
      setGateways((prev) => prev.map((g) => (g.id === editingGateway.id ? editingGateway : g)));
      showToast(`Updated gateway: ${editingGateway.name}`);
    }
    setEditingGateway(null);
    setIsCreatingGateway(false);
  };

  const handleDeleteGateway = (id: string) => {
    if (gateways.length <= 1) {
      showToast('At least one payment gateway must remain.');
      return;
    }
    setGateways((prev) => prev.filter((g) => g.id !== id));
    showToast('Payment gateway removed.');
  };

  const handleQrFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingGateway) return;
    setQrUploading(true);
    try {
      const result = await processUploadedQrImage(file);
      setEditingGateway((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          qrImageSrc: result.imageDataUrl,
          duitnowPayload: result.decodedPayload ? result.decodedPayload : prev.duitnowPayload,
          preferDynamicAmountQr: result.isEmvCo ? true : prev.preferDynamicAmountQr
        };
      });
      if (result.isEmvCo) {
        showToast('EMVCo DuitNow QR decoded! Dynamic RM amount auto-fill enabled.');
      } else if (result.decodedPayload) {
        showToast('QR image uploaded & decoded.');
      } else {
        showToast('QR photo uploaded! Toggle dynamic option off to show raw photo if needed.');
      }
    } catch {
      showToast('Could not read QR image. Please try a clearer PNG/JPG.');
    } finally {
      setQrUploading(false);
      e.target.value = '';
    }
  };

  const handleExportConfig = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      siteConfig,
      gateways,
      tiers,
      ranchTasks
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rgf-admin-config.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported site, gateways & plan configuration JSON.');
  };

  const currentTabMeta = adminNavTabs.find((t) => t.id === activeTab) || adminNavTabs[0];

  return (
    <div className="min-h-screen bg-[#eef3ec] text-[#132a1c] overflow-x-hidden">
      {/* Responsive Sticky Top Admin Header (Mobile + PC) */}
      <header className="sticky top-0 z-30 bg-[#14532d] text-white border-b border-[#0f3f22] shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <img
              src={LOGOS.darkGreenGold}
              alt="RGF Admin"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover border-2 border-amber-300 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-[14px] sm:text-base font-extrabold tracking-tight leading-tight truncate">
                RGF Admin Control Center
              </h1>
              <p className="text-[10.5px] sm:text-xs text-emerald-100/85 truncate">
                Responsive Mobile &amp; PC Console · {managedUsers.length} Users ·{' '}
                {pendingRequests.length} Pending · {totalUnreadSupport} Unread Chat
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0b381d] border border-[#1f6a3b] text-[11px] font-bold text-emerald-100">
              <span className="w-2 h-2 rounded-full bg-[#4ade80]" />
              Preview: {activeSessionUserId}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 sm:px-3.5 py-2 rounded-xl bg-white text-[#14532d] hover:bg-[#dcfce7] text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Back to Site</span>
              <span className="sm:hidden">Site</span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Horizontal Scroll Tabs (Hidden on lg Desktop where Left Sidebar shows) */}
        <div className="lg:hidden border-t border-[#0f4424] bg-[#124a28] px-3 py-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {adminNavTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabSelect(tab.id)}
                className={`px-3 py-2 rounded-xl text-[11.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-white text-[#14532d] shadow-xs'
                    : 'bg-[#0b381d]/80 text-emerald-100 hover:bg-[#0f3f22]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Responsive Desktop Sidebar + Main Workspace Container */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 lg:py-6 flex flex-col lg:flex-row gap-5 items-start">
        {/* Desktop Sticky Left Sidebar Navigation */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 shrink-0 sticky top-20 bg-white border border-[#cde0d1] rounded-2xl p-3 space-y-1.5 shadow-xs">
          <div className="px-2.5 py-2 border-b border-[#e4ece6] mb-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#15803d]">
              Admin Modules
            </p>
            <p className="text-[11px] text-[#5c7264] mt-0.5">
              Hidden from all user pages
            </p>
          </div>
          {adminNavTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabSelect(tab.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start gap-2.5 transition ${
                  active
                    ? 'bg-[#14532d] text-white shadow-xs'
                    : 'text-[#132a1c] hover:bg-[#edf6ef]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    active ? 'text-emerald-200' : 'text-[#15803d]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-extrabold block truncate">{tab.label}</span>
                  <span
                    className={`text-[10px] block truncate ${
                      active ? 'text-emerald-100/85' : 'text-[#5c7264]'
                    }`}
                  >
                    {tab.desc}
                  </span>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Main Content Container */}
        <main className="flex-1 min-w-0 w-full pb-16 space-y-4">
          {/* Active Step Header Bar */}
          <div className="bg-white border border-[#cde0d1] rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="bg-[#16a34a] text-white font-extrabold px-2 py-0.5 rounded-lg text-[10px] shrink-0">
                STEP {currentTabMeta.step} OF 7
              </span>
              <span className="text-xs font-extrabold text-[#132a1c] truncate">
                {currentTabMeta.desc}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#5c7264]">
              Active Preview User: <strong className="text-[#14532d]">{activeSessionUserId}</strong>
            </span>
          </div>

          {/* Responsive Live KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5">
              <span className="text-[11px] text-[#5c7264] font-semibold block">
                Active User Wallet
              </span>
              <strong className="text-base sm:text-lg font-extrabold text-[#132a1c] tabular-nums">
                RM {walletBalance.toFixed(2)}
              </strong>
              <span className="text-[10.5px] text-[#4b6355] block mt-0.5">
                {hasDeposited ? 'Deposit Verified' : 'No Deposit Yet'}
              </span>
            </div>
            <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5">
              <span className="text-[11px] text-[#5c7264] font-semibold block">
                Registered Users
              </span>
              <strong className="text-base sm:text-lg font-extrabold text-[#14532d] tabular-nums">
                {managedUsers.length}
              </strong>
              <span className="text-[10.5px] text-[#4b6355] block mt-0.5 truncate">
                {managedUsers.filter((u) => u.status === 'banned').length} Banned ·{' '}
                {activePlan ? activePlan.name : 'No Plan'}
              </span>
            </div>
            <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5">
              <span className="text-[11px] text-[#5c7264] font-semibold block">Pending Queue</span>
              <strong className="text-base sm:text-lg font-extrabold text-[#b45309] tabular-nums">
                {pendingRequests.length}
              </strong>
              <span className="text-[10.5px] text-[#4b6355] block mt-0.5">
                Deposits / Withdrawals
              </span>
            </div>
            <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5">
              <span className="text-[11px] text-[#5c7264] font-semibold block">
                Session Earnings
              </span>
              <strong className="text-base sm:text-lg font-extrabold text-[#15803d] tabular-nums">
                RM {totalEarnings.toFixed(2)}
              </strong>
              <span className="text-[10.5px] text-[#4b6355] block mt-0.5 tabular-nums">
                Rounds: {feedingRoundsDone} · Assets RM {livestockValue.toLocaleString()}
              </span>
            </div>
          </div>

        {/* ==================== TAB 1: RULES & SYSTEM ==================== */}
        {activeTab === 'system' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center gap-2 border-b border-[#e4ece6] pb-2.5">
                <ShieldCheck className="w-4 h-4 text-[#16a34a]" />
                <h2 className="text-sm font-extrabold text-[#132a1c]">
                  Plan &amp; Deposit Enforcement Rules
                </h2>
              </div>

              {[
                {
                  key: 'requirePlanForTasks' as const,
                  title: 'Require Deposit & Active Plan for Bonus / Tasks',
                  desc: 'When ON, users without an active plan & deposit cannot run Order Processing, Working Hall tasks, or claim bonuses.'
                },
                {
                  key: 'requireDepositApproval' as const,
                  title: 'Require Admin Approval for Deposits',
                  desc: 'When ON, user deposits stay Pending until Admin approves them in Deposits & Users.'
                },
                {
                  key: 'allowWithdrawals' as const,
                  title: 'Allow User Withdrawals',
                  desc: 'Toggle withdrawal submissions on the Wallet page.'
                },
                {
                  key: 'showEntryNotices' as const,
                  title: 'Show 2-Page Entry Notice Popup',
                  desc: 'Display the Jadual Staf RS & Farm Licence popups when entering the site.'
                },
                {
                  key: 'maintenanceMode' as const,
                  title: 'Site Maintenance Mode',
                  desc: 'Temporarily lock user pages with a custom maintenance notice.'
                }
              ].map((rule) => {
                const enabled = siteConfig[rule.key];
                return (
                  <div
                    key={rule.key}
                    className="flex items-start justify-between gap-3 py-2 border-b border-[#edf3ee] last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#132a1c]">{rule.title}</p>
                      <p className="text-[11px] text-[#5c7264] mt-0.5 leading-snug">{rule.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateConfig(rule.key, !enabled);
                        showToast(`${rule.title} ${!enabled ? 'enabled' : 'disabled'}.`);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 transition ${
                        enabled
                          ? 'bg-[#16a34a] text-white'
                          : 'bg-[#e4ece6] text-[#4b6355]'
                      }`}
                    >
                      {enabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3.5">
              <h2 className="text-sm font-extrabold text-[#132a1c] border-b border-[#e4ece6] pb-2.5">
                Admin Domain Credentials, Thresholds &amp; Backup
              </h2>

              <div className="bg-[#edf6ef] border border-[#b8dfc0] rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[10.5px] font-bold text-[#14532d] block">
                    Direct Admin Domain URL (Hidden from User Pages)
                  </span>
                  <span className="font-mono font-extrabold text-[#132a1c] truncate block">
                    {adminUrl}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(adminUrl).catch(() => {});
                    showToast('Admin /admin URL copied!');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#14532d] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-bold text-[#3f5949] block mb-1">Admin Login Email</label>
                  <input
                    type="email"
                    value={siteConfig.adminEmail}
                    onChange={(e) => updateConfig('adminEmail', e.target.value)}
                    placeholder="admin@royalgoatfarm.com"
                    className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-semibold"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#3f5949] block mb-1">Admin Password / Passcode</label>
                  <div className="relative flex items-center">
                    <input
                      type={showAdminPass ? 'text' : 'password'}
                      value={siteConfig.adminPasscode}
                      onChange={(e) => updateConfig('adminPasscode', e.target.value)}
                      className="w-full pl-3 pr-9 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPass((prev) => !prev)}
                      aria-label={showAdminPass ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 text-[#5c7264] hover:text-[#14532d]"
                    >
                      {showAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label className="font-bold text-[#3f5949] block mb-1">Min Deposit (RM)</label>
                  <input
                    type="number"
                    min={1}
                    value={siteConfig.minDeposit}
                    onChange={(e) => updateConfig('minDeposit', Math.max(1, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#3f5949] block mb-1">Min Withdraw (RM)</label>
                  <input
                    type="number"
                    min={1}
                    value={siteConfig.minWithdraw}
                    onChange={(e) => updateConfig('minWithdraw', Math.max(1, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#3f5949] block mb-1">Check-In (RM)</label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={siteConfig.dailyCheckInBonus}
                    onChange={(e) =>
                      updateConfig('dailyCheckInBonus', Math.max(0, Number(e.target.value) || 0))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#3f5949] block mb-1">
                  Maintenance Notice Message
                </label>
                <input
                  type="text"
                  value={siteConfig.maintenanceMessage}
                  onChange={(e) => updateConfig('maintenanceMessage', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] text-xs"
                />
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportConfig}
                  className="px-3.5 py-2 rounded-xl bg-[#edf6ef] border border-[#cde0d1] text-[#14532d] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#dceee0]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Config JSON</span>
                </button>
                <button
                  type="button"
                  onClick={onResetAllDefaults}
                  className="px-3.5 py-2 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#fee2e2]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Site to Defaults</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB: MALAYSIA GATEWAYS & QR MANAGER ==================== */}
        {activeTab === 'gateways' && (
          <div className="space-y-4">
            {/* Timer & Checkout Config */}
            <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#132a1c]">
                    DuitNow, Touch &apos;n Go &amp; Malaysia Gateways ({gateways.length})
                  </h2>
                  <p className="text-[11px] text-[#5c7264]">
                    Upload your real QR code or enter DuitNow/TNG/Bank details. Dynamic RM amount auto-fills when users scan!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingGateway(true);
                    setEditingGateway({
                      id: `gw-${Date.now()}`,
                      name: 'Boost / GrabPay QR',
                      provider: 'boost',
                      subtitle: 'Instant Malaysia eWallet QR · Auto-Amount',
                      accountName: 'RGF ROYAL GOAT FARM SDN BHD',
                      accountNumber: '01128495520',
                      bankName: 'Boost / DuitNow MY',
                      duitnowPayload: '',
                      qrImageSrc: '',
                      preferDynamicAmountQr: true,
                      enabled: true
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Gateway</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-[#e4ece6]">
                <div>
                  <label className="font-bold text-[#3f5949] block mb-1">
                    QR Countdown Timer (Seconds)
                  </label>
                  <input
                    type="number"
                    min={60}
                    max={3600}
                    step={30}
                    value={siteConfig.paymentCountdownSeconds}
                    onChange={(e) =>
                      updateConfig(
                        'paymentCountdownSeconds',
                        Math.max(60, Number(e.target.value) || 600)
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold tabular-nums"
                  />
                  <span className="text-[10px] text-[#5c7264] mt-0.5 block">
                    {Math.floor(siteConfig.paymentCountdownSeconds / 60)} min{' '}
                    {siteConfig.paymentCountdownSeconds % 60}s per checkout
                  </span>
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold text-[#3f5949] block mb-1">
                    Checkout Payment Guide Text
                  </label>
                  <input
                    type="text"
                    value={siteConfig.paymentNoticeText}
                    onChange={(e) => updateConfig('paymentNoticeText', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                  />
                </div>
              </div>
            </div>

            {editingGateway && (
              <form
                onSubmit={handleSaveGateway}
                className="bg-white border-2 border-[#16a34a] rounded-2xl p-4 space-y-3.5 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-[#e4ece6] pb-2">
                  <h3 className="text-sm font-extrabold text-[#14532d]">
                    {isCreatingGateway ? 'Add New Malaysia Payment Gateway' : `Edit ${editingGateway.name}`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGateway(null);
                      setIsCreatingGateway(false);
                    }}
                    className="w-7 h-7 rounded-full hover:bg-[#edf4ee] flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Gateway Name</label>
                    <input
                      type="text"
                      value={editingGateway.name}
                      onChange={(e) => setEditingGateway({ ...editingGateway, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Provider Style</label>
                    <select
                      value={editingGateway.provider}
                      onChange={(e) =>
                        setEditingGateway({
                          ...editingGateway,
                          provider: e.target.value as GatewayProvider
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold"
                    >
                      <option value="duitnow">DuitNow QR (Pink/Crimson)</option>
                      <option value="tng">Touch &apos;n Go eWallet (Blue)</option>
                      <option value="maybank">Maybank MAE / Bank (Gold)</option>
                      <option value="boost">Boost / GrabPay (Red)</option>
                      <option value="bank">Other Malaysia Bank (Emerald)</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Bank / Wallet Label</label>
                    <input
                      type="text"
                      value={editingGateway.bankName}
                      onChange={(e) => setEditingGateway({ ...editingGateway, bankName: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Recipient / Account Name</label>
                    <input
                      type="text"
                      value={editingGateway.accountName}
                      onChange={(e) =>
                        setEditingGateway({ ...editingGateway, accountName: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Account / DuitNow ID</label>
                    <input
                      type="text"
                      value={editingGateway.accountNumber}
                      onChange={(e) =>
                        setEditingGateway({ ...editingGateway, accountNumber: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={editingGateway.subtitle}
                      onChange={(e) =>
                        setEditingGateway({ ...editingGateway, subtitle: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                    />
                  </div>
                </div>

                {/* QR Upload + EMVCo Payload Decoder */}
                <div className="bg-[#f7f9f5] border border-[#cde0d1] rounded-2xl p-3.5 space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <p className="font-extrabold text-[#132a1c]">
                        Upload Your DuitNow / TNG / Bank QR Photo
                      </p>
                      <p className="text-[10.5px] text-[#5c7264]">
                        Automatically reads your EMVCo DuitNow QR payload so user scan auto-fills their chosen RM amount.
                      </p>
                    </div>
                    <label className="px-3.5 py-2 rounded-xl bg-[#14532d] hover:bg-[#166534] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{qrUploading ? 'Decoding QR...' : 'Upload QR Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleQrFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                    <div className="sm:col-span-2 space-y-2">
                      <div>
                        <label className="font-bold text-[#3f5949] block mb-1">
                          EMVCo DuitNow QR String (Auto-decoded from upload or paste)
                        </label>
                        <textarea
                          rows={2}
                          value={editingGateway.duitnowPayload}
                          onChange={(e) =>
                            setEditingGateway({ ...editingGateway, duitnowPayload: e.target.value })
                          }
                          placeholder="00020101021126... (Leave blank to auto-generate PayNet DuitNow QR from Account ID)"
                          className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-white font-mono text-[11px]"
                        />
                        {isEmvCoPayload(editingGateway.duitnowPayload) && (
                          <span className="text-[10.5px] font-bold text-[#15803d] inline-block mt-1">
                            ✓ Valid EMVCo DuitNow payload detected — exact RM amount will auto-fill on scan!
                          </span>
                        )}
                      </div>
                      <div>
                        <label className="font-bold text-[#3f5949] block mb-1">
                          Or Direct QR Image URL (Optional)
                        </label>
                        <input
                          type="text"
                          value={
                            editingGateway.qrImageSrc.startsWith('data:')
                              ? '[Uploaded QR Image Stored]'
                              : editingGateway.qrImageSrc
                          }
                          onChange={(e) => {
                            if (!e.target.value.startsWith('[Uploaded')) {
                              setEditingGateway({ ...editingGateway, qrImageSrc: e.target.value });
                            }
                          }}
                          placeholder="https://..."
                          className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-white text-[11px]"
                        />
                      </div>
                    </div>

                    <div className="bg-white border border-[#cde0d1] rounded-xl p-2.5 flex flex-col items-center justify-center text-center">
                      {editingGateway.qrImageSrc ? (
                        <>
                          <img
                            src={editingGateway.qrImageSrc}
                            alt="Uploaded QR"
                            className="w-24 h-24 object-contain rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEditingGateway({ ...editingGateway, qrImageSrc: '' })
                            }
                            className="text-[10px] font-bold text-[#b91c1c] mt-1.5 hover:underline"
                          >
                            Remove Image
                          </button>
                        </>
                      ) : (
                        <div className="py-4 text-[10.5px] text-[#5c7264]">
                          Dynamic QR auto-generated at checkout from merchant ID
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingGateway.preferDynamicAmountQr}
                        onChange={(e) =>
                          setEditingGateway({
                            ...editingGateway,
                            preferDynamicAmountQr: e.target.checked
                          })
                        }
                      />
                      <span>Auto-Embed Selected RM Amount into QR on Checkout</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingGateway.enabled}
                        onChange={(e) =>
                          setEditingGateway({ ...editingGateway, enabled: e.target.checked })
                        }
                      />
                      <span>Enabled on Wallet Page</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#14532d] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save Gateway</span>
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {gateways.map((gw) => (
                <div
                  key={gw.id}
                  className={`bg-white border rounded-2xl p-3.5 flex items-start gap-3 ${
                    gw.enabled ? 'border-[#cde0d1]' : 'border-[#e5e7eb] opacity-65'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-white border border-[#cde0d1] flex items-center justify-center shrink-0 overflow-hidden">
                    {gw.qrImageSrc ? (
                      <img
                        src={gw.qrImageSrc}
                        alt={gw.name}
                        className="w-full h-full object-cover"
                      />
                    ) : gw.provider === 'duitnow' ? (
                      <img
                        src={LOGOS.duitnowLogo}
                        alt="DuitNow"
                        className="w-full h-full object-cover"
                      />
                    ) : gw.provider === 'tng' ? (
                      <img
                        src={LOGOS.tngLogo}
                        alt="Touch 'n Go eWallet"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <QrCode className="w-6 h-6 text-[#14532d]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-[#132a1c] truncate">{gw.name}</h3>
                      <span className="text-[10px] font-bold uppercase text-[#15803d] shrink-0">
                        {gw.provider}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-[#5c7264] truncate">{gw.bankName} · {gw.accountNumber}</p>
                    <p className="text-[10px] font-bold text-[#14532d] mt-0.5">
                      {gw.preferDynamicAmountQr || !gw.qrImageSrc
                        ? 'Auto-Amount Dynamic QR Enabled'
                        : 'Static Uploaded QR Photo'}
                    </p>
                    <div className="flex items-center gap-1.5 mt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingGateway(false);
                          setEditingGateway({ ...gw });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#edf6ef] text-[#14532d] text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" /> Edit QR / Details
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setGateways((prev) =>
                            prev.map((item) =>
                              item.id === gw.id ? { ...item, enabled: !item.enabled } : item
                            )
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          gw.enabled
                            ? 'bg-[#dcfce7] text-[#15803d]'
                            : 'bg-[#f3f4f6] text-[#4b5563]'
                        }`}
                      >
                        {gw.enabled ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteGateway(gw.id)}
                        className="px-2 py-1 rounded-lg bg-[#fef2f2] text-[#b91c1c] text-[11px] font-bold inline-flex items-center gap-1 ml-auto"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: PLANS MANAGER ==================== */}
        {activeTab === 'plans' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white border border-[#cde0d1] rounded-2xl p-4">
              <div>
                <h2 className="text-sm font-extrabold text-[#132a1c]">
                  Manage Ranch Investment Plans ({tiers.length})
                </h2>
                <p className="text-[11px] text-[#5c7264]">
                  Every plan here controls Ranch tiers, deposit price, daily return %, feeding rounds &amp; task reward.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCreatingPlan(true);
                  setEditingPlan({
                    id: `plan-${Date.now()}`,
                    category: 'dairy',
                    name: 'New Royal Goat Plan',
                    subtitle: 'Custom dairy & breeding package',
                    dailyRate: 0.45,
                    minAmount: 1000,
                    durationDays: 120,
                    maxRounds: 5,
                    taskReward: 1.5,
                    stockLabel: '15 Goats (Boer & Saanen)',
                    bonus: '',
                    featured: false,
                    enabled: true,
                    logoSrc: LOGOS.darkGreenGold
                  });
                }}
                className="px-3.5 py-2 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Plan</span>
              </button>
            </div>

            {editingPlan && (
              <form
                onSubmit={handleSavePlan}
                className="bg-white border-2 border-[#16a34a] rounded-2xl p-4 space-y-3 shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-[#e4ece6] pb-2">
                  <h3 className="text-sm font-extrabold text-[#14532d]">
                    {isCreatingPlan ? 'Create New Goat Plan' : `Edit ${editingPlan.name}`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPlan(null);
                      setIsCreatingPlan(false);
                    }}
                    className="w-7 h-7 rounded-full hover:bg-[#edf4ee] flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Plan Name</label>
                    <input
                      type="text"
                      value={editingPlan.name}
                      onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={editingPlan.subtitle}
                      onChange={(e) => setEditingPlan({ ...editingPlan, subtitle: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Category</label>
                    <select
                      value={editingPlan.category}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          category: e.target.value as 'dairy' | 'breeding'
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold"
                    >
                      <option value="dairy">Dairy Goat</option>
                      <option value="breeding">Breeding Flock</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Min Invest (RM)</label>
                    <input
                      type="number"
                      min={0}
                      value={editingPlan.minAmount}
                      onChange={(e) =>
                        setEditingPlan({ ...editingPlan, minAmount: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] tabular-nums font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Daily Return (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={editingPlan.dailyRate}
                      onChange={(e) =>
                        setEditingPlan({ ...editingPlan, dailyRate: Number(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] tabular-nums font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Duration (Days)</label>
                    <input
                      type="number"
                      min={1}
                      value={editingPlan.durationDays}
                      onChange={(e) =>
                        setEditingPlan({ ...editingPlan, durationDays: Number(e.target.value) || 1 })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] tabular-nums font-bold"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Daily Tasks Allowed / Day</label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={editingPlan.maxRounds}
                      onChange={(e) =>
                        setEditingPlan({ ...editingPlan, maxRounds: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] tabular-nums font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Reward per Task (RM)</label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      value={editingPlan.taskReward}
                      onChange={(e) =>
                        setEditingPlan({ ...editingPlan, taskReward: Number(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] tabular-nums font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Goat Stock Label</label>
                    <input
                      type="text"
                      value={editingPlan.stockLabel}
                      onChange={(e) => setEditingPlan({ ...editingPlan, stockLabel: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Bonus Text (Optional)</label>
                    <input
                      type="text"
                      value={editingPlan.bonus || ''}
                      onChange={(e) => setEditingPlan({ ...editingPlan, bonus: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Plan Goat Photo / Badge</label>
                    <div className="flex items-center gap-2">
                      <img
                        src={editingPlan.logoSrc}
                        alt="Preview"
                        className="w-9 h-9 rounded-lg object-cover border border-[#cde0d1] shrink-0 bg-white"
                      />
                      <select
                        value={editingPlan.logoSrc}
                        onChange={(e) => setEditingPlan({ ...editingPlan, logoSrc: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                      >
                        {LOGO_OPTIONS.map((opt) => (
                          <option key={opt.src} value={opt.src}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-end gap-4 pb-2">
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!editingPlan.featured}
                        onChange={(e) => setEditingPlan({ ...editingPlan, featured: e.target.checked })}
                      />
                      <span>Featured</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingPlan.enabled}
                        onChange={(e) => setEditingPlan({ ...editingPlan, enabled: e.target.checked })}
                      />
                      <span>Enabled</span>
                    </label>
                  </div>
                </div>

                {/* Live Daily Plan Income Preview */}
                <div className="bg-[#edf6ef] border border-[#b8dfc0] rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] tabular-nums">
                  <span className="font-bold text-[#14532d]">
                    Daily Task Payout: {editingPlan.maxRounds} tasks × RM {editingPlan.taskReward.toFixed(2)} ={' '}
                    <strong>RM {(editingPlan.maxRounds * editingPlan.taskReward).toFixed(2)} / day</strong>
                  </span>
                  <span className="font-bold text-[#3f5949]">
                    Plan Daily Yield: <strong>RM {((editingPlan.minAmount * editingPlan.dailyRate) / 100).toFixed(2)} / day</strong>
                  </span>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#14532d] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save Plan</span>
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tiers.map((tier) => (
                <div
                  key={tier.id}
                  className={`bg-white border rounded-2xl p-3.5 flex items-start gap-3 ${
                    tier.enabled ? 'border-[#cde0d1]' : 'border-[#e5e7eb] opacity-65'
                  }`}
                >
                  <img
                    src={tier.logoSrc}
                    alt={tier.name}
                    className="w-14 h-14 rounded-xl object-cover border border-[#dce6de] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-[#132a1c] truncate">{tier.name}</h3>
                      <span className="text-[10px] font-bold text-[#15803d] uppercase shrink-0">
                        {tier.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5c7264] truncate">{tier.subtitle}</p>
                    <p className="text-[11px] text-[#132a1c] font-semibold mt-1 tabular-nums">
                      Min RM {tier.minAmount.toLocaleString()} · {tier.dailyRate}%/day · {tier.maxRounds} tasks/day · RM{' '}
                      {tier.taskReward.toFixed(2)}/task (RM {(tier.maxRounds * tier.taskReward).toFixed(2)}/day)
                    </p>
                    <div className="flex items-center gap-1.5 mt-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingPlan(false);
                          setEditingPlan({ ...tier });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#edf6ef] text-[#14532d] text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setTiers((prev) =>
                            prev.map((t) => (t.id === tier.id ? { ...t, enabled: !t.enabled } : t))
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                          tier.enabled
                            ? 'bg-[#dcfce7] text-[#15803d]'
                            : 'bg-[#f3f4f6] text-[#4b5563]'
                        }`}
                      >
                        {tier.enabled ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(tier.id)}
                        className="px-2 py-1 rounded-lg bg-[#fef2f2] text-[#b91c1c] text-[11px] font-bold inline-flex items-center gap-1 ml-auto"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 4: DEPOSITS, WITHDRAWALS & MULTI-USER CONTROL ==================== */}
        {activeTab === 'finance' && (
          <div className="space-y-4">
            {/* Multi-User Directory & Add User Bar */}
            <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#e4ece6] pb-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#132a1c] flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#16a34a]" />
                    <span>All Users Directory &amp; Account Control ({managedUsers.length})</span>
                  </h2>
                  <p className="text-[11px] text-[#5c7264] mt-0.5">
                    Add users, adjust RM balance, ban/unban accounts, delete users, or jump to 1-on-1 Live Chat.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#5c7264] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search ID, name, phone..."
                      className="pl-8 pr-3 py-1.5 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] text-xs w-44 sm:w-52 outline-none focus:border-[#16a34a]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddUserForm((prev) => !prev)}
                    className="px-3 py-1.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{showAddUserForm ? 'Close Form' : 'Add User'}</span>
                  </button>
                </div>
              </div>

              {showAddUserForm && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newUserName.trim()) {
                      showToast('Please enter user full name.');
                      return;
                    }
                    onAdminCreateUser(
                      newUserName.trim(),
                      newUserEmail.trim(),
                      newUserPhone.trim(),
                      Math.max(0, Number(newUserBalance) || 0)
                    );
                    setNewUserName('');
                    setNewUserEmail('');
                    setNewUserPhone('+60');
                    setNewUserBalance('0');
                    setShowAddUserForm(false);
                  }}
                  className="bg-[#f7f9f5] border border-[#b8dfc0] rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs items-end"
                >
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Full Name</label>
                    <input
                      type="text"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Ahmad Faizal"
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Email (Optional)</label>
                    <input
                      type="email"
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="user@email.com"
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-white"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Phone</label>
                    <input
                      type="text"
                      value={newUserPhone}
                      onChange={(e) => setNewUserPhone(e.target.value)}
                      placeholder="+60123456789"
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Start Balance (RM)</label>
                    <input
                      type="number"
                      min={0}
                      value={newUserBalance}
                      onChange={(e) => setNewUserBalance(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-white font-bold tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-[#14532d] hover:bg-[#166534] text-white font-extrabold inline-flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Create User</span>
                  </button>
                </form>
              )}

              {/* User Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {filteredManagedUsers.map((u) => {
                  const isActiveSession = u.id === activeSessionUserId;
                  const isSelected = u.id === effectiveSelectedUserId;
                  const isBanned = u.status === 'banned';
                  const uPlan = tiers.find((t) => t.id === u.activePlanId);
                  const unreadFromUser = supportMessages.filter(
                    (m) =>
                      m.sender === 'user' &&
                      !m.readByAdmin &&
                      (m.userId || activeSessionUserId) === u.id
                  ).length;

                  return (
                    <div
                      key={u.id}
                      className={`rounded-2xl border p-3.5 space-y-2.5 transition ${
                        isBanned
                          ? 'bg-[#fef2f2] border-[#fecaca]'
                          : isSelected
                          ? 'bg-[#edf6ef] border-[#16a34a]'
                          : 'bg-[#f7f9f5] border-[#dce6de]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono text-xs font-extrabold text-[#14532d]">
                              {u.id}
                            </span>
                            {isActiveSession && (
                              <span className="px-1.5 py-0.5 rounded bg-[#14532d] text-white text-[9.5px] font-extrabold">
                                LIVE PREVIEW
                              </span>
                            )}
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase ${
                                isBanned
                                  ? 'bg-[#dc2626] text-white'
                                  : 'bg-[#dcfce7] text-[#15803d]'
                              }`}
                            >
                              {isBanned ? 'BANNED' : 'ACTIVE'}
                            </span>
                          </div>
                          <p className="text-xs font-extrabold text-[#132a1c] truncate mt-1">
                            {u.fullName}
                          </p>
                          <p className="text-[10.5px] text-[#5c7264] truncate">
                            {u.phone || '+60'} · {u.email || 'No email'}
                          </p>
                        </div>

                        <div className="text-right shrink-0 tabular-nums">
                          <span className="text-[10px] text-[#5c7264] block font-semibold">
                            Balance
                          </span>
                          <strong className="text-sm font-extrabold text-[#132a1c]">
                            RM {u.walletBalance.toFixed(2)}
                          </strong>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10.5px] text-[#3f5949] bg-white/80 rounded-xl px-2.5 py-1.5 border border-[#e4ece6] tabular-nums">
                        <span className="truncate">
                          Plan: <strong>{uPlan ? uPlan.name : 'None'}</strong>
                        </span>
                        <span className="shrink-0">
                          Earned: <strong>RM {u.totalEarnings.toFixed(2)}</strong>
                        </span>
                      </div>

                      {isBanned && u.banReason && (
                        <p className="text-[10.5px] text-[#991b1b] font-semibold bg-white/80 rounded-lg px-2 py-1 border border-[#fecaca]">
                          Reason: {u.banReason}
                        </p>
                      )}

                      {banningUserId === u.id && !isBanned && (
                        <div className="bg-white border border-[#fecaca] rounded-xl p-2 space-y-1.5 text-xs">
                          <input
                            type="text"
                            value={banReasonInput}
                            onChange={(e) => setBanReasonInput(e.target.value)}
                            placeholder="Optional ban reason (e.g. Policy violation)"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#fecaca] text-[11px]"
                          />
                          <div className="flex gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setBanningUserId(null);
                                setBanReasonInput('');
                              }}
                              className="px-2 py-1 rounded-lg bg-[#f3f4f6] text-[10.5px] font-bold"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onAdminToggleBanUser(u.id, banReasonInput.trim() || undefined);
                                setBanningUserId(null);
                                setBanReasonInput('');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#dc2626] text-white text-[10.5px] font-extrabold"
                            >
                              Confirm Ban
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setSelectedUserId(u.id)}
                          className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-1 ${
                            isSelected
                              ? 'bg-[#14532d] text-white'
                              : 'bg-white border border-[#cde0d1] text-[#14532d]'
                          }`}
                        >
                          <Wallet className="w-3 h-3" />
                          <span>Balance</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedChatUserId(u.id);
                            setActiveTab('support');
                            onMarkSupportReadByAdmin(u.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-white border border-[#cde0d1] text-[#14532d] text-[10.5px] font-bold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Chat{unreadFromUser > 0 ? ` (${unreadFromUser})` : ''}</span>
                        </button>

                        {!isActiveSession && (
                          <button
                            type="button"
                            onClick={() => onAdminSwitchActiveUser(u.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#e0f2fe] text-[#0369a1] text-[10.5px] font-bold inline-flex items-center gap-1"
                          >
                            <UserCheck className="w-3 h-3" />
                            <span>Preview</span>
                          </button>
                        )}

                        {isBanned ? (
                          <button
                            type="button"
                            onClick={() => onAdminToggleBanUser(u.id)}
                            className="px-2.5 py-1 rounded-lg bg-[#dcfce7] text-[#15803d] text-[10.5px] font-bold inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Unban</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setBanningUserId(u.id);
                              setBanReasonInput('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#fee2e2] text-[#b91c1c] text-[10.5px] font-bold inline-flex items-center gap-1"
                          >
                            <Ban className="w-3 h-3" />
                            <span>Ban</span>
                          </button>
                        )}

                        {confirmDeleteUserId === u.id ? (
                          <div className="flex items-center gap-1 ml-auto">
                            <button
                              type="button"
                              onClick={() => {
                                onAdminDeleteUser(u.id);
                                setConfirmDeleteUserId(null);
                              }}
                              className="px-2 py-1 rounded-lg bg-[#dc2626] text-white text-[10.5px] font-extrabold"
                            >
                              Delete?
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteUserId(null)}
                              className="px-2 py-1 rounded-lg bg-white border border-[#cde0d1] text-[10.5px] font-bold"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteUserId(u.id)}
                            aria-label={`Delete user ${u.id}`}
                            className="px-2 py-1 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-[10.5px] font-bold inline-flex items-center gap-1 ml-auto"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Deposit & Withdrawal Approval Queue */}
              <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3">
                <h2 className="text-sm font-extrabold text-[#132a1c] border-b border-[#e4ece6] pb-2.5">
                  Deposit &amp; Withdrawal Queue ({requests.length})
                </h2>

                {requests.length === 0 ? (
                  <p className="text-xs text-[#5c7264] py-4 text-center">
                    No deposit or withdrawal requests yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {requests.map((req) => (
                      <div
                        key={req.id}
                        className="border border-[#dce6de] rounded-xl p-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-extrabold text-[#132a1c]">
                            {req.type === 'deposit' ? 'Deposit' : 'Withdraw'} · RM{' '}
                            {req.amount.toFixed(2)}
                          </p>
                          <p className="text-[10.5px] text-[#5c7264] truncate">
                            {req.userId} · {req.method} · {req.date}
                          </p>
                          {req.reference && (
                            <p className="text-[10px] font-mono text-[#14532d] truncate">
                              Ref: {req.reference}
                            </p>
                          )}
                          <span
                            className={`text-[10px] font-bold inline-block mt-1 ${
                              req.status === 'approved'
                                ? 'text-[#15803d]'
                                : req.status === 'rejected'
                                ? 'text-[#b91c1c]'
                                : 'text-[#b45309]'
                            }`}
                          >
                            Status: {req.status.toUpperCase()}
                          </span>
                        </div>

                        {req.status === 'pending' && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onApproveRequest(req.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-[11px]"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => onRejectRequest(req.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] font-bold text-[11px]"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected User Balance & Active Session Plan Control */}
              <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-[#e4ece6] pb-2.5">
                  <h2 className="text-sm font-extrabold text-[#132a1c]">
                    Balance &amp; Plan Control
                  </h2>
                  <select
                    value={effectiveSelectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] text-xs font-extrabold text-[#14532d]"
                  >
                    {managedUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.id} · {u.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedManagedUser && (
                  <div className="bg-[#f7f9f5] border border-[#dce6de] rounded-xl p-3 space-y-1 text-xs tabular-nums">
                    <div className="flex items-center justify-between">
                      <span>
                        Selected User:{' '}
                        <strong className="text-[#14532d]">
                          {selectedManagedUser.fullName} ({selectedManagedUser.id})
                        </strong>
                      </span>
                      <span
                        className={`text-[10px] font-extrabold uppercase ${
                          selectedManagedUser.status === 'banned'
                            ? 'text-[#dc2626]'
                            : 'text-[#15803d]'
                        }`}
                      >
                        {selectedManagedUser.status}
                      </span>
                    </div>
                    <p>
                      Wallet Balance: <strong>RM {selectedManagedUser.walletBalance.toFixed(2)}</strong>
                    </p>
                    <p>
                      Session Plan / Deposit:{' '}
                      <strong>
                        {selectedManagedUser.id === activeSessionUserId
                          ? `${activePlan ? activePlan.name : 'None'} · ${
                              hasDeposited ? 'Verified' : 'Locked'
                            }`
                          : 'Switch Preview to edit session plan'}
                      </strong>
                    </p>
                    {selectedManagedUser.id === activeSessionUserId && userProfile && (
                      <p>
                        Bound Accounts:{' '}
                        <strong>
                          {userProfile.boundAccounts.length > 0
                            ? userProfile.boundAccounts
                                .map((b) => `${b.gatewayName} (${b.accountNumber})`)
                                .join(', ')
                            : 'None'}
                        </strong>
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-2 text-xs">
                  <label className="font-bold text-[#3f5949] block">
                    Credit / Debit Balance for {effectiveSelectedUserId} (RM)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="number"
                      min={1}
                      value={adminBalanceInput}
                      onChange={(e) => setAdminBalanceInput(e.target.value)}
                      className="flex-1 min-w-[110px] px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onAdminCreditDebit(
                          Number(adminBalanceInput) || 0,
                          'credit',
                          effectiveSelectedUserId
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-bold"
                    >
                      + Add Balance
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAdminCreditDebit(
                          Number(adminBalanceInput) || 0,
                          'debit',
                          effectiveSelectedUserId
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-[#ea580c] hover:bg-[#c2410c] text-white font-bold"
                    >
                      - Deduct
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[50, 150, 450, 1000, 5000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          onAdminCreditDebit(preset, 'credit', effectiveSelectedUserId)
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#edf6ef] border border-[#cde0d1] text-[#14532d] text-[10.5px] font-bold hover:bg-[#dcfce7] tabular-nums"
                      >
                        +RM {preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 text-xs pt-1 border-t border-[#e4ece6]">
                  <label className="font-bold text-[#3f5949] block">
                    Assign Active Plan (Current Preview Session: {activeSessionUserId})
                  </label>
                  <select
                    value={activePlanId || ''}
                    onChange={(e) => onAdminAssignPlan(e.target.value || null)}
                    className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold"
                  >
                    <option value="">-- No Active Plan (Locked) --</option>
                    {tiers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (Min RM {t.minAmount})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onAdminResetDailyProgress}
                    className="px-3 py-2 rounded-xl bg-[#edf6ef] border border-[#cde0d1] text-[#14532d] text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Reset Today&apos;s Tasks</span>
                  </button>
                  <button
                    type="button"
                    onClick={onAdminResetUserToZero}
                    className="px-3 py-2 rounded-xl bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Reset Session to RM 0</span>
                  </button>
                </div>

                {transactions.length > 0 && (
                  <div className="pt-2 border-t border-[#e4ece6] space-y-1">
                    <p className="text-[11px] font-bold text-[#5c7264]">Recent Ledger Entries</p>
                    {transactions.slice(0, 4).map((tx) => (
                      <div key={tx.id} className="flex justify-between text-[11px] tabular-nums">
                        <span className="truncate text-[#3f5949]">
                          {tx.type} · {tx.method}
                        </span>
                        <strong className="text-[#132a1c] shrink-0">
                          RM {tx.amount.toFixed(2)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 4: WORKING HALL TASKS ==================== */}
        {activeTab === 'tasks' && (
          <div className="space-y-4">
            <div className="bg-[#edf6ef] border border-[#b8dfc0] rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-extrabold text-[#14532d]">
                  Plan Daily Tasks vs Working Hall Tasks
                </p>
                <p className="text-[11px] text-[#3f5949]">
                  To change how many daily feeding tasks each plan allows (and RM income per task), edit the plan in the <strong>Plans</strong> tab. Manage Working Hall bonus cards below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('plans')}
                className="px-3 py-1.5 rounded-xl bg-[#14532d] text-white text-[11px] font-extrabold shrink-0"
              >
                Edit Plan Daily Tasks
              </button>
            </div>

            <div className="flex items-center justify-between bg-white border border-[#cde0d1] rounded-2xl p-4">
              <div>
                <h2 className="text-sm font-extrabold text-[#132a1c]">
                  Working Hall Tasks ({ranchTasks.length})
                </h2>
                <p className="text-[11px] text-[#5c7264]">
                  Control task names, reward payouts, goat images, and availability.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCreatingTask(true);
                  setEditingTask({
                    id: `task-${Date.now()}`,
                    title: 'Afternoon Pasture Check',
                    unit: 'Boer Paddock #5',
                    reward: 4.0,
                    status: 'ready',
                    imgSrc: LOGOS.goatFarmWide,
                    enabled: true
                  });
                }}
                className="px-3.5 py-2 rounded-xl bg-[#16a34a] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Task</span>
              </button>
            </div>

            {editingTask && (
              <form
                onSubmit={handleSaveTask}
                className="bg-white border-2 border-[#16a34a] rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-[#e4ece6] pb-2">
                  <h3 className="text-sm font-extrabold text-[#14532d]">
                    {isCreatingTask ? 'Add Working Hall Task' : `Edit ${editingTask.title}`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(null);
                      setIsCreatingTask(false);
                    }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Task Title</label>
                    <input
                      type="text"
                      value={editingTask.title}
                      onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Unit / Paddock</label>
                    <input
                      type="text"
                      value={editingTask.unit}
                      onChange={(e) => setEditingTask({ ...editingTask, unit: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Reward (RM)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={editingTask.reward}
                      onChange={(e) =>
                        setEditingTask({ ...editingTask, reward: Number(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Status</label>
                    <select
                      value={editingTask.status}
                      onChange={(e) =>
                        setEditingTask({
                          ...editingTask,
                          status: e.target.value as 'completed' | 'ready' | 'locked'
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                    >
                      <option value="ready">Ready</option>
                      <option value="completed">Completed</option>
                      <option value="locked">Locked</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-[#3f5949] block mb-1">Goat Photo / Crest</label>
                    <div className="flex items-center gap-2">
                      <img
                        src={editingTask.imgSrc}
                        alt="Task Goat Preview"
                        className="w-9 h-9 rounded-lg object-cover border border-[#cde0d1] shrink-0 bg-white"
                      />
                      <select
                        value={editingTask.imgSrc}
                        onChange={(e) => setEditingTask({ ...editingTask, imgSrc: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                      >
                        {LOGO_OPTIONS.map((opt) => (
                          <option key={opt.src} value={opt.src}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingTask.enabled}
                        onChange={(e) => setEditingTask({ ...editingTask, enabled: e.target.checked })}
                      />
                      <span>Visible on Site</span>
                    </label>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#14532d] text-white text-xs font-extrabold"
                  >
                    Save Task
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ranchTasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-white border border-[#cde0d1] rounded-2xl p-3 flex items-center gap-3"
                >
                  <img
                    src={task.imgSrc}
                    alt={task.title}
                    className="w-14 h-14 rounded-xl object-cover border border-[#dce6de] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-extrabold text-[#132a1c] truncate">{task.title}</h4>
                    <p className="text-[11px] text-[#5c7264] truncate">
                      {task.unit} · RM {task.reward.toFixed(2)} · {task.status}
                    </p>
                    <div className="flex gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingTask(false);
                          setEditingTask({ ...task });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#edf6ef] text-[#14532d] text-[11px] font-bold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRanchTasks((prev) => prev.filter((t) => t.id !== task.id));
                          showToast('Task deleted.');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#fef2f2] text-[#b91c1c] text-[11px] font-bold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================== TAB 6: PERSONAL 1-ON-1 LIVE SUPPORT INBOX ==================== */}
        {activeTab === 'support' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left Pane: User Threads / Who Sent SMS */}
            <div className="lg:col-span-4 bg-white border border-[#cde0d1] rounded-2xl overflow-hidden flex flex-col max-h-[340px] lg:max-h-[580px]">
              <div className="px-3.5 py-3 bg-[#edf6ef] border-b border-[#cde0d1] flex items-center justify-between">
                <div>
                  <h2 className="text-xs font-extrabold text-[#132a1c]">
                    Personal User Inbox ({chatThreadUserIds.length})
                  </h2>
                  <p className="text-[10px] text-[#5c7264]">
                    Select a user to read their SMS &amp; reply 1-on-1
                  </p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#edf3ee]">
                {chatThreadUserIds.map((uid) => {
                  const uObj = managedUsers.find((u) => u.id === uid);
                  const msgs = supportMessages.filter(
                    (m) => (m.userId || activeSessionUserId) === uid
                  );
                  const lastMsg = msgs[msgs.length - 1];
                  const unreadCount = msgs.filter(
                    (m) => m.sender === 'user' && !m.readByAdmin
                  ).length;
                  const isSelected = uid === effectiveChatUserId;

                  return (
                    <button
                      key={uid}
                      type="button"
                      onClick={() => {
                        setSelectedChatUserId(uid);
                        onMarkSupportReadByAdmin(uid);
                      }}
                      className={`w-full text-left px-3.5 py-3 transition flex items-start justify-between gap-2 ${
                        isSelected
                          ? 'bg-[#14532d] text-white'
                          : 'hover:bg-[#f7f9f5] text-[#132a1c]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-extrabold truncate">
                            {uObj ? uObj.fullName : 'Member'}
                          </span>
                          <span
                            className={`text-[10px] font-mono font-bold ${
                              isSelected ? 'text-emerald-200' : 'text-[#15803d]'
                            }`}
                          >
                            {uid}
                          </span>
                          {uObj?.status === 'banned' && (
                            <span className="px-1.5 py-0.2 rounded bg-[#dc2626] text-white text-[9px] font-extrabold">
                              BANNED
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-[11px] truncate mt-1 ${
                            isSelected ? 'text-emerald-100/90' : 'text-[#5c7264]'
                          }`}
                        >
                          {lastMsg
                            ? `${lastMsg.sender === 'admin' ? 'You: ' : ''}${lastMsg.text}`
                            : 'No messages yet'}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span
                          className={`text-[9.5px] ${
                            isSelected ? 'text-emerald-200' : 'text-[#5c7264]'
                          }`}
                        >
                          {lastMsg?.timestamp || ''}
                        </span>
                        {unreadCount > 0 && (
                          <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#dc2626] text-white text-[10px] font-extrabold inline-flex items-center justify-center">
                            {unreadCount}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Pane: Personal Conversation + Reply + Quick User Controls */}
            <div className="lg:col-span-8 bg-white border border-[#cde0d1] rounded-2xl overflow-hidden flex flex-col h-[520px] lg:h-[580px]">
              <div className="px-4 py-3 bg-[#edf6ef] border-b border-[#cde0d1] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16a34a] animate-pulse shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-xs sm:text-sm font-extrabold text-[#132a1c] truncate">
                      {activeChatUser ? activeChatUser.fullName : 'User'} ({effectiveChatUserId})
                    </h2>
                    <p className="text-[10.5px] text-[#5c7264] truncate">
                      Balance: RM{' '}
                      {(activeChatUser ? activeChatUser.walletBalance : walletBalance).toFixed(2)} ·{' '}
                      {activeChatUser?.status === 'banned' ? 'BANNED ACCOUNT' : 'Active Personal Chat'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAdminCreditDebit(100, 'credit', effectiveChatUserId)}
                    className="px-2.5 py-1 rounded-lg bg-[#16a34a] text-white text-[10.5px] font-extrabold"
                  >
                    +RM 100
                  </button>
                  {activeChatUser && (
                    <button
                      type="button"
                      onClick={() => onAdminToggleBanUser(effectiveChatUserId)}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold ${
                        activeChatUser.status === 'banned'
                          ? 'bg-[#dcfce7] text-[#15803d]'
                          : 'bg-[#fee2e2] text-[#b91c1c]'
                      }`}
                    >
                      {activeChatUser.status === 'banned' ? 'Unban' : 'Ban User'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUserId(effectiveChatUserId);
                      setActiveTab('finance');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#cde0d1] text-[10.5px] font-bold text-[#14532d]"
                  >
                    Manage
                  </button>
                  <button
                    type="button"
                    onClick={() => onClearSupportChat(effectiveChatUserId)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-[#fecaca] text-[10.5px] font-bold text-[#991b1b] hover:bg-[#fef2f2]"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#f7f9f5]">
                {activeThreadMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#5c7264] px-6">
                    <AlertTriangle className="w-6 h-6 text-[#9ca3af] mb-2" />
                    <p className="font-bold text-[#3f5949]">
                      No personal messages from {effectiveChatUserId} yet.
                    </p>
                    <p className="text-[11px] mt-1">
                      Send a direct SMS reply below to start a private support thread with this user.
                    </p>
                  </div>
                ) : (
                  activeThreadMessages.map((msg) => {
                    const isAdminMsg = msg.sender === 'admin';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isAdminMsg ? 'items-end' : 'items-start'}`}
                      >
                        <span className="text-[10px] font-bold text-[#5c7264] mb-0.5 px-1">
                          {msg.senderName} · {msg.timestamp}
                        </span>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                            isAdminMsg
                              ? 'bg-[#14532d] text-white rounded-br-xs'
                              : 'bg-white border border-[#cde0d1] text-[#132a1c] rounded-bl-xs'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Quick Admin Replies + Input */}
              <div className="p-3 bg-white border-t border-[#e4ece6] space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Hello! How can RGF Support help you today?',
                    'Your DuitNow deposit has been verified and credited.',
                    'Your plan is active! Please complete Daily Feeding Tasks.'
                  ].map((quick) => (
                    <button
                      key={quick}
                      type="button"
                      onClick={() => onAdminSendSupportReply(effectiveChatUserId, quick)}
                      className="px-2.5 py-1 rounded-lg bg-[#edf6ef] hover:bg-[#dcfce7] border border-[#cde0d1] text-[10.5px] font-bold text-[#14532d] transition"
                    >
                      + {quick}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!adminChatInput.trim()) return;
                    onAdminSendSupportReply(effectiveChatUserId, adminChatInput.trim());
                    setAdminChatInput('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={adminChatInput}
                    onChange={(e) => setAdminChatInput(e.target.value)}
                    placeholder={`Reply directly to ${effectiveChatUserId}...`}
                    className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] text-xs font-semibold outline-none focus:border-[#16a34a]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Reply</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 5: FRONTEND CMS ==================== */}
        {activeTab === 'cms' && (
          <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-4">
            <h2 className="text-sm font-extrabold text-[#132a1c] border-b border-[#e4ece6] pb-2.5">
              Frontend Text, Branding, Hero &amp; Support CMS
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(
                [
                  ['brandName', 'Site Brand Name'],
                  ['tagline', 'Header Tagline'],
                  ['tickerTitle', 'Live Ticker Title'],
                  ['tickerSubtitle', 'Live Ticker Subtitle'],
                  ['heroTitle', 'Hero Banner Headline'],
                  ['heroSubtitle', 'Hero Banner Subtitle'],
                  ['heroButtonText', 'Hero CTA Button Text'],
                  ['heroStatusText', 'Hero Funded Status Text'],
                  ['projectedYieldLabel', 'Ranch Projected APR Label'],
                  ['noticeTitle1', 'Notice Page 1 Title'],
                  ['noticeTitle2', 'Notice Page 2 Title'],
                  ['supportHotline', 'Help Center Hotline'],
                  ['supportChannel', 'Official Support Channel'],
                  ['referralCode', 'Default Referral Code']
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="font-bold text-[#3f5949] block mb-1">{label}</label>
                  <input
                    type="text"
                    value={siteConfig[field]}
                    onChange={(e) => updateConfig(field, e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5]"
                  />
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#e4ece6] text-xs">
              <label className="font-bold text-[#3f5949] block mb-1">
                Withdrawal Instructions Notice (Shown on Withdraw Page)
              </label>
              <textarea
                rows={6}
                value={siteConfig.withdrawalInstructions}
                onChange={(e) => updateConfig('withdrawalInstructions', e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] leading-relaxed"
              />
            </div>
          </div>
        )}
      </main>
      </div>
    </div>
  );
};
