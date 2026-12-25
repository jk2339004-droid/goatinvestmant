import charInternModImg from '../assets/images/char_intern_mod_1797920735425.jpg';
import charJuniorLeadImg from '../assets/images/char_junior_lead_1797920736816.jpg';
import charMidPartnerImg from '../assets/images/char_mid_partner_1797920736675.jpg';
import charSeniorPartnerImg from '../assets/images/char_senior_partner_1797920736336.jpg';
import charRegionalPartnerImg from '../assets/images/char_regional_partner_1797920777553.jpg';
import charFoundingPartnerImg from '../assets/images/char_founding_partner_1797920779536.jpg';
import charTaskFeederImg from '../assets/images/char_task_feeder_clean_1797920822267.jpg';
import charTaskMilkerImg from '../assets/images/char_task_milker_1797920780066.jpg';
import charTaskCaretakerImg from '../assets/images/char_task_caretaker_1797920822274.jpg';

export const RANK_ROLE_AVATARS: Record<string, string> = {
  'mod-intern': charInternModImg,
  'mod-junior': charJuniorLeadImg,
  'mod-mid': charMidPartnerImg,
  'mod-senior': charSeniorPartnerImg,
  'mod-regional': charRegionalPartnerImg,
  'mod-founding': charFoundingPartnerImg,
};

export const TASK_ROLE_META = [
  {
    id: 'feeder',
    roleLabel: 'Feed Specialist',
    taskTitle: 'Fresh Grass Feeding',
    avatar: charTaskFeederImg,
    ringGradient: 'from-[#4ade80] via-[#16a34a] to-[#065f46]',
    badgeClass: 'bg-[#dcfce7] text-[#14532d] border-[#86efac]',
  },
  {
    id: 'milker',
    roleLabel: 'Dairy Inspector',
    taskTitle: 'Dairy Milking & Quality',
    avatar: charTaskMilkerImg,
    ringGradient: 'from-[#38bdf8] via-[#0284c7] to-[#0f766e]',
    badgeClass: 'bg-[#e0f2fe] text-[#0c4a6e] border-[#7dd3fc]',
  },
  {
    id: 'caretaker',
    roleLabel: 'Herd Caretaker',
    taskTitle: 'Health & Grooming Care',
    avatar: charTaskCaretakerImg,
    ringGradient: 'from-[#fbbf24] via-[#d97706] to-[#15803d]',
    badgeClass: 'bg-[#fef3c7] text-[#92400e] border-[#fcd34d]',
  },
] as const;

export const LOGOS = {
  cleanSeal: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.48_PM_5f8fee63.jpeg',
  cleanSealAlt: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.49_PM__1__5f8fee63.jpeg',
  darkGreenGold: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.51_PM__2__667aa5dc.jpeg',
  greenPastureSeal: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.51_PM__1__dee67014.jpeg',
  royalBlueCrest: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.50_PM_7909ba14.jpeg',
  goldLaurelBadge: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_2.13.50_PM_9feaa7c1.jpeg',
  vibrantBanner: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.52_PM__1__68f676a7.jpeg',
  emeraldCrown: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.49_PM__2__7a1ff6dc.jpeg',
  rgfSilhouettes: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.53_PM_63d5e73c.jpeg',
  goatFarmWide: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_2.13.51_PM__1__7c819520.jpeg',
  heritageWhiteCrest: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.49_PM__3__712c55bb.jpeg',
  rubyRoyalCrest: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.50_PM__3__21372fa1.jpeg',
  brightCrownCrest: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.50_PM__1__01b2b31d.jpeg',
  royalCrownCrest: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.50_PM__2__d0681058.jpeg',
  emeraldMeadowCrest: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_2.13.51_PM_1b337b23.jpeg',
  sunsetBarnCrest: '/assets/aistudio/WhatsApp_Image_2026-12-15_at_6.41.52_PM_c7ad8ee6.jpeg',
  staffScheduleNotice: '/assets/aistudio/WhatsApp_Image_2026-12-16_at_5.56.33_PM_7fb2c15e.jpeg',
  farmLicenceCert: '/assets/aistudio/image_d5004499.png',
  duitnowLogo: '/assets/aistudio/images__3__24a21ed0.jpg',
  tngLogo: '/assets/aistudio/images__4__57164f0f.jpg',
  chowQrImg: '/assets/aistudio/WhatsApp_Image_2026-12-25_at_1.03.26_PM_abf36b9a.jpeg',
  withdrawalGuideImg: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_11.19.59_AM_550db7b0.jpeg',
  rgfLevelTableImg: '/assets/aistudio/WhatsApp_Image_2026-12-17_at_7.05.06_AM_f60faf3e.jpeg',
  referralCommissionTableImg: '/assets/aistudio/WhatsApp_Image_2026-12-20_at_7.27.53_PM_c1fab877.jpeg',
  digitalFarmPanorama: '/assets/aistudio/Gemini_Generated_Image_2dbd4db03673c038_817bc6a6.jpeg',
} as const;

export const LOGO_OPTIONS: { label: string; src: string }[] = [
  { label: '5-Goat Pasture Herd', src: LOGOS.goatFarmWide },
  { label: 'Crowned Dairy Barn Herd', src: LOGOS.rgfSilhouettes },
  { label: 'Happy Farm 3-Goat Herd', src: LOGOS.goldLaurelBadge },
  { label: 'Emerald Meadow Paddock', src: LOGOS.emeraldMeadowCrest },
  { label: 'Sunset Barn Breeding Herd', src: LOGOS.sunsetBarnCrest },
  { label: 'Imperial Crown 3-Goat', src: LOGOS.royalCrownCrest },
  { label: 'Bright Crown 3-Goat', src: LOGOS.brightCrownCrest },
  { label: 'Vibrant RGF Pasture', src: LOGOS.vibrantBanner },
  { label: 'Emerald Crown Crest', src: LOGOS.emeraldCrown },
  { label: 'Ruby Royal Crest', src: LOGOS.rubyRoyalCrest },
  { label: 'Heritage White Crest', src: LOGOS.heritageWhiteCrest },
  { label: 'Dark Green Gold Seal', src: LOGOS.darkGreenGold },
];

export const LEGACY_DEFAULT_RANK_LOGOS: Set<string> = new Set([
  LOGOS.goldLaurelBadge,
  LOGOS.emeraldCrown,
  LOGOS.royalBlueCrest,
  LOGOS.royalCrownCrest,
  LOGOS.rubyRoyalCrest,
  LOGOS.darkGreenGold,
]);

export type ScreenView =
  | 'home'
  | 'tasks'
  | 'processing'
  | 'income'
  | 'ranch'
  | 'profile'
  | 'deposit'
  | 'withdraw'
  | 'payment';

export type GatewayProvider = 'duitnow' | 'tng' | 'maybank' | 'boost' | 'bank';

export interface PaymentGateway {
  id: string;
  name: string;
  provider: GatewayProvider;
  subtitle: string;
  accountName: string;
  accountNumber: string;
  bankName: string;
  duitnowPayload: string;
  qrImageSrc: string;
  logoSrc?: string;
  preferDynamicAmountQr: boolean;
  enabled: boolean;
}

export interface SiteConfig {
  brandName: string;
  tagline: string;
  tickerTitle: string;
  tickerSubtitle: string;
  heroTitle: string;
  heroSubtitle: string;
  heroButtonText: string;
  heroStatusText: string;
  projectedYieldLabel: string;
  noticeTitle1: string;
  noticeTitle2: string;
  showEntryNotices: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  requirePlanForTasks: boolean;
  requireDepositApproval: boolean;
  allowWithdrawals: boolean;
  minDeposit: number;
  minWithdraw: number;
  dailyCheckInBonus: number;
  supportHotline: string;
  supportChannel: string;
  referralCode: string;
  adminEmail: string;
  adminPasscode: string;
  paymentCountdownSeconds: number;
  paymentNoticeText: string;
  withdrawalInstructions: string;
  moderatorApplicationsEnabled?: boolean;
  moderatorMinReferrals?: number;
  moderatorMinInviteBalance?: number;
  planCloseAutoReturnEnabled?: boolean;
  planCloseReturnPercent?: number;
  dailySpinEnabled?: boolean;
  dailySpinVipOnly?: boolean;
  dailySpinMode?: 'per_plan' | 'daily_vip';
  dailySpinAllowDailyMode?: boolean;
  spinsPerPlanPurchase?: number;
  dailySpinCooldownHours?: number;
  dailySpinMinWin?: number;
  dailySpinMaxWin?: number;
  dailySpinRealPrizes?: number[];
  dailySpinDisplayPrizes?: number[];
  communityBannerEnabled?: boolean;
  communityBannerTitle?: string;
  communityBannerSubtitle?: string;
  whatsappGroupEnabled?: boolean;
  whatsappGroupUrl?: string;
  telegramGroupEnabled?: boolean;
  telegramGroupUrl?: string;
  dynamicBannerEnabled?: boolean;
  dynamicBannerText?: string;
  dynamicBannerStyle?: 'emerald' | 'gold' | 'royal' | 'ruby' | 'ocean';
  siteHeadingColor?: string;
  siteAccentColor?: string;
  siteBodyTextColor?: string;
  siteMutedTextColor?: string;
  dailyTaskTitle?: string;
  dailyTaskSubtitle?: string;
  jobBoardTitle?: string;
  jobBoardSubtitle?: string;
  closedDaysEnabled?: boolean;
  closedDaysOfWeek?: number[];
  closedDaysBlockIncome?: boolean;
  closedDaysBlockWithdraw?: boolean;
  closedDaysForceNow?: boolean;
  closedDaysMessage?: string;
}

export interface InvestmentTier {
  id: string;
  levelCode?: string;
  category: 'dairy' | 'breeding';
  name: string;
  subtitle: string;
  dailyRate: number;
  minAmount: number;
  durationDays: number;
  maxRounds: number;
  taskReward: number;
  stockLabel: string;
  bonus?: string;
  closeReturnBonus?: number;
  featured?: boolean;
  enabled: boolean;
  locked?: boolean;
  logoSrc: string;
}

export interface RanchTaskItem {
  id: string;
  title: string;
  unit: string;
  reward: number;
  status: 'completed' | 'ready' | 'locked';
  imgSrc: string;
  lockText?: string;
  enabled: boolean;
}

export interface WorkRecord {
  id: string;
  timestamp: string;
  earning: number;
  planName: string;
  status: 'Completed';
}

export interface WalletTransaction {
  id: string;
  type:
    | 'Recharge'
    | 'Withdraw'
    | 'Task Reward'
    | 'Investment'
    | 'Admin Credit'
    | 'Admin Debit'
    | 'Cash Code Bonus'
    | 'Moderator Salary'
    | 'Plan Close Return';
  amount: number;
  method: string;
  date: string;
  status?: 'Approved' | 'Pending' | 'Rejected';
  reference?: string;
}

export interface PlanUpgradeReturnRecord {
  id: string;
  userId: string;
  fullName: string;
  oldPlanId: string;
  oldPlanName: string;
  oldPlanAmount: number;
  unclaimedProfit: number;
  newPlanId: string;
  newPlanName: string;
  returnAmount: number;
  status: 'auto-returned' | 'pending' | 'returned' | 'rejected';
  mode: 'auto' | 'admin';
  note?: string;
  createdAt: string;
  processedAt?: string;
}

export interface ModeratorApplication {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  email: string;
  contactHandle: string;
  targetRankId: string;
  targetRankTitle: string;
  validReferralsCount: number;
  teamSizeCount: number;
  experienceNote: string;
  status: 'pending' | 'approved' | 'rejected' | 'revoked';
  adminRemark?: string;
  assignedSalary?: number;
  appliedAt: string;
  reviewedAt?: string;
}

export interface ManagementRankRule {
  id: string;
  rankNumber: number;
  title: string;
  teamSizeLabel: string;
  requirementLabel: string;
  ratePerPerson: number;
  rateLabel: string;
  maxSalaryLabel: string;
  minValidReferrals: number;
  logoSrc?: string;
  enabled: boolean;
}

export interface CashCodeItem {
  id: string;
  code: string;
  bonusAmount: number;
  maxUses: number;
  usedCount: number;
  redeemedByUserIds: string[];
  enabled: boolean;
  note?: string;
  createdAt: string;
}

export interface DepositWithdrawRequest {
  id: string;
  orderId?: string;
  userId: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  method: string;
  status: 'pending' | 'approved' | 'rejected';
  date: string;
  dateKey?: string;
  reference?: string;
  receiptImage?: string;
}

export interface SupportChatMessage {
  id: string;
  userId?: string;
  sender: 'user' | 'admin';
  senderName: string;
  text: string;
  timestamp: string;
  readByAdmin: boolean;
  readByUser: boolean;
}

export type UserAccountStatus = 'active' | 'banned';

export interface ManagedUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  walletBalance: number;
  totalEarnings: number;
  activePlanId: string | null;
  status: UserAccountStatus;
  banReason?: string;
  createdAt: string;
  loginPassword?: string;
  fundPassword?: string;
  avatarLogo?: string;
  referralCode?: string;
  boundAccounts?: BoundPaymentAccount[];
  validReferralsCount?: number;
  teamSizeCount?: number;
  managementRole?: string | null;
  spinCredits?: number;
  totalSpinsUsed?: number;
  paidSpinPlanIdsClaimed?: string[];
  freeTaskUsed?: boolean;
  realName?: string;
  realNameVerified?: boolean;
}

export interface BoundPaymentAccount {
  id: string;
  gatewayId: string;
  gatewayName: string;
  provider: GatewayProvider;
  bankName?: string;
  accountName: string;
  accountNumber: string;
  boundAt: string;
}

export interface UserProfile {
  memberId: string;
  fullName: string;
  email: string;
  phone: string;
  loginPassword: string;
  fundPassword: string;
  avatarLogo?: string;
  boundAccounts: BoundPaymentAccount[];
  realName?: string;
  realNameVerified?: boolean;
}

export const DEFAULT_USER_PROFILE: UserProfile = {
  memberId: 'RGF-5647',
  fullName: 'Royal Member',
  email: '',
  phone: '+60',
  loginPassword: '123456',
  fundPassword: '',
  avatarLogo: LOGOS.darkGreenGold,
  boundAccounts: [],
};

export const DEFAULT_MANAGED_USERS: ManagedUser[] = [
  {
    id: 'RGF-5647',
    fullName: 'Royal Member',
    email: '',
    phone: '+60',
    walletBalance: 0,
    totalEarnings: 0,
    activePlanId: null,
    status: 'active',
    createdAt: 'Active Session',
    loginPassword: '123456',
    fundPassword: '',
    avatarLogo: LOGOS.darkGreenGold,
    boundAccounts: [],
    validReferralsCount: 0,
    teamSizeCount: 0,
    managementRole: null,
  }
];

export const DEFAULT_SUPPORT_MESSAGES: SupportChatMessage[] = [
  {
    id: 'msg-welcome',
    sender: 'admin',
    senderName: 'RGF Live Support Admin',
    text: 'Welcome to RGF Royal Goat Farm 24/7 Live Support! Send a message here for instant assistance with DuitNow deposits, plans, or withdrawals.',
    timestamp: 'Online',
    readByAdmin: true,
    readByUser: true,
  },
];

export const CHOW_KONG_MING_REAL_QR_PAYLOAD =
  '00020201021126440014A0000006150001010689005302121201568494625204000053034585802MY5912CHOWKONGMING6002MY6214061036546783446304D25E';

export const DEFAULT_GATEWAYS: PaymentGateway[] = [
  {
    id: 'gw-duitnow',
    name: 'DuitNow QR (RGF Royal Farm)',
    provider: 'duitnow',
    subtitle: 'Malaysia National QR · Auto-Filled RM Amount',
    accountName: 'RGF ROYAL FARM',
    accountNumber: '120156849462',
    bankName: 'DuitNow National QR (MY)',
    duitnowPayload: CHOW_KONG_MING_REAL_QR_PAYLOAD,
    qrImageSrc: LOGOS.chowQrImg,
    logoSrc: LOGOS.duitnowLogo,
    preferDynamicAmountQr: true,
    enabled: true,
  },
  {
    id: 'gw-tng',
    name: "Touch 'n Go eWallet",
    provider: 'tng',
    subtitle: "Touch 'n Go QR · RGF Royal Farm · Auto-Amount",
    accountName: 'RGF ROYAL FARM',
    accountNumber: '120156849462',
    bankName: "Touch 'n Go eWallet",
    duitnowPayload: CHOW_KONG_MING_REAL_QR_PAYLOAD,
    qrImageSrc: LOGOS.chowQrImg,
    logoSrc: LOGOS.tngLogo,
    preferDynamicAmountQr: true,
    enabled: true,
  },
  {
    id: 'gw-maybank',
    name: 'Maybank MAE / Bank Transfer',
    provider: 'maybank',
    subtitle: 'Maybank2u MAE QR & Instant Interbank Transfer',
    accountName: 'RGF ROYAL FARM',
    accountNumber: '120156849462',
    bankName: 'Maybank / DuitNow MY',
    duitnowPayload: CHOW_KONG_MING_REAL_QR_PAYLOAD,
    qrImageSrc: LOGOS.chowQrImg,
    logoSrc: LOGOS.darkGreenGold,
    preferDynamicAmountQr: true,
    enabled: true,
  },
];

export const DEFAULT_WITHDRAWAL_INSTRUCTIONS = `RGF – ROYAL GOAT FARM
WITHDRAWAL INSTRUCTIONS
Withdrawal Information
1. Withdrawal Hours:
10:00 AM to 5:00 PM
2. Availability:
Interns: Monday to Sunday
R-Level Staff: Monday to Friday
3. Withdrawal Limits:
One withdrawal allowed per day.
Minimum withdrawal amount is 10 MYR.
4. Processing Time:
10 minutes to 72 hours.
5. For Any Inquiries:
Please contact RGF online customer service or your recruitment manager.
RGF – Your Trusted Partner
Grow Together, Prosper Together.`;

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandName: 'RGF · ROYAL GOAT FARM',
  tagline: 'Healthy Goat • Fresh Milk • Prosperous Farm',
  tickerTitle: 'Live: Q4 Royal Goat Farm Daily Tasks',
  tickerSubtitle: 'User ****5647 completed Goat Feed Task • Stock: 24,500+ Goats',
  heroTitle: 'Invest in Royal Goat Farming',
  heroSubtitle: 'Earn up to 14.5% APY on healthy dairy & breeding goats',
  heroButtonText: 'Invest Now',
  heroStatusText: 'Active Goat Farms: 92% Funded',
  projectedYieldLabel: '14.5% APR',
  noticeTitle1: 'Jadual Pengeluaran Staf RS',
  noticeTitle2: 'Farm Operation Licence',
  showEntryNotices: true,
  maintenanceMode: false,
  maintenanceMessage: 'RGF system maintenance is in progress. Please check back shortly.',
  requirePlanForTasks: true,
  requireDepositApproval: true,
  allowWithdrawals: true,
  minDeposit: 100,
  minWithdraw: 10,
  dailyCheckInBonus: 0,
  supportHotline: '+60 11-2849 5520 (24/7)',
  supportChannel: '@RoyalGoatFarmRGF · support@royalgoatfarm.com',
  referralCode: 'RGF-GOAT-5647',
  adminEmail: 'admin@royalgoatfarm.com',
  adminPasscode: '1234',
  paymentCountdownSeconds: 600,
  paymentNoticeText:
    'Scan the QR code with Touch n Go eWallet, DuitNow, MAE, CIMB, or Boost. Your selected RM deposit amount is embedded automatically upon scan.',
  withdrawalInstructions: DEFAULT_WITHDRAWAL_INSTRUCTIONS,
  moderatorApplicationsEnabled: true,
  moderatorMinReferrals: 15,
  moderatorMinInviteBalance: 150,
  planCloseAutoReturnEnabled: true,
  planCloseReturnPercent: 100,
  dailySpinEnabled: true,
  dailySpinVipOnly: true,
  dailySpinMode: 'per_plan',
  dailySpinAllowDailyMode: false,
  spinsPerPlanPurchase: 1,
  dailySpinCooldownHours: 24,
  dailySpinMinWin: 1.0,
  dailySpinMaxWin: 5.0,
  dailySpinRealPrizes: [1, 2, 3, 4, 5],
  dailySpinDisplayPrizes: [200, 500, 800, 1000, 1200],
  communityBannerEnabled: true,
  communityBannerTitle: 'Join Official RGF Community',
  communityBannerSubtitle: 'Daily updates, tips & live payout proofs',
  whatsappGroupEnabled: true,
  whatsappGroupUrl: 'https://chat.whatsapp.com/',
  telegramGroupEnabled: true,
  telegramGroupUrl: 'https://t.me/',
  dynamicBannerEnabled: true,
  dynamicBannerText:
    'RGF Royal Goat Farm Official · Complete Daily Goat Tasks & Unlock Partner Rewards · Instant Verified Payouts',
  dynamicBannerStyle: 'emerald',
  siteHeadingColor: '',
  siteAccentColor: '',
  siteBodyTextColor: '',
  siteMutedTextColor: '',
  dailyTaskTitle: 'Goat Feeding Work • Suapan',
  dailyTaskSubtitle: 'Feed Royal Goat Farm units with our specialist crew to earn daily returns',
  closedDaysEnabled: true,
  closedDaysOfWeek: [0, 6],
  closedDaysBlockIncome: true,
  closedDaysBlockWithdraw: true,
  closedDaysForceNow: false,
  closedDaysMessage:
    'Weekend Closed Day (Saturday & Sunday). Daily tasks, income, and withdrawals are paused and resume Monday.',
  jobBoardTitle: 'Daily Try Luck + Job',
  jobBoardSubtitle: 'My Position · Partner Career & Avatars · Story',
};

export const DEFAULT_TIERS: InvestmentTier[] = [
  {
    id: 'intern',
    levelCode: 'Intern',
    category: 'dairy',
    name: 'Intern · Starter Goat Care',
    subtitle: 'One-Time Free Trial • 1 Task Only',
    dailyRate: 0,
    minAmount: 0,
    durationDays: 1,
    maxRounds: 1,
    taskReward: 1.0,
    stockLabel: '3 Goats (Starter Training Paddock)',
    bonus: 'RM 1.00 One-Time (Not Daily)',
    featured: false,
    enabled: true,
    locked: false,
    logoSrc: LOGOS.goatFarmWide,
  },
  {
    id: 'r1',
    levelCode: 'R1',
    category: 'dairy',
    name: 'R1 · Goat Cultivator Herd',
    subtitle: '5 Daily Orders • RM 1.00 / Order',
    dailyRate: 3.33,
    minAmount: 150,
    durationDays: 365,
    maxRounds: 5,
    taskReward: 1.0,
    stockLabel: '5 Goats (3 Boer & 2 Saanen)',
    bonus: '30d: RM 150 • 365d: RM 1,825',
    featured: false,
    enabled: true,
    locked: false,
    logoSrc: LOGOS.goatFarmWide,
  },
  {
    id: 'r2',
    levelCode: 'R2',
    category: 'dairy',
    name: 'R2 · Royal Dairy Herd',
    subtitle: '10 Daily Orders • RM 1.50 / Order',
    dailyRate: 3.33,
    minAmount: 450,
    durationDays: 365,
    maxRounds: 10,
    taskReward: 1.5,
    stockLabel: '10 Goats (6 Boer & 4 Saanen)',
    bonus: '30d: RM 450 • 365d: RM 5,475',
    featured: true,
    enabled: true,
    locked: false,
    logoSrc: LOGOS.rgfSilhouettes,
  },
  {
    id: 'r3',
    levelCode: 'R3',
    category: 'dairy',
    name: 'R3 · Royal Goat Estate',
    subtitle: '20 Daily Orders • RM 2.25 / Order',
    dailyRate: 3.33,
    minAmount: 1350,
    durationDays: 365,
    maxRounds: 20,
    taskReward: 2.25,
    stockLabel: '20 Goats (12 Boer & 8 Saanen)',
    bonus: '30d: RM 1,350 • 365d: RM 16,425',
    featured: false,
    enabled: true,
    locked: false,
    logoSrc: LOGOS.goldLaurelBadge,
  },
  {
    id: 'r4',
    levelCode: 'R4',
    category: 'dairy',
    name: 'R4 · Crowned Milk Estate',
    subtitle: '40 Daily Orders • RM 4.00 / Order',
    dailyRate: 3.57,
    minAmount: 4480,
    durationDays: 365,
    maxRounds: 40,
    taskReward: 4.0,
    stockLabel: '40 Goats (25 Boer & 15 Saanen)',
    bonus: '30d: RM 4,800 • 365d: RM 58,400',
    featured: true,
    enabled: true,
    locked: true,
    logoSrc: LOGOS.emeraldMeadowCrest,
  },
  {
    id: 'r5',
    levelCode: 'R5',
    category: 'dairy',
    name: 'R5 · Emerald Pasture Reserve',
    subtitle: '80 Daily Orders • RM 6.00 / Order',
    dailyRate: 3.57,
    minAmount: 13440,
    durationDays: 365,
    maxRounds: 80,
    taskReward: 6.0,
    stockLabel: '80 Goats (Commercial Milk Wing)',
    bonus: '30d: RM 14,400 • 365d: RM 175,200',
    featured: false,
    enabled: true,
    locked: true,
    logoSrc: LOGOS.royalCrownCrest,
  },
  {
    id: 'r6',
    levelCode: 'R6',
    category: 'dairy',
    name: 'R6 · Imperial Dairy Sanctuary',
    subtitle: '150 Daily Orders • RM 8.00 / Order',
    dailyRate: 3.7,
    minAmount: 32400,
    durationDays: 365,
    maxRounds: 150,
    taskReward: 8.0,
    stockLabel: '150 Goats (Imperial Dairy Flock)',
    bonus: '30d: RM 36,000 • 365d: RM 438,000',
    featured: false,
    enabled: true,
    locked: true,
    logoSrc: LOGOS.brightCrownCrest,
  },
  {
    id: 'g1',
    levelCode: 'G1',
    category: 'breeding',
    name: 'Breeding G1: Boer Kid Rearing',
    subtitle: 'High-demand meat goat batch',
    dailyRate: 3.0,
    minAmount: 450,
    durationDays: 60,
    maxRounds: 10,
    taskReward: 1.5,
    stockLabel: '10 Goats (Boer Kid Batch)',
    featured: false,
    enabled: true,
    locked: true,
    logoSrc: LOGOS.sunsetBarnCrest,
  },
  {
    id: 'g2',
    levelCode: 'G2',
    category: 'breeding',
    name: 'Breeding G2: Royal Boer Flock',
    subtitle: 'Prosperous pedigree goat breeding',
    dailyRate: 3.33,
    minAmount: 1350,
    durationDays: 150,
    maxRounds: 20,
    taskReward: 2.25,
    stockLabel: '30 Goats (22 Boer & 8 Jamnapari)',
    bonus: '+1.5% Flock Bonus',
    featured: true,
    enabled: true,
    locked: true,
    logoSrc: LOGOS.emeraldMeadowCrest,
  },
  {
    id: 'g3',
    levelCode: 'G3',
    category: 'breeding',
    name: 'Breeding G3: Imperial Goat Reserve',
    subtitle: 'Full commercial breeding pasture',
    dailyRate: 3.57,
    minAmount: 4480,
    durationDays: 300,
    maxRounds: 40,
    taskReward: 4.0,
    stockLabel: '55 Goats (Pedigree Breeding Reserve)',
    featured: false,
    enabled: true,
    locked: true,
    logoSrc: LOGOS.royalCrownCrest,
  },
];

export const DEFAULT_RANCH_TASKS: RanchTaskItem[] = [
  {
    id: 't1',
    title: 'Morning Goat Feed Distribution',
    unit: 'Boer Paddock #2',
    reward: 5.0,
    status: 'ready',
    imgSrc: LOGOS.goatFarmWide,
    enabled: true,
  },
  {
    id: 't2',
    title: 'Fresh Milk & Paddock Check',
    unit: 'Saanen Unit #4',
    reward: 4.5,
    status: 'ready',
    imgSrc: LOGOS.rgfSilhouettes,
    enabled: true,
  },
  {
    id: 't3',
    title: 'Goat Health & Intake Log',
    unit: 'Veterinary Unit #1',
    reward: 6.0,
    status: 'ready',
    imgSrc: LOGOS.emeraldMeadowCrest,
    enabled: true,
  },
  {
    id: 't4',
    title: 'Evening Silage Feed Audit',
    unit: 'Goat Barn #3',
    reward: 5.5,
    status: 'locked',
    imgSrc: LOGOS.sunsetBarnCrest,
    lockText: 'Unlocks after Health Log',
    enabled: true,
  },
];

export const DEFAULT_CASH_CODES: CashCodeItem[] = [
  {
    id: 'cash-welcome-10',
    code: 'RGF-CASH10',
    bonusAmount: 10,
    maxUses: 50,
    usedCount: 0,
    redeemedByUserIds: [],
    enabled: true,
    note: 'Starter Royal Cash Code Bonus',
    createdAt: 'Official',
  },
];

export const DEFAULT_MANAGEMENT_RANKS: ManagementRankRule[] = [
  {
    id: 'mod-intern',
    rankNumber: 1,
    title: 'Intern Partner (Online Moderator)',
    teamSizeLabel: '1–100 members (Level 3 team)',
    requirementLabel: 'Level 1 direct valid invites ≥ 15 members',
    ratePerPerson: 6,
    rateLabel: 'RM 6 / person (1–100)',
    maxSalaryLabel: 'Up to RM 600 / month',
    minValidReferrals: 15,
    logoSrc: RANK_ROLE_AVATARS['mod-intern'],
    enabled: true,
  },
  {
    id: 'mod-junior',
    rankNumber: 2,
    title: 'Junior Partner (Lead Moderator)',
    teamSizeLabel: '101–300 members (Level 3 team)',
    requirementLabel: 'Level 1–3 ≥ 100 · Intern Partners ≥ 3',
    ratePerPerson: 7,
    rateLabel: 'RM 7 / person (101–300)',
    maxSalaryLabel: 'Up to RM 1,400 / month',
    minValidReferrals: 15,
    logoSrc: RANK_ROLE_AVATARS['mod-junior'],
    enabled: true,
  },
  {
    id: 'mod-mid',
    rankNumber: 3,
    title: 'Mid-Level Partner',
    teamSizeLabel: '301–800 members (Level 3 team)',
    requirementLabel: 'Level 1–3 ≥ 300 · Junior Partners ≥ 3',
    ratePerPerson: 8,
    rateLabel: 'RM 8 / person (301–800)',
    maxSalaryLabel: 'Up to RM 4,000 / month',
    minValidReferrals: 15,
    logoSrc: RANK_ROLE_AVATARS['mod-mid'],
    enabled: true,
  },
  {
    id: 'mod-senior',
    rankNumber: 4,
    title: 'Senior Partner',
    teamSizeLabel: '801–2,000 members (Level 3 team)',
    requirementLabel: 'Level 1–3 ≥ 800 · Mid-Level Partners ≥ 3',
    ratePerPerson: 10,
    rateLabel: 'RM 10 / person (801–2,000)',
    maxSalaryLabel: 'Up to RM 12,000 / month',
    minValidReferrals: 15,
    logoSrc: RANK_ROLE_AVATARS['mod-senior'],
    enabled: true,
  },
  {
    id: 'mod-regional',
    rankNumber: 5,
    title: 'Regional Partner',
    teamSizeLabel: '2,001–5,000 members (Level 3 team)',
    requirementLabel: 'Level 1–3 ≥ 2,000 · Senior Partners ≥ 3',
    ratePerPerson: 15,
    rateLabel: 'RM 15 / person (2,001–5,000)',
    maxSalaryLabel: 'Up to RM 45,000 / month',
    minValidReferrals: 15,
    logoSrc: RANK_ROLE_AVATARS['mod-regional'],
    enabled: true,
  },
  {
    id: 'mod-founding',
    rankNumber: 6,
    title: 'Founding Partner (Corporate Level)',
    teamSizeLabel: '≥ 5,000 members (Level 3 team)',
    requirementLabel: 'Regional Partners ≥ 5 · RGF Malaysia Branch Management',
    ratePerPerson: 20,
    rateLabel: 'Executive RGF Branch Salary & Benefits',
    maxSalaryLabel: 'RM 100,000+ / month',
    minValidReferrals: 15,
    logoSrc: RANK_ROLE_AVATARS['mod-founding'],
    enabled: true,
  },
];
