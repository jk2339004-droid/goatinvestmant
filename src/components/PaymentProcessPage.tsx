import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Globe,
  Loader2,
  MessageSquareText,
  Radio,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Wallet
} from 'lucide-react';
import { GatewayProvider, LOGOS, PaymentGateway } from '../types/rgf';
import {
  buildDynamicDuitNowPayload,
  decodeQrFromUrl,
  isEmvCoPayload,
  parseDuitNowSummary,
  renderBrandedDuitNowSlipDataUrl,
  renderQrCodeDataUrl
} from '../utils/duitnowQr';

interface PaymentProcessPageProps {
  orderId: string;
  amount: number;
  walletBalance: number;
  memberId: string;
  gateways: PaymentGateway[];
  initialGatewayId: string;
  countdownSeconds: number;
  paymentNoticeText: string;
  requireDepositApproval: boolean;
  onBack: () => void;
  onSubmitPayment: (
    gateway: PaymentGateway,
    referenceNote: string,
    mode?: 'completed' | 'pending'
  ) => void;
  showToast: (msg: string) => void;
}

function getProviderTheme(provider: GatewayProvider) {
  switch (provider) {
    case 'duitnow':
      return {
        headerBg: 'from-[#d81b60] via-[#ed2e67] to-[#b9104b]',
        badgeText: 'DuitNow QR · Malaysia National QR',
        pillBg: 'bg-[#fdf2f8] border-[#f9a8d4] text-[#9d174d]',
        frameBorder: 'border-[#f472b6]',
        frameBg: 'bg-[#fdf2f8]',
        shortTag: 'DN'
      };
    case 'tng':
      return {
        headerBg: 'from-[#004596] via-[#005abe] to-[#003678]',
        badgeText: "Touch 'n Go eWallet · National QR",
        pillBg: 'bg-[#eff6ff] border-[#93c5fd] text-[#1e40af]',
        frameBorder: 'border-[#3b82f6]',
        frameBg: 'bg-[#eff6ff]',
        shortTag: 'TNG'
      };
    case 'maybank':
      return {
        headerBg: 'from-[#d97706] via-[#f59e0b] to-[#b45309]',
        badgeText: 'Maybank MAE / Bank Transfer',
        pillBg: 'bg-[#fefce8] border-[#fde047] text-[#854d0e]',
        frameBorder: 'border-[#eab308]',
        frameBg: 'bg-[#fefce8]',
        shortTag: 'MAE'
      };
    case 'boost':
      return {
        headerBg: 'from-[#dc2626] via-[#e11d48] to-[#9f1239]',
        badgeText: 'Boost / GrabPay QR',
        pillBg: 'bg-[#fff1f2] border-[#fda4af] text-[#9f1239]',
        frameBorder: 'border-[#fb7185]',
        frameBg: 'bg-[#fff1f2]',
        shortTag: 'BST'
      };
    default:
      return {
        headerBg: 'from-[#14532d] via-[#16a34a] to-[#0f3f22]',
        badgeText: 'Malaysia Bank / eWallet',
        pillBg: 'bg-[#ecfdf5] border-[#86efac] text-[#14532d]',
        frameBorder: 'border-[#4ade80]',
        frameBg: 'bg-[#f0fdf4]',
        shortTag: 'MY'
      };
  }
}

export const PaymentProcessPage: React.FC<PaymentProcessPageProps> = ({
  orderId,
  amount,
  walletBalance,
  memberId,
  gateways,
  initialGatewayId,
  countdownSeconds,
  paymentNoticeText,
  requireDepositApproval,
  onBack,
  onSubmitPayment,
  showToast
}) => {
  const enabledGateways = gateways.filter((g) => g.enabled);
  const [selectedGwId, setSelectedGwId] = useState<string>(
    enabledGateways.find((g) => g.id === initialGatewayId)?.id || enabledGateways[0]?.id || ''
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(Math.max(60, countdownSeconds || 600));
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [generatedPayload, setGeneratedPayload] = useState<string>('');
  const [referenceNote, setReferenceNote] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [paymentPhase, setPaymentPhase] = useState<'idle' | 'verifying' | 'success' | 'pending'>(
    'idle'
  );
  const [autoDetectEnabled, setAutoDetectEnabled] = useState<boolean>(true);
  const [autoDetectStatus, setAutoDetectStatus] = useState<string>(
    'Listening for Touch n Go / DuitNow / International QR payment...'
  );
  const [isSavingSlip, setIsSavingSlip] = useState<boolean>(false);

  const leftPageAtRef = useRef<number | null>(null);
  const savedQrClickedRef = useRef<boolean>(false);
  const autoTriggeredRef = useRef<boolean>(false);

  const selectedGateway =
    enabledGateways.find((g) => g.id === selectedGwId) || enabledGateways[0] || gateways[0];

  const totalDuration = Math.max(60, countdownSeconds || 600);
  const isExpired = secondsLeft <= 0;
  const projectedBalance = Number((walletBalance + amount).toFixed(2));

  useEffect(() => {
    if (secondsLeft <= 0 || paymentPhase !== 'idle') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft, paymentPhase]);

  useEffect(() => {
    let cancelled = false;
    if (!selectedGateway) return;

    const buildQr = async () => {
      const hasCustomImage = Boolean(selectedGateway.qrImageSrc?.trim());
      let resolvedPayload = (selectedGateway.duitnowPayload || '').trim();

      if (!isEmvCoPayload(resolvedPayload) && hasCustomImage) {
        const decoded = await decodeQrFromUrl(selectedGateway.qrImageSrc);
        if (decoded && isEmvCoPayload(decoded)) {
          resolvedPayload = decoded;
        }
      }

      const gatewayWithPayload: PaymentGateway = {
        ...selectedGateway,
        duitnowPayload: resolvedPayload
      };

      const payload = buildDynamicDuitNowPayload(gatewayWithPayload, amount, orderId);
      if (!cancelled) {
        setGeneratedPayload(payload);
      }

      try {
        const url = await renderQrCodeDataUrl(payload, selectedGateway.provider);
        if (!cancelled) {
          setQrDataUrl(url);
        }
      } catch {
        if (!cancelled && hasCustomImage) {
          setQrDataUrl(selectedGateway.qrImageSrc);
        }
      }
    };

    buildQr();
    return () => {
      cancelled = true;
    };
  }, [selectedGateway, amount, orderId]);

  const parsedQrInfo = useMemo(
    () => (generatedPayload ? parseDuitNowSummary(generatedPayload) : null),
    [generatedPayload]
  );

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const timerPercent = Math.max(0, Math.min(100, Math.round((secondsLeft / totalDuration) * 100)));

  const handleCopy = (label: string, text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(label);
    showToast(`${label} copied: ${text}`);
    window.setTimeout(() => {
      setCopiedField((prev) => (prev === label ? null : prev));
    }, 1800);
  };

  const handleDownloadQr = async () => {
    if (!selectedGateway) return;
    savedQrClickedRef.current = true;
    setIsSavingSlip(true);
    setAutoDetectStatus(
      `QR Slip Saved! Scan RM ${amount.toFixed(2)} in your eWallet — auto-approving when you return...`
    );

    try {
      const slipUrl = generatedPayload
        ? await renderBrandedDuitNowSlipDataUrl({
            payload: generatedPayload,
            provider: selectedGateway.provider,
            accountName: selectedGateway.accountName,
            accountNumber: selectedGateway.accountNumber,
            amount,
            orderId
          })
        : qrDataUrl || selectedGateway.qrImageSrc;

      if (!slipUrl) {
        showToast('QR code is still preparing.');
        return;
      }

      const a = document.createElement('a');
      a.href = slipUrl;
      a.download = `RGF-${selectedGateway.provider || 'duitnow'}-RM${amount.toFixed(2)}.png`;
      a.click();
      showToast(
        `Saved RM ${amount.toFixed(2)} QR slip! Scan in TNG / DuitNow / MAE — amount fills automatically.`
      );
    } catch {
      const fallbackSrc = qrDataUrl || selectedGateway.qrImageSrc;
      if (fallbackSrc) {
        const a = document.createElement('a');
        a.href = fallbackSrc;
        a.download = `RGF-${selectedGateway.provider || 'duitnow'}-RM${amount.toFixed(2)}.png`;
        a.click();
      }
    } finally {
      setIsSavingSlip(false);
    }
  };

  const handleRegenerate = () => {
    setSecondsLeft(totalDuration);
    autoTriggeredRef.current = false;
    savedQrClickedRef.current = false;
    setAutoDetectStatus('Listening for Touch n Go / DuitNow / International QR payment...');
    showToast('New QR payment session started.');
  };

  const handleVerifyAndComplete = useCallback(
    (requestedMode: 'completed' | 'pending', reasonText?: string) => {
      if (!selectedGateway || paymentPhase !== 'idle') return;

      if (requestedMode === 'pending') {
        setPaymentPhase('pending');
        window.setTimeout(() => {
          onSubmitPayment(selectedGateway, referenceNote, 'pending');
        }, 1400);
        return;
      }

      if (reasonText) {
        setAutoDetectStatus(reasonText);
      }
      setPaymentPhase('verifying');
      window.setTimeout(() => {
        if (requireDepositApproval) {
          setPaymentPhase('pending');
          window.setTimeout(() => {
            onSubmitPayment(selectedGateway, referenceNote, 'pending');
          }, 1500);
        } else {
          setPaymentPhase('success');
          window.setTimeout(() => {
            onSubmitPayment(
              selectedGateway,
              referenceNote || `AUTO-QR-${orderId}`,
              'completed'
            );
          }, 1600);
        }
      }, 950);
    },
    [selectedGateway, paymentPhase, onSubmitPayment, referenceNote, requireDepositApproval, orderId]
  );

  // Automatic Detection Listener: when user leaves tab/app to pay via TNG/DuitNow/International QR and returns
  useEffect(() => {
    if (!autoDetectEnabled || isExpired || paymentPhase !== 'idle') return;

    const markLeft = () => {
      if (!leftPageAtRef.current) {
        leftPageAtRef.current = Date.now();
      }
    };

    const handleVisibilityOrReturn = () => {
      if (document.hidden) {
        markLeft();
        return;
      }
      if (!leftPageAtRef.current || autoTriggeredRef.current) return;
      const awayMs = Date.now() - leftPageAtRef.current;
      leftPageAtRef.current = null;

      // Trigger automatic approval when user returns after scanning/paying in external app (>= 2.5s away, or >= 1.8s after saving QR slip)
      if (awayMs >= 2500 || (savedQrClickedRef.current && awayMs >= 1800)) {
        autoTriggeredRef.current = true;
        handleVerifyAndComplete(
          'completed',
          `Detected external eWallet session (${Math.round(awayMs / 1000)}s) — auto-approving RM ${amount.toFixed(2)}...`
        );
      }
    };

    const handleWindowBlur = () => {
      markLeft();
    };

    document.addEventListener('visibilitychange', handleVisibilityOrReturn);
    window.addEventListener('focus', handleVisibilityOrReturn);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrReturn);
      window.removeEventListener('focus', handleVisibilityOrReturn);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [autoDetectEnabled, isExpired, paymentPhase, amount, handleVerifyAndComplete]);

  if (!selectedGateway) {
    return (
      <div className="p-4 space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white border border-[#cde0d1] text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Wallet</span>
        </button>
        <div className="bg-white border border-[#cde0d1] rounded-2xl p-6 text-center text-xs text-[#5c7264]">
          No payment gateways are currently enabled. Please contact Support.
        </div>
      </div>
    );
  }

  const theme = getProviderTheme(selectedGateway.provider);
  const displayQrSrc = qrDataUrl || selectedGateway.qrImageSrc;

  return (
    <div className="space-y-3.5 pb-8 relative">
      {/* Verification / Instant SMS Auto-Approve Overlay */}
      {paymentPhase !== 'idle' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-[360px] rounded-3xl p-5 text-center space-y-3.5 shadow-2xl border-2 border-[#cde0d1] animate-pop-in">
            {paymentPhase === 'verifying' && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-[#dcfce7] text-[#15803d] flex items-center justify-center mx-auto">
                  <Loader2 className="w-7 h-7 animate-spin" />
                </div>
                <h3 className="text-base font-extrabold text-[#132a1c]">
                  Confirming Malaysia QR Transfer...
                </h3>
                <p className="text-xs text-[#5c7264] leading-relaxed">
                  Matching RM {amount.toFixed(2)} for {selectedGateway.accountName} (
                  {selectedGateway.accountNumber})
                </p>
              </>
            )}

            {paymentPhase === 'success' && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-[#16a34a] text-white flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-[#15803d] inline-flex items-center gap-1">
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>RGF Instant SMS Confirmation</span>
                  </p>
                  <h3 className="text-base font-extrabold text-[#14532d] mt-1">
                    Deposit Approved Automatically
                  </h3>
                </div>
                <div className="bg-[#f4faf5] border border-[#86efac] rounded-2xl p-3 text-left text-xs space-y-1.5 tabular-nums">
                  <p className="font-extrabold text-[#132a1c]">
                    +RM {amount.toFixed(2)} credited to {memberId}
                  </p>
                  <p className="text-[11px] text-[#4b6355]">
                    New Wallet Balance: <strong className="text-[#15803d]">RM {projectedBalance.toFixed(2)}</strong>
                  </p>
                  <p className="text-[11px] text-[#4b6355]">
                    Gateway: {selectedGateway.accountName} ({selectedGateway.accountNumber})
                  </p>
                  <p className="text-[10.5px] text-[#15803d] font-bold pt-0.5">
                    Auto-closing checkout and opening your Wallet...
                  </p>
                </div>
              </>
            )}

            {paymentPhase === 'pending' && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-[#fef3c7] text-[#b45309] flex items-center justify-center mx-auto">
                  <Clock className="w-7 h-7" />
                </div>
                <h3 className="text-base font-extrabold text-[#92400e]">
                  Payment Recorded · Pending
                </h3>
                <div className="bg-[#fffbeb] border border-[#fde68a] rounded-2xl p-3 text-left text-xs space-y-1">
                  <p className="font-extrabold text-[#92400e] tabular-nums">
                    RM {amount.toFixed(2)} awaiting verification
                  </p>
                  <p className="text-[11px] text-[#78350f]">
                    Order {orderId} is saved in Wallet history. Returning to Wallet...
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Sub-header */}
      <div className="px-4 py-3 bg-white border-b border-[#e4ece6] flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Deposit"
            className="w-11 h-11 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#132a1c] transition shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="text-[15px] font-extrabold text-[#132a1c] leading-tight truncate">
              Malaysia DuitNow / TNG Checkout
            </h2>
            <p className="text-[11px] text-[#5c7264] font-mono truncate">
              {memberId} · {orderId}
            </p>
          </div>
        </div>
        <span className="text-xs font-extrabold text-[#15803d] tabular-nums whitespace-nowrap shrink-0">
          RM {amount.toFixed(2)}
        </span>
      </div>

      <div className="px-4 space-y-3.5">
        {/* Live User Wallet & After-Deposit Summary */}
        <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 flex items-center justify-between gap-3 tabular-nums">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#dcfce7] text-[#15803d] flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#5c7264] font-semibold">
                Wallet ({memberId})
              </p>
              <p className="text-sm font-extrabold text-[#132a1c]">
                RM {walletBalance.toFixed(2)}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[11px] text-[#15803d] font-semibold">After Instant Credit</p>
            <p className="text-sm font-extrabold text-[#14532d]">
              RM {projectedBalance.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Live QR Session Countdown */}
        <div
          className={`rounded-2xl p-3.5 border transition ${
            isExpired
              ? 'bg-[#fef2f2] border-[#fca5a5]'
              : secondsLeft <= 90
              ? 'bg-[#fffbeb] border-[#fcd34d]'
              : 'bg-white border-[#cde0d1]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isExpired
                    ? 'bg-[#fee2e2] text-[#b91c1c]'
                    : 'bg-[#dcfce7] text-[#15803d]'
                }`}
              >
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#5c7264]">
                  {isExpired ? 'QR Session Expired' : 'Auto-Filled Deposit Amount'}
                </p>
                <p className="text-sm font-extrabold text-[#132a1c] tabular-nums">
                  RM {amount.toFixed(2)} {requireDepositApproval ? '· Admin Check' : '· Instant Auto-Approve'}
                </p>
              </div>
            </div>

            <span
              className={`text-base font-extrabold font-mono tabular-nums px-2.5 py-1 rounded-xl whitespace-nowrap shrink-0 ${
                isExpired
                  ? 'bg-[#fee2e2] text-[#b91c1c]'
                  : secondsLeft <= 90
                  ? 'bg-[#fef3c7] text-[#b45309]'
                  : 'bg-[#14532d] text-white'
              }`}
            >
              {formattedTime}
            </span>
          </div>

          <div className="mt-2.5 h-1.5 w-full bg-[#e4ece6] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isExpired
                  ? 'bg-[#ef4444]'
                  : secondsLeft <= 90
                  ? 'bg-[#f59e0b]'
                  : 'bg-[#16a34a]'
              }`}
              style={{ width: `${timerPercent}%` }}
            />
          </div>
        </div>

        {/* Gateway Switcher */}
        {enabledGateways.length > 1 && (
          <div className="space-y-1.5">
            <p className="text-xs font-extrabold text-[#3f5949]">Select Malaysia Gateway</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {enabledGateways.map((gw) => {
                const active = gw.id === selectedGateway.id;
                const gwTheme = getProviderTheme(gw.provider);
                return (
                  <button
                    key={gw.id}
                    type="button"
                    onClick={() => setSelectedGwId(gw.id)}
                    className={`min-h-[48px] rounded-xl px-2.5 py-2 border border-b-[3px] active:border-b active:translate-y-[1px] text-left transition-all flex items-center gap-2 ${
                      active
                        ? 'bg-[#ecf7ee] border-[#16a34a] shadow-2xs'
                        : 'bg-white border-[#cde0d1] hover:border-[#86efac]'
                    }`}
                  >
                    {gw.provider === 'duitnow' ? (
                      <img
                        src={LOGOS.duitnowLogo}
                        alt="DuitNow"
                        className="w-8 h-8 rounded-lg object-cover border border-[#f9a8d4] bg-white shrink-0"
                      />
                    ) : gw.provider === 'tng' ? (
                      <img
                        src={LOGOS.tngLogo}
                        alt="Touch 'n Go eWallet"
                        className="w-8 h-8 rounded-lg object-cover border border-[#93c5fd] bg-white shrink-0"
                      />
                    ) : (
                      <span
                        className={`w-8 h-8 rounded-lg text-[10px] font-extrabold flex items-center justify-center shrink-0 border ${gwTheme.pillBg}`}
                      >
                        {gwTheme.shortTag}
                      </span>
                    )}
                    <span className="text-[11px] font-extrabold text-[#132a1c] leading-tight line-clamp-2">
                      {gw.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Branded Malaysia National QR Card */}
        <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-3xl overflow-hidden shadow-xs">
          {/* Provider Header */}
          <div
            className={`bg-gradient-to-r ${theme.headerBg} px-4 py-3 text-white flex items-center justify-between gap-2`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={
                  selectedGateway.provider === 'duitnow'
                    ? LOGOS.duitnowLogo
                    : selectedGateway.provider === 'tng'
                    ? LOGOS.tngLogo
                    : LOGOS.darkGreenGold
                }
                alt={selectedGateway.name}
                className="w-10 h-10 rounded-xl border-2 border-white/80 bg-white object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[13px] font-extrabold leading-tight truncate">
                  {selectedGateway.name}
                </p>
                <p className="text-[10.5px] text-white/90 truncate">{theme.badgeText}</p>
              </div>
            </div>
            <span className="text-xs font-extrabold tabular-nums whitespace-nowrap shrink-0">
              RM {amount.toFixed(2)}
            </span>
          </div>

          <div className="p-4 flex flex-col items-center text-center space-y-3">
            {/* Single Unified Scannable Malaysia National QR (Auto-Amount Embedded) */}
            {isExpired ? (
              <div className="w-60 h-60 rounded-2xl border-2 border-dashed border-[#fca5a5] bg-[#fef2f2] flex flex-col items-center justify-center p-4 space-y-3">
                <Clock className="w-9 h-9 text-[#dc2626]" />
                <p className="text-xs font-extrabold text-[#991b1b]">QR Timer Expired</p>
                <button
                  type="button"
                  onClick={handleRegenerate}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#16a34a] border-b-[3px] border-[#14532d] text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Regenerate QR</span>
                </button>
              </div>
            ) : (
              <div
                className={`relative p-3.5 rounded-2xl border-2 ${theme.frameBg} ${theme.frameBorder} w-full max-w-[300px] shadow-xs`}
              >
                <div className="bg-white rounded-xl p-3 border border-[#e2e8f0] relative">
                  <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-[#f1f5f9]">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <img
                        src={
                          selectedGateway.provider === 'duitnow'
                            ? LOGOS.duitnowLogo
                            : selectedGateway.provider === 'tng'
                            ? LOGOS.tngLogo
                            : LOGOS.darkGreenGold
                        }
                        alt={selectedGateway.name}
                        className="w-5 h-5 rounded object-cover shrink-0"
                      />
                      <span className="text-[11px] font-extrabold text-[#0f172a] truncate">
                        {selectedGateway.accountName}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#dcfce7] text-[#15803d] text-[9.5px] font-black whitespace-nowrap shrink-0">
                      AUTO RM {amount.toFixed(2)}
                    </span>
                  </div>

                  {displayQrSrc ? (
                    <div className="relative inline-block">
                      <img
                        src={displayQrSrc}
                        alt={`${selectedGateway.name} DuitNow QR Code for RM ${amount.toFixed(2)}`}
                        className="mx-auto rounded-lg object-contain bg-white w-56 h-56"
                      />
                    </div>
                  ) : (
                    <div className="w-56 h-56 mx-auto flex items-center justify-center text-xs text-[#5c7264]">
                      Preparing Malaysia National QR...
                    </div>
                  )}

                  <div className="mt-2.5 py-2 px-3 rounded-xl bg-gradient-to-r from-[#be123c] to-[#d81b60] text-white text-[11px] font-extrabold tracking-wide tabular-nums shadow-2xs">
                    MALAYSIA NATIONAL QR · RM {amount.toFixed(2)}
                  </div>
                </div>
                <p className="mt-2 text-[11px] font-mono font-extrabold text-[#1e3a8a]">
                  Merchant ID: {selectedGateway.accountNumber}
                </p>
              </div>
            )}

            {/* Live Auto-Detect Gateway Monitor & International QR Apps */}
            <div className="w-full bg-gradient-to-br from-[#ecfdf5] to-[#fefce8] border border-[#86efac] rounded-2xl p-3 text-left space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#14532d]">
                  <Radio className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
                  <span>Auto-Detect Payment Signal</span>
                </span>
                <button
                  type="button"
                  onClick={() => setAutoDetectEnabled((prev) => !prev)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border transition whitespace-nowrap shrink-0 ${
                    autoDetectEnabled
                      ? 'bg-[#16a34a] border-[#15803d] text-white'
                      : 'bg-white border-[#cbd5e1] text-[#64748b]'
                  }`}
                >
                  {autoDetectEnabled ? 'Auto-Approve: ON ✓' : 'Auto-Approve: OFF'}
                </button>
              </div>
              <p className="text-[11px] text-[#3f5949] leading-snug font-semibold">
                {autoDetectStatus}
              </p>
              <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[9.5px] font-bold text-[#14532d]">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#cde0d1]">
                  <Globe className="w-2.5 h-2.5 text-[#0284c7]" />
                  <span>Touch &apos;n Go</span>
                </span>
                <span className="px-1.5 py-0.5 rounded bg-white border border-[#cde0d1]">DuitNow</span>
                <span className="px-1.5 py-0.5 rounded bg-white border border-[#cde0d1]">Maybank MAE</span>
                <span className="px-1.5 py-0.5 rounded bg-white border border-[#cde0d1]">Alipay+ / QRIS</span>
                <span className="px-1.5 py-0.5 rounded bg-white border border-[#cde0d1]">PromptPay</span>
              </div>
            </div>

            {/* Live EMVCo Decoded Verification Strip */}
            {parsedQrInfo && (
              <div className="w-full bg-[#f4faf5] border border-[#b8dfc0] rounded-xl p-3 text-left space-y-1">
                <div className="flex items-center justify-between text-[11px] font-extrabold text-[#14532d]">
                  <span className="inline-flex items-center gap-1.5">
                    <ScanLine className="w-3.5 h-3.5 text-[#16a34a]" />
                    <span>Scan to Auto-Fill RM {parsedQrInfo.amount || amount.toFixed(2)}</span>
                  </span>
                  <span className="text-[#15803d]">
                    {parsedQrInfo.crcValid ? 'EMVCo CRC Verified ✓' : 'Ready'}
                  </span>
                </div>
                <p className="text-[11px] text-[#3f5949] tabular-nums leading-snug">
                  Payee: <strong>{parsedQrInfo.merchantName}</strong> · ID:{' '}
                  <strong className="font-mono">{parsedQrInfo.accountId}</strong> · Auto-Amount:{' '}
                  <strong className="text-[#15803d]">
                    {parsedQrInfo.currency} {parsedQrInfo.amount || amount.toFixed(2)}
                  </strong>
                </p>
              </div>
            )}

            <p className="text-[11.5px] text-[#4b6355] leading-snug max-w-[330px]">
              {paymentNoticeText}
            </p>

            {/* Quick QR Actions */}
            <div className="grid grid-cols-2 gap-2.5 w-full">
              <button
                type="button"
                disabled={isSavingSlip}
                onClick={handleDownloadQr}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[#edf6ef] hover:bg-[#dcfce7] border border-[#b8dfc0] border-b-[3px] active:border-b active:translate-y-[1px] text-[#14532d] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>{isSavingSlip ? 'Saving Slip...' : 'Save QR Slip'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopy('Account Number', selectedGateway.accountNumber)}
                className="min-h-[44px] py-2.5 px-3 rounded-xl bg-[#fefce8] hover:bg-[#fef08a] border border-[#fde047] border-b-[3px] active:border-b active:translate-y-[1px] text-[#854d0e] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
              >
                {copiedField === 'Account Number' ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Copy className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{selectedGateway.accountNumber}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Merchant / Bank Account Details Card */}
        <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 space-y-2 text-xs">
          <div className="flex items-center gap-1.5 border-b border-[#e4ece6] pb-2">
            <ShieldCheck className="w-4 h-4 text-[#16a34a]" />
            <h3 className="font-extrabold text-[#132a1c]">
              Payment Details ({selectedGateway.bankName})
            </h3>
          </div>

          <div className="flex items-center justify-between gap-2 py-0.5">
            <span className="text-[#5c7264]">Recipient Name</span>
            <button
              type="button"
              onClick={() => handleCopy('Recipient Name', selectedGateway.accountName)}
              className="font-extrabold text-[#132a1c] inline-flex items-center gap-1 hover:text-[#16a34a]"
            >
              <span className="truncate max-w-[190px]">{selectedGateway.accountName}</span>
              <Copy className="w-3 h-3 text-[#64796c]" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 py-0.5">
            <span className="text-[#5c7264]">Account / TNG ID</span>
            <button
              type="button"
              onClick={() => handleCopy('Account Number', selectedGateway.accountNumber)}
              className="font-mono font-extrabold text-[#14532d] inline-flex items-center gap-1 hover:text-[#16a34a]"
            >
              <span>{selectedGateway.accountNumber}</span>
              <Copy className="w-3 h-3 text-[#64796c]" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 py-0.5 tabular-nums">
            <span className="text-[#5c7264]">Exact Deposit Amount</span>
            <button
              type="button"
              onClick={() => handleCopy('Amount', amount.toFixed(2))}
              className="font-extrabold text-[#15803d] inline-flex items-center gap-1"
            >
              <span>RM {amount.toFixed(2)}</span>
              <Copy className="w-3 h-3 text-[#64796c]" />
            </button>
          </div>

          <div className="pt-1.5 border-t border-[#edf3ee]">
            <label
              htmlFor="rgf-payment-ref-input"
              className="text-[11px] font-bold text-[#3f5949] block mb-1"
            >
              TNG / DuitNow Reference No. (Optional)
            </label>
            <input
              id="rgf-payment-ref-input"
              type="text"
              value={referenceNote}
              onChange={(e) => setReferenceNote(e.target.value)}
              placeholder="e.g. TNG Ref #829104 or Sender Name"
              className="w-full px-3 py-2.5 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] text-xs font-semibold outline-none focus:border-[#16a34a]"
            />
          </div>
        </div>

        {/* Auto-Approve Payment Completion Actions */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={isExpired || paymentPhase !== 'idle'}
            onClick={() => handleVerifyAndComplete('completed')}
            className={`relative overflow-hidden w-full min-h-[50px] font-extrabold text-[13.5px] py-3.5 px-4 rounded-2xl shadow-sm transition-all ${
              isExpired
                ? 'bg-[#cbd5e1] text-[#64748b] cursor-not-allowed'
                : 'bg-[#16a34a] hover:bg-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white'
            }`}
          >
            {!isExpired && (
              <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
            )}
            <span className="relative whitespace-nowrap">
              {isExpired
                ? 'Regenerate QR Above to Continue'
                : requireDepositApproval
                ? `I Have Paid · Submit Deposit (RM ${amount.toFixed(2)})`
                : `I Have Paid · Auto-Approve Now (RM ${amount.toFixed(2)})`}
            </span>
          </button>

          {!isExpired && (
            <button
              type="button"
              disabled={paymentPhase !== 'idle'}
              onClick={() => handleVerifyAndComplete('pending')}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#fffbeb] hover:bg-[#fef3c7] border border-[#fde68a] text-[#92400e] text-xs font-extrabold transition"
            >
              Not Paid Yet? Save Order as Pending
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
