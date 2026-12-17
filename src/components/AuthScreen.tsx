import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus
} from 'lucide-react';
import { LOGOS, ManagedUser, SiteConfig } from '../types/rgf';
import largeGoatFlockImg from '../assets/images/large_goat_flock_pasture_1797508668431.jpg';
import goatsEatingFodderImg from '../assets/images/goats_eating_green_fodder_1797508666823.jpg';
import babyGoatsHillsideImg from '../assets/images/baby_goats_herd_hillside_1797508671695.jpg';

interface AuthScreenProps {
  siteConfig: SiteConfig;
  managedUsers: ManagedUser[];
  onLogin: (identifier: string, password: string) => string | null;
  onQuickUserLogin: (userId: string) => string | null;
  onRegister: (payload: {
    memberId: string;
    fullName: string;
    phone: string;
    email: string;
    password: string;
    fundPassword: string;
    referralCode: string;
    avatarLogo: string;
  }) => string | null;
}

const CREST_CHOICES = [
  { id: 'darkGold', label: 'Royal Seal', src: LOGOS.darkGreenGold },
  { id: 'goldLaurel', label: 'Happy Herd', src: LOGOS.goldLaurelBadge },
  { id: 'pasture', label: 'Pasture Herd', src: LOGOS.goatFarmWide },
  { id: 'crown', label: 'Emerald Crown', src: LOGOS.emeraldCrown }
];

function generateUniqueMemberId(existingIds: Set<string>): string {
  for (let i = 0; i < 20; i++) {
    const candidate = `RGF-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `RGF-${String(Date.now()).slice(-4)}`;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  siteConfig,
  managedUsers,
  onLogin,
  onQuickUserLogin,
  onRegister
}) => {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const existingIdSet = useMemo(() => new Set(managedUsers.map((u) => u.id)), [managedUsers]);

  // Login State
  const [identifier, setIdentifier] = useState<string>(managedUsers[0]?.id || 'RGF-5647');
  const [loginPassword, setLoginPassword] = useState<string>('');
  const [showLoginPass, setShowLoginPass] = useState<boolean>(false);

  // Unique & Easy Register State
  const [generatedMemberId, setGeneratedMemberId] = useState<string>(() =>
    generateUniqueMemberId(existingIdSet)
  );
  const [regName, setRegName] = useState<string>('');
  const [regPhone, setRegPhone] = useState<string>('+60');
  const [regEmail, setRegEmail] = useState<string>('');
  const [regPassword, setRegPassword] = useState<string>('');
  const [regConfirmPassword, setRegConfirmPassword] = useState<string>('');
  const [regReferral, setRegReferral] = useState<string>(siteConfig.referralCode || '');
  const [selectedCrest, setSelectedCrest] = useState<string>(CREST_CHOICES[0].src);
  const [showRegPass, setShowRegPass] = useState<boolean>(false);

  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleRefreshMemberId = () => {
    setGeneratedMemberId(generateUniqueMemberId(existingIdSet));
  };

  const handleSubmitLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const err = onLogin(identifier, loginPassword);
    if (err) setErrorMsg(err);
  };

  const handleSubmitRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Password and Confirm Password do not match.');
      return;
    }
    const err = onRegister({
      memberId: generatedMemberId,
      fullName: regName,
      phone: regPhone,
      email: regEmail,
      password: regPassword,
      fundPassword: '',
      referralCode: regReferral,
      avatarLogo: selectedCrest
    });
    if (err) setErrorMsg(err);
  };

  const activeUsersForQuickAccess = managedUsers.filter((u) => u.status === 'active').slice(0, 3);

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#072312] text-[#132a1c] flex flex-col justify-center">
      {/* Animated Full-Bleed Real Farming Goat Pasture Backdrop */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <img
          src={largeGoatFlockImg}
          alt="Royal Goat Farm green grazing pasture backdrop"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-50 animate-ken-burns"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#062412]/90 via-[#0d3b1e]/78 to-[#051a0d]/92" />

        {/* Gently Floating Decorative Framing Goat Crests on Wide Screens */}
        <div className="hidden md:block absolute -top-6 -left-8 w-44 h-44 rounded-full overflow-hidden opacity-18 border-4 border-amber-300/40 animate-float-gentle">
          <img
            src={LOGOS.goldLaurelBadge}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="hidden md:block absolute bottom-10 -right-10 w-52 h-52 rounded-full overflow-hidden opacity-15 border-4 border-emerald-300/40 animate-herd-breath">
          <img
            src={LOGOS.royalCrownCrest}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Swaying Pasture Grass Horizon Silhouette */}
        <svg
          viewBox="0 0 1200 70"
          preserveAspectRatio="none"
          className="absolute bottom-0 inset-x-0 w-full h-14 text-[#0b331b]/70 animate-grass-sway"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M0,70 L18,34 L34,70 L58,24 L76,70 L104,38 L124,70 L156,22 L178,70 L212,35 L234,70 L272,26 L296,70 L338,40 L362,70 L404,20 L428,70 L470,36 L496,70 L536,28 L560,70 L602,38 L628,70 L674,24 L700,70 L744,36 L770,70 L814,22 L840,70 L884,38 L912,70 L956,28 L984,70 L1030,36 L1056,70 L1104,22 L1130,70 L1172,38 L1200,70 Z"
          />
        </svg>
      </div>

      {/* Main Responsive Content Container */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
        {/* LEFT COLUMN (Desktop/Tablet Showcase · Framing Goat Logo + Farm Preview) */}
        <div className="lg:col-span-6 text-white space-y-6 hidden lg:block">
          {/* Animated Framing Goat Emblem */}
          <div className="flex items-center gap-5">
            <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
              {/* Outer rotating golden/emerald crest frame */}
              <div className="absolute inset-0 rounded-full border-2 border-dashed border-amber-300/75 animate-spin-medallion" />
              <div className="absolute inset-1.5 rounded-full border-2 border-emerald-400/60" />
              <div className="w-22 h-22 rounded-full overflow-hidden border-[3px] border-amber-300 shadow-2xl bg-[#0e3f21] animate-herd-breath">
                <img
                  src={LOGOS.darkGreenGold}
                  alt="Royal Goat Farm Emblem"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold tracking-wide text-amber-300">
                Malaysia Certified Livestock Ranch
              </p>
              <h1 className="text-3xl xl:text-4xl font-extrabold leading-[1.12] tracking-tight text-balance">
                {siteConfig.brandName}
              </h1>
              <p className="text-sm text-emerald-100/90 leading-relaxed max-w-md">
                {siteConfig.tagline} · Raise productive Boer &amp; Saanen herds with daily task
                rewards and instant Malaysia QR settlement.
              </p>
            </div>
          </div>

          {/* Framed Live Farm Visual Cards */}
          <div className="grid grid-cols-2 gap-3.5 max-w-xl">
            <div className="rounded-2xl overflow-hidden border border-white/20 bg-white/10 backdrop-blur-xs shadow-lg group">
              <div className="h-32 overflow-hidden relative">
                <img
                  src={goatsEatingFodderImg}
                  alt="Dairy goats and kids feeding on fresh Napier grass"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <p className="absolute bottom-2 left-3 right-3 text-xs font-bold text-white truncate">
                  Fresh Green Fodder Paddocks
                </p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-white/20 bg-white/10 backdrop-blur-xs shadow-lg group">
              <div className="h-32 overflow-hidden relative">
                <img
                  src={babyGoatsHillsideImg}
                  alt="Spotted and brown goats grazing sunlit hillside meadow"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <p className="absolute bottom-2 left-3 right-3 text-xs font-bold text-white truncate">
                  Intern to R9 Herd Tiers
                </p>
              </div>
            </div>
          </div>

          {/* Clean Unboxed Farm Proof Strip */}
          <div className="grid grid-cols-3 gap-4 pt-2 border-t border-white/15 max-w-xl tabular-nums">
            <div>
              <p className="text-xl font-extrabold text-amber-300">24,500+</p>
              <p className="text-xs text-emerald-100/85">Active Dairy &amp; Boer Goats</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-emerald-300">DuitNow · TNG</p>
              <p className="text-xs text-emerald-100/85">Auto-Amount QR Settlement</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-white">24/7 Care</p>
              <p className="text-xs text-emerald-100/85">Daily Feeding &amp; Yields</p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (Responsive Auth Card — Full-width on mobile, crisp card on desktop) */}
        <div className="lg:col-span-6 w-full max-w-[460px] mx-auto">
          {/* Mobile & Tablet Animated Framing Goat Header */}
          <div className="flex flex-col items-center text-center mb-4 lg:hidden text-white">
            <div className="relative w-24 h-24 flex items-center justify-center mb-2.5">
              <div className="absolute inset-0 rounded-full border-2 border-dashed border-amber-300/85 animate-spin-medallion" />
              <div className="w-[78px] h-[78px] rounded-full overflow-hidden border-[3px] border-amber-300 shadow-xl bg-[#0e3f21] animate-herd-breath">
                <img
                  src={authTab === 'register' ? selectedCrest : LOGOS.darkGreenGold}
                  alt="RGF Royal Goat Farm Logo"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight leading-tight">
              {siteConfig.brandName}
            </h1>
            <p className="text-xs text-emerald-100/90 mt-0.5">{siteConfig.tagline}</p>
          </div>

          {/* Main Elevated Auth Card */}
          <div className="bg-white/95 backdrop-blur-md border border-[#cde0d1] border-b-[4px] rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4">
            {/* Framing Goat Crest + Title Bar */}
            <div className="flex items-center justify-between gap-3 border-b border-[#e4ece6] pb-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                  <div className="absolute inset-0 rounded-full border border-dashed border-[#16a34a] animate-spin-medallion" />
                  <img
                    src={authTab === 'register' ? selectedCrest : LOGOS.darkGreenGold}
                    alt="Framed Goat Seal"
                    className="w-10 h-10 rounded-full object-cover border-2 border-[#f59e0b] animate-herd-sway"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-extrabold text-[#132a1c] leading-tight truncate">
                    {authTab === 'login' ? 'Member Sign In' : 'Quick Farm Registration'}
                  </h2>
                  <p className="text-xs text-[#5c7264] truncate">
                    {authTab === 'login'
                      ? 'Enter Member ID, Phone, or Email'
                      : 'Instant ID & Goat Crest setup in seconds'}
                  </p>
                </div>
              </div>
            </div>

            {/* Segmented Mode Toggle */}
            <div className="bg-[#e8f2ea] p-1 rounded-2xl border border-[#cde0d1] grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setErrorMsg('');
                }}
                className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  authTab === 'login'
                    ? 'bg-[#14532d] text-white shadow-xs'
                    : 'text-[#3f5949] hover:text-[#132a1c]'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register');
                  setErrorMsg('');
                }}
                className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  authTab === 'register'
                    ? 'bg-[#16a34a] text-white shadow-xs'
                    : 'text-[#3f5949] hover:text-[#132a1c]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                <span>Create Account</span>
              </button>
            </div>

            {/* Error Banner */}
            {errorMsg && (
              <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] text-xs font-bold px-3.5 py-2.5 rounded-xl">
                {errorMsg}
              </div>
            )}

            {/* ================= TAB 1: SIGN IN FORM ================= */}
            {authTab === 'login' ? (
              <form onSubmit={handleSubmitLogin} className="space-y-3.5 text-xs">
                <div>
                  <label
                    htmlFor="auth-login-id"
                    className="font-bold text-[#3f5949] block mb-1"
                  >
                    Member ID, Phone, or Email
                  </label>
                  <div className="relative flex items-center">
                    <User className="w-4 h-4 text-[#16a34a] absolute left-3.5 pointer-events-none" />
                    <input
                      id="auth-login-id"
                      type="text"
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        setErrorMsg('');
                      }}
                      placeholder="RGF-5647 or +60123456789"
                      required
                      className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-[#cde0d1] bg-[#f7faf7] font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="auth-login-pass" className="font-bold text-[#3f5949]">
                      Login Password
                    </label>
                    <span className="text-[11px] text-[#5c7264]">
                      Default demo: <strong className="font-mono text-[#14532d]">123456</strong>
                    </span>
                  </div>
                  <div className="relative flex items-center">
                    <KeyRound className="w-4 h-4 text-[#16a34a] absolute left-3.5 pointer-events-none" />
                    <input
                      id="auth-login-pass"
                      type={showLoginPass ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        setErrorMsg('');
                      }}
                      placeholder="Enter your password"
                      required
                      className="w-full min-h-[46px] pl-10 pr-11 py-2.5 rounded-xl border border-[#cde0d1] bg-[#f7faf7] font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((prev) => !prev)}
                      aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                      className="absolute right-2 w-9 h-9 flex items-center justify-center text-[#5c7264] hover:text-[#14532d]"
                    >
                      {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="relative overflow-hidden w-full min-h-[48px] py-3 px-4 rounded-2xl bg-[#16a34a] hover:bg-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white font-extrabold text-sm shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
                  <span className="relative">Sign In to Farm</span>
                  <ArrowRight className="w-4 h-4 relative" />
                </button>

                {/* One-Tap Saved / Active Member Shortcut */}
                {activeUsersForQuickAccess.length > 0 && (
                  <div className="pt-2 border-t border-[#e4ece6] space-y-2">
                    <p className="text-[11px] font-bold text-[#5c7264]">
                      One-Tap Member Quick Access
                    </p>
                    <div className="space-y-1.5">
                      {activeUsersForQuickAccess.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            const err = onQuickUserLogin(u.id);
                            if (err) setErrorMsg(err);
                          }}
                          className="w-full min-h-[46px] px-3 py-2 rounded-xl bg-[#f4faf5] hover:bg-[#e3f4e7] border border-[#cde0d1] flex items-center justify-between gap-2 text-left transition"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={u.avatarLogo || LOGOS.darkGreenGold}
                              alt={u.fullName}
                              className="w-8 h-8 rounded-full object-cover border border-[#16a34a] shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-[#132a1c] truncate">
                                {u.fullName} · <span className="font-mono text-[#15803d]">{u.id}</span>
                              </p>
                              <p className="text-[11px] text-[#5c7264] tabular-nums truncate">
                                Wallet: RM {u.walletBalance.toFixed(2)}
                              </p>
                            </div>
                          </div>
                          <span className="text-[11px] font-extrabold text-[#14532d] whitespace-nowrap shrink-0">
                            Enter →
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            ) : (
              /* ================= TAB 2: UNIQUE & EASY REGISTER FORM ================= */
              <form onSubmit={handleSubmitRegister} className="space-y-3 text-xs">
                {/* Auto-Assigned Unique Member ID Card */}
                <div className="bg-[#f0fdf4] border border-[#86efac] rounded-2xl p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#15803d]">
                      Your Unique Farm Member ID
                    </p>
                    <p className="text-base font-extrabold font-mono text-[#14532d] tracking-wide">
                      {generatedMemberId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRefreshMemberId}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-[#86efac] text-[#14532d] text-[11px] font-extrabold inline-flex items-center gap-1 hover:bg-[#dcfce7] transition whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>New ID</span>
                  </button>
                </div>

                {/* Unique Framed Goat Crest Selector */}
                <div className="space-y-1.5">
                  <label className="font-bold text-[#3f5949] block">
                    Choose Your Framing Goat Crest
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {CREST_CHOICES.map((crest) => {
                      const active = selectedCrest === crest.src;
                      return (
                        <button
                          key={crest.id}
                          type="button"
                          onClick={() => setSelectedCrest(crest.src)}
                          className={`p-1.5 rounded-2xl border flex flex-col items-center gap-1 transition-all ${
                            active
                              ? 'bg-[#ecf7ee] border-[#16a34a] ring-2 ring-[#16a34a]/30'
                              : 'bg-[#f8faf8] border-[#dce6de] hover:border-[#86efac]'
                          }`}
                        >
                          <div className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-[#f59e0b]/80">
                            <img
                              src={crest.src}
                              alt={crest.label}
                              className={`w-full h-full object-cover ${
                                active ? 'animate-herd-breath' : ''
                              }`}
                            />
                            {active && (
                              <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-[#16a34a] text-white flex items-center justify-center">
                                <Check className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-bold text-[#132a1c] truncate w-full text-center">
                            {crest.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-reg-name" className="font-bold text-[#3f5949] block mb-1">
                    Full Name
                  </label>
                  <div className="relative flex items-center">
                    <User className="w-4 h-4 text-[#16a34a] absolute left-3.5 pointer-events-none" />
                    <input
                      id="auth-reg-name"
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g. Ahmad Razak"
                      required
                      className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7faf7] font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="auth-reg-phone" className="font-bold text-[#3f5949] block mb-1">
                      Phone Number
                    </label>
                    <div className="relative flex items-center">
                      <Phone className="w-3.5 h-3.5 text-[#16a34a] absolute left-3 pointer-events-none" />
                      <input
                        id="auth-reg-phone"
                        type="text"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="+60 12-345 6789"
                        required
                        className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7faf7] font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="auth-reg-email" className="font-bold text-[#3f5949] block mb-1">
                      Email (Optional)
                    </label>
                    <div className="relative flex items-center">
                      <Mail className="w-3.5 h-3.5 text-[#16a34a] absolute left-3 pointer-events-none" />
                      <input
                        id="auth-reg-email"
                        type="email"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7faf7] font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="auth-reg-pass" className="font-bold text-[#3f5949] block mb-1">
                      Login Password
                    </label>
                    <div className="relative flex items-center">
                      <KeyRound className="w-3.5 h-3.5 text-[#16a34a] absolute left-3 pointer-events-none" />
                      <input
                        id="auth-reg-pass"
                        type={showRegPass ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Min 4 chars"
                        required
                        className="w-full min-h-[44px] pl-9 pr-9 py-2 rounded-xl border border-[#cde0d1] bg-[#f7faf7] font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPass((prev) => !prev)}
                        aria-label={showRegPass ? 'Hide password' : 'Show password'}
                        className="absolute right-1.5 w-8 h-8 flex items-center justify-center text-[#5c7264]"
                      >
                        {showRegPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="auth-reg-confirm" className="font-bold text-[#3f5949] block mb-1">
                      Confirm Password
                    </label>
                    <div className="relative flex items-center">
                      <Lock className="w-3.5 h-3.5 text-[#16a34a] absolute left-3 pointer-events-none" />
                      <input
                        id="auth-reg-confirm"
                        type={showRegPass ? 'text' : 'password'}
                        value={regConfirmPassword}
                        onChange={(e) => {
                          setRegConfirmPassword(e.target.value);
                          setErrorMsg('');
                        }}
                        placeholder="Re-enter password"
                        required
                        className="w-full min-h-[44px] pl-9 pr-9 py-2 rounded-xl border border-[#cde0d1] bg-[#f7faf7] font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPass((prev) => !prev)}
                        aria-label={showRegPass ? 'Hide password' : 'Show password'}
                        className="absolute right-1.5 w-8 h-8 flex items-center justify-center text-[#5c7264]"
                      >
                        {showRegPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-reg-ref" className="font-bold text-[#3f5949] block mb-1">
                    Invitation / Referral Code (Optional)
                  </label>
                  <div className="relative flex items-center">
                    <Sparkles className="w-3.5 h-3.5 text-[#16a34a] absolute left-3 pointer-events-none" />
                    <input
                      id="auth-reg-ref"
                      type="text"
                      value={regReferral}
                      onChange={(e) => setRegReferral(e.target.value)}
                      placeholder={siteConfig.referralCode || 'RGF-GOAT-5647'}
                      className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7faf7] font-mono font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="relative overflow-hidden w-full min-h-[48px] py-3 px-4 rounded-2xl bg-[#16a34a] hover:bg-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white font-extrabold text-sm shadow-sm transition-all flex items-center justify-center gap-2"
                >
                  <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
                  <span className="relative">Create Account &amp; Enter Farm</span>
                  <ArrowRight className="w-4 h-4 relative" />
                </button>
              </form>
            )}

            {/* Trust Footer inside Auth Card */}
            <div className="pt-2 border-t border-[#e4ece6] flex items-center justify-between text-[11px] text-[#5c7264]">
              <span className="inline-flex items-center gap-1 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>DuitNow &amp; TNG Verified</span>
              </span>
              <span className="font-semibold">24/7 Farm Support</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
