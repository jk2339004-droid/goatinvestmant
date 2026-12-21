import React from 'react';

export type AppLang = 'en' | 'ms';

const LANG_STORAGE_KEY = 'rgf_lang';

export function getSavedLang(): AppLang {
  try {
    const val = window.localStorage.getItem(LANG_STORAGE_KEY);
    return val === 'ms' ? 'ms' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLang(lang: AppLang): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

export function tr(lang: AppLang, en: string, ms: string): string {
  return lang === 'ms' ? ms : en;
}

export const LANG_TEXT = {
  en: {
    home: 'Home',
    income: 'Income',
    dailyTask: 'Daily Task',
    ranch: 'Ranch',
    my: 'My',
    totalGoatAssets: 'Total Goat Assets',
    dailyGoatTasks: 'Daily Goat Tasks',
    planRequired: 'Plan Required',
    complete: 'Complete',
    deposit: 'Deposit',
    withdraw: 'Withdraw',
    teamReferral: 'Team & Referral',
    cashCode: 'Cash Code',
    downloadApp: 'Download App',
    dailyLuck: 'Daily Luck',
    helpCenter: 'Help Center',
    aboutUs: 'About Us',
    liveChat: 'Live Chat',
    dairyPlans: 'Dairy Plans',
    breedingPlans: 'Breeding Plans',
    lockedSoon: 'Locked · Soon',
    locked: 'Locked',
    comingSoon: 'Coming Soon',
    activePlan: 'Active Plan ✓',
    running: 'Running ✓',
    buyActivate: 'Buy & Activate →',
    planDetails: 'Plan Details →',
    price: 'Price',
    dailyYield: 'Daily Yield',
    monthlyEst: 'Monthly Est.',
    freePeriod: 'Free Period',
    validity: 'Validity',
    tasksPerDay: 'Tasks/Day',
    myAccountProfile: 'My Account & Profile',
    profileSub: 'Wallet, Payment Binding & Security Settings',
    signOut: 'Sign Out',
    signIn: 'Sign In',
    register: 'Register',
    joinCommunity: 'Join Official RGF Community',
    communitySubtitle: 'Daily updates, tips & live payout proofs',
    whatsappGroup: 'WhatsApp Group',
    telegramGroup: 'Telegram Group',
    liveTasksFeed: 'Live Completed Tasks Feed',
    completeMyDailyTasks: 'Complete My Daily Tasks',
    colorMode: 'Color Mode & Background'
  },
  ms: {
    home: 'Utama',
    income: 'Pelan',
    dailyTask: 'Tugasan',
    ranch: 'Ladang',
    my: 'Profil',
    totalGoatAssets: 'Jumlah Aset Kambing',
    dailyGoatTasks: 'Tugasan Harian',
    planRequired: 'Perlu Pelan',
    complete: 'Selesai',
    deposit: 'Deposit',
    withdraw: 'Pengeluaran',
    teamReferral: 'Pasukan & Rujukan',
    cashCode: 'Kod Tunai',
    downloadApp: 'Muat Turun App',
    dailyLuck: 'Spin Bertuah',
    helpCenter: 'Pusat Bantuan',
    aboutUs: 'Tentang Kami',
    liveChat: 'Sembang Langsung',
    dairyPlans: 'Pelan Tenusu',
    breedingPlans: 'Pelan Biak',
    lockedSoon: 'Dikunci · Nanti',
    locked: 'Dikunci',
    comingSoon: 'Akan Datang',
    activePlan: 'Pelan Aktif ✓',
    running: 'Berjalan ✓',
    buyActivate: 'Beli & Aktifkan →',
    planDetails: 'Butiran Pelan →',
    price: 'Harga',
    dailyYield: 'Hasil Harian',
    monthlyEst: 'Anggaran Bulanan',
    freePeriod: 'Tempoh Percuma',
    validity: 'Tempoh',
    tasksPerDay: 'Tugasan/Hari',
    myAccountProfile: 'Akaun & Profil Saya',
    profileSub: 'Dompet, Akaun Bank & Tetapan Keselamatan',
    signOut: 'Log Keluar',
    signIn: 'Log Masuk',
    register: 'Daftar',
    joinCommunity: 'Sertai Komuniti Rasmi RGF',
    communitySubtitle: 'Kemas kini harian, tip & bukti bayaran',
    whatsappGroup: 'Kumpulan WhatsApp',
    telegramGroup: 'Kumpulan Telegram',
    liveTasksFeed: 'Suapan Tugasan Selesai',
    completeMyDailyTasks: 'Lengkapkan Tugasan Harian',
    colorMode: 'Mod Warna & Latar'
  }
} as const;

interface LanguageToggleProps {
  lang: AppLang;
  onChange: (lang: AppLang) => void;
  compact?: boolean;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  lang,
  onChange,
  compact = false
}) =>
  React.createElement(
    'div',
    {
      role: 'group',
      'aria-label': 'Language selector',
      className: `inline-flex items-center rounded-full border border-[#cde0d1] bg-white p-0.5 shadow-2xs shrink-0 ${
        compact ? 'h-8' : 'h-9'
      }`
    },
    React.createElement(
      'button',
      {
        type: 'button',
        onClick: () => onChange('en'),
        className: `px-2 h-full rounded-full text-[10px] font-extrabold transition ${
          lang === 'en'
            ? 'bg-[#14532d] text-white'
            : 'text-[#4b6355] hover:text-[#132a1c]'
        }`
      },
      'EN'
    ),
    React.createElement(
      'button',
      {
        type: 'button',
        onClick: () => onChange('ms'),
        className: `px-2 h-full rounded-full text-[10px] font-extrabold transition ${
          lang === 'ms'
            ? 'bg-[#14532d] text-white'
            : 'text-[#4b6355] hover:text-[#132a1c]'
        }`
      },
      'BM'
    )
  );
