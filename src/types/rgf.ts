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
}

export interface InvestmentTier {
  id: string;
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
  featured?: boolean;
  enabled: boolean;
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
  type: 'Recharge' | 'Withdraw' | 'Task Reward' | 'Investment' | 'Admin Credit' | 'Admin Debit';
  amount: number;
  method: string;
  date: string;
  status?: 'Approved' | 'Pending' | 'Rejected';
  reference?: string;
}

export interface DepositWithdrawRequest {
  id: string;
  userId: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  method: string;
  status: 'pending' | 'approved' | 'rejected';
  date: string;
  reference?: string;
}

export interface SupportChatMessage {
  id: string;
  sender: 'user' | 'admin';
  senderName: string;
  text: string;
  timestamp: string;
  readByAdmin: boolean;
  readByUser: boolean;
}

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

export const DEFAULT_GATEWAYS: PaymentGateway[] = [
  {
    id: 'gw-duitnow',
    name: 'DuitNow QR',
    provider: 'duitnow',
    subtitle: 'Scan with TNG, MAE, CIMB, Public Bank & all MY Banks',
    accountName: 'RGF ROYAL GOAT FARM SDN BHD',
    accountNumber: '202601095647',
    bankName: 'DuitNow National QR (MY)',
    duitnowPayload: '',
    qrImageSrc: '',
    preferDynamicAmountQr: true,
    enabled: true,
  },
  {
    id: 'gw-tng',
    name: "Touch 'n Go eWallet",
    provider: 'tng',
    subtitle: 'Instant TNG eWallet QR · Auto-Filled RM Amount',
    accountName: 'RGF ROYAL GOAT FARM',
    accountNumber: 'TNG-8801-5647',
    bankName: "Touch 'n Go eWallet",
    duitnowPayload: '',
    qrImageSrc: '',
    preferDynamicAmountQr: true,
    enabled: true,
  },
  {
    id: 'gw-maybank',
    name: 'Maybank MAE / Bank Transfer',
    provider: 'maybank',
    subtitle: 'Maybank2u MAE QR & Instant Interbank Transfer',
    accountName: 'RGF ROYAL GOAT FARM SDN BHD',
    accountNumber: '5140 8821 9043',
    bankName: 'Maybank Berhad',
    duitnowPayload: '',
    qrImageSrc: '',
    preferDynamicAmountQr: true,
    enabled: true,
  },
];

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
  minWithdraw: 50,
  dailyCheckInBonus: 2.5,
  supportHotline: '+60 11-2849 5520 (24/7)',
  supportChannel: '@RoyalGoatFarmRGF · support@royalgoatfarm.com',
  referralCode: 'RGF-GOAT-5647',
  adminEmail: 'admin@royalgoatfarm.com',
  adminPasscode: '1234',
  paymentCountdownSeconds: 600,
  paymentNoticeText:
    'Scan the QR code with any Malaysian eWallet or Banking App (DuitNow, Touch n Go, MAE, CIMB, Boost). The selected RM amount is automatically filled upon scan.',
};

export const DEFAULT_TIERS: InvestmentTier[] = [
  {
    id: 'r1',
    category: 'dairy',
    name: 'Tier 1: Goat Cultivator (R1)',
    subtitle: 'Healthy Goat • Starter Milk Yield',
    dailyRate: 0.35,
    minAmount: 500,
    durationDays: 90,
    maxRounds: 3,
    taskReward: 1.0,
    stockLabel: '8 Goats (5 Boer & 3 Saanen)',
    featured: false,
    enabled: true,
    logoSrc: LOGOS.goatFarmWide,
  },
  {
    id: 'r2',
    category: 'dairy',
    name: 'Tier 2: Royal Dairy Herd (R2)',
    subtitle: 'Saanen & Toggenburg Fresh Milk Herd',
    dailyRate: 0.48,
    minAmount: 2500,
    durationDays: 180,
    maxRounds: 5,
    taskReward: 2.0,
    stockLabel: '23 Goats (15 Boer & 8 Saanen)',
    bonus: '+1.2% Milk Bonus',
    featured: true,
    enabled: true,
    logoSrc: LOGOS.rgfSilhouettes,
  },
  {
    id: 'r3',
    category: 'dairy',
    name: 'Tier 3: Royal Goat Estate (R3)',
    subtitle: 'Commercial Fresh Milk Estate',
    dailyRate: 0.62,
    minAmount: 7500,
    durationDays: 365,
    maxRounds: 8,
    taskReward: 4.5,
    stockLabel: '65 Goats (40 Boer & 25 Saanen)',
    featured: false,
    enabled: true,
    logoSrc: LOGOS.goldLaurelBadge,
  },
  {
    id: 'g1',
    category: 'breeding',
    name: 'Breeding G1: Boer Kid Rearing',
    subtitle: 'High-demand meat goat batch',
    dailyRate: 0.38,
    minAmount: 400,
    durationDays: 60,
    maxRounds: 3,
    taskReward: 1.2,
    stockLabel: '10 Goats (Boer Kid Batch)',
    featured: false,
    enabled: true,
    logoSrc: LOGOS.sunsetBarnCrest,
  },
  {
    id: 'g2',
    category: 'breeding',
    name: 'Breeding G2: Royal Boer Flock',
    subtitle: 'Prosperous pedigree goat breeding',
    dailyRate: 0.52,
    minAmount: 1800,
    durationDays: 150,
    maxRounds: 5,
    taskReward: 2.2,
    stockLabel: '30 Goats (22 Boer & 8 Jamnapari)',
    bonus: '+1.5% Flock Bonus',
    featured: true,
    enabled: true,
    logoSrc: LOGOS.emeraldMeadowCrest,
  },
  {
    id: 'g3',
    category: 'breeding',
    name: 'Breeding G3: Imperial Goat Reserve',
    subtitle: 'Full commercial breeding pasture',
    dailyRate: 0.64,
    minAmount: 5000,
    durationDays: 300,
    maxRounds: 8,
    taskReward: 4.0,
    stockLabel: '55 Goats (Pedigree Breeding Reserve)',
    featured: false,
    enabled: true,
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
