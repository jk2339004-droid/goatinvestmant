import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Copy,
  Download,
  RefreshCw,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { GatewayProvider, LOGOS, PaymentGateway } from '../types/rgf';
import {
  buildDynamicDuitNowPayload,
  isEmvCoPayload,
  renderQrCodeDataUrl
} from '../utils/duitnowQr';

interface PaymentProcessPageProps {
  orderId: string;
  amount: number;
  gateways: PaymentGateway[];
  initialGatewayId: string;
  countdownSeconds: number;
  paymentNoticeText: string;
  onBack: () => void;
  onSubmitPayment: (gateway: PaymentGateway, referenceNote: string) => void;
  showToast: (msg: string) => void;
}

function getProviderTheme(provider: GatewayProvider) {
  switch (provider) {
    case 'duitnow':
      return {
        headerBg: 'from-[#d81b60] via-[#ed2e67] to-[#b9104b]',
        badgeText: 'DuitNow QR · National QR MY',
        pillBg: 'bg-[#fdf2f8] border-[#f9a8d4] text-[#9d174d]',
        accentHex: '#db2777',
        shortTag: 'DN'
      };
    case 'tng':
      return {
        headerBg: 'from-[#004596] via-[#005abe] to-[#003678]',
        badgeText: "Touch 'n Go eWallet",
        pillBg: 'bg-[#eff6ff] border-[#93c5fd] text-[#1e40af]',
        accentHex: '#005abe',
        shortTag: 'TNG'
      };
    case 'maybank':
      return {
        headerBg: 'from-[#d97706] via-[#f59e0b] to-[#b45309]',
        badgeText: 'Maybank MAE / Bank Transfer',
        pillBg: 'bg-[#fefce8] border-[#fde047] text-[#854d0e]',
        accentHex: '#d97706',
        shortTag: 'MAE'
      };
    case 'boost':
      return {
        headerBg: 'from-[#dc2626] via-[#e11d48] to-[#9f1239]',
        badgeText: 'Boost / GrabPay QR',
        pillBg: 'bg-[#fff1f2] border-[#fda4af] text-[#9f1239]',
        accentHex: '#e11d48',
        shortTag: 'BST'
      };
    default:
      return {
        headerBg: 'from-[#14532d] via-[#16a34a] to-[#0f3f22]',
        badgeText: 'Malaysia Bank / eWallet',
        pillBg: 'bg-[#ecfdf5] border-[#86efac] text-[#14532d]',
        accentHex: '#16a34a',
        shortTag: 'MY'
      };
  }
}

export const PaymentProcessPage: React.FC<PaymentProcessPageProps> = ({
  orderId,
  amount,
  gateways,
  initialGatewayId,
  countdownSeconds,
  paymentNoticeText,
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

  const selectedGateway =
    enabledGateways.find((g) => g.id === selectedGwId) || enabledGateways[0] || gateways[0];

  const totalDuration = Math.max(60, countdownSeconds || 600);
  const isExpired = secondsLeft <= 0;

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft]);

  useEffect(() => {
    let cancelled = false;
    if (!selectedGateway) return;

    const hasCustomUploadedImage = Boolean(selectedGateway.qrImageSrc?.trim());
    const hasEmvPayload = isEmvCoPayload(selectedGateway.duitnowPayload || '');
    const shouldRenderDynamicMatrix =
      !hasCustomUploadedImage || selectedGateway.preferDynamicAmountQr || hasEmvPayload;

    if (!shouldRenderDynamicMatrix && hasCustomUploadedImage) {
      setQrDataUrl(selectedGateway.qrImageSrc);
      setGeneratedPayload('');
      return;
    }

    const payload = buildDynamicDuitNowPayload(selectedGateway, amount, orderId);
    setGeneratedPayload(payload);

    renderQrCodeDataUrl(payload, selectedGateway.provider)
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (!cancelled && hasCustomUploadedImage) {
          setQrDataUrl(selectedGateway.qrImageSrc);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedGateway, amount, orderId]);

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

  const handleDownloadQr = () => {
    const src = qrDataUrl || selectedGateway?.qrImageSrc;
    if (!src) {
      showToast('QR code is still preparing.');
      return;
    }
    const a = document.createElement('a');
    a.href = src;
    a.download = `RGF-${selectedGateway?.provider || 'duitnow'}-RM${amount.toFixed(2)}.png`;
    a.click();
    showToast('QR image saved! Import in Touch n Go / MAE / Bank App.');
  };

  const handleRegenerate = () => {
    setSecondsLeft(totalDuration);
    showToast('New QR payment countdown started.');
  };

  if (!selectedGateway) {
    return (
      <div className="p-4 space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="px-3.5 py-2 rounded-xl bg-white border border-[#cde0d1] text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Wallet</span>
        </button>
        <div className="bg-white border border-[#cde0d1] rounded-2xl p-6 text-center text-xs text-[#5c7264]">
          No payment gateways are currently enabled. Please contact Admin.
        </div>
      </div>
    );
  }

  const theme = getProviderTheme(selectedGateway.provider);
  const displayQrSrc = qrDataUrl || selectedGateway.qrImageSrc;
  const isDynamicAutoAmount =
    Boolean(generatedPayload) &&
    (selectedGateway.preferDynamicAmountQr || !selectedGateway.qrImageSrc);

  return (
    <div className="space-y-3.5 pb-8">
      {/* Sub-header */}
      <div className="px-4 py-3 bg-white border-b border-[#e4ece6] flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Wallet"
            className="w-9 h-9 rounded-full hover:bg-[#edf4ee] flex items-center justify-center text-[#132a1c] transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-[15px] font-extrabold text-[#132a1c] leading-tight">
              Malaysia Payment Checkout
            </h2>
            <p className="text-[10.5px] text-[#5c7264] font-mono">Order: {orderId}</p>
          </div>
        </div>
        <span className="text-[10.5px] font-extrabold text-[#15803d] bg-[#dcfce7] border border-[#86efac] px-2.5 py-1 rounded-lg tabular-nums">
          RM {amount.toFixed(2)}
        </span>
      </div>

      <div className="px-4 space-y-3.5">
        {/* Live QR Countdown Timer Card */}
        <div
          className={`rounded-2xl p-3.5 border border-b-[3px] shadow-xs transition ${
            isExpired
              ? 'bg-[#fef2f2] border-[#fca5a5]'
              : secondsLeft <= 90
              ? 'bg-[#fffbeb] border-[#fcd34d]'
              : 'bg-white border-[#cde0d1]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center border-b-2 ${
                  isExpired
                    ? 'bg-[#fee2e2] border-[#fca5a5] text-[#b91c1c]'
                    : 'bg-[#dcfce7] border-[#86efac] text-[#15803d]'
                }`}
              >
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#5c7264]">
                  {isExpired ? 'Payment QR Session Expired' : 'QR Payment Valid For'}
                </p>
                <p className="text-[13px] font-extrabold text-[#132a1c] tabular-nums">
                  Pay Exact: <span className="text-[#15803d]">RM {amount.toFixed(2)}</span>
                </p>
              </div>
            </div>

            <div className="text-right">
              <span
                className={`text-lg font-extrabold font-mono tabular-nums px-2.5 py-1 rounded-xl border ${
                  isExpired
                    ? 'bg-[#fee2e2] border-[#fca5a5] text-[#b91c1c]'
                    : secondsLeft <= 90
                    ? 'bg-[#fef3c7] border-[#f59e0b] text-[#b45309] animate-pulse'
                    : 'bg-[#14532d] border-[#052e16] text-white'
                }`}
              >
                {formattedTime}
              </span>
            </div>
          </div>

          <div className="mt-2.5 h-2 w-full bg-[#e4ece6] rounded-full overflow-hidden">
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

        {/* Gateway Switcher Pills */}
        {enabledGateways.length > 1 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold text-[#3f5949]">
              Select Malaysia Wallet / Bank Gateway
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {enabledGateways.map((gw) => {
                const active = gw.id === selectedGateway.id;
                const gwTheme = getProviderTheme(gw.provider);
                return (
                  <button
                    key={gw.id}
                    type="button"
                    onClick={() => setSelectedGwId(gw.id)}
                    className={`rounded-xl px-2.5 py-2 border border-b-[3px] active:border-b active:translate-y-[1px] text-left transition-all flex items-center gap-2 ${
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

        {/* Main 2D Branded QR Code Card */}
        <div className="bg-white border border-[#cde0d1] border-b-[4px] rounded-3xl overflow-hidden shadow-sm">
          {/* Provider Header */}
          <div className={`bg-gradient-to-r ${theme.headerBg} px-4 py-3 text-white flex items-center justify-between gap-2`}>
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
                className="w-10 h-10 rounded-xl border-2 border-white/80 bg-white object-cover shrink-0 shadow-xs"
              />
              <div className="min-w-0">
                <p className="text-[13px] font-extrabold leading-tight truncate">
                  {selectedGateway.name}
                </p>
                <p className="text-[10px] text-white/90 truncate">{theme.badgeText}</p>
              </div>
            </div>
            <span className="bg-white/20 backdrop-blur-xs border border-white/30 px-2.5 py-1 rounded-lg text-[10px] font-extrabold shrink-0">
              MYR QR
            </span>
          </div>

          <div className="p-4 flex flex-col items-center text-center space-y-3">
            {/* Auto-Amount Badge */}
            <div className="inline-flex items-center gap-1.5 bg-[#dcfce7] border border-[#86efac] text-[#14532d] px-3 py-1 rounded-full text-[11px] font-extrabold">
              <Sparkles className="w-3.5 h-3.5 text-[#16a34a]" />
              <span>
                {isDynamicAutoAmount
                  ? `Auto-Amount RM ${amount.toFixed(2)} Embedded in QR`
                  : `Transfer Exact RM ${amount.toFixed(2)}`}
              </span>
            </div>

            {/* QR Frame */}
            {isExpired ? (
              <div className="w-56 h-56 rounded-2xl border-2 border-dashed border-[#fca5a5] bg-[#fef2f2] flex flex-col items-center justify-center p-4 space-y-3">
                <Clock className="w-9 h-9 text-[#dc2626]" />
                <p className="text-xs font-extrabold text-[#991b1b]">
                  QR Timer Expired
                </p>
                <button
                  type="button"
                  onClick={handleRegenerate}
                  className="px-4 py-2 rounded-xl bg-[#16a34a] border-b-[3px] border-[#14532d] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Regenerate QR</span>
                </button>
              </div>
            ) : (
              <div className="relative p-3 bg-white rounded-2xl border-2 border-[#cde0d1] shadow-inner">
                {displayQrSrc ? (
                  <img
                    src={displayQrSrc}
                    alt={`${selectedGateway.name} QR Code`}
                    className="w-56 h-56 object-contain rounded-lg"
                  />
                ) : (
                  <div className="w-56 h-56 flex items-center justify-center text-xs text-[#5c7264]">
                    Generating DuitNow QR...
                  </div>
                )}

                {/* Small centered corner badge */}
                <div className="mt-1.5 text-[10.5px] font-extrabold text-[#3f5949] tabular-nums">
                  {selectedGateway.accountName} · RM {amount.toFixed(2)}
                </div>
              </div>
            )}

            <p className="text-[11px] text-[#5c7264] leading-snug max-w-[330px]">
              {paymentNoticeText}
            </p>

            {/* Quick QR Actions */}
            <div className="grid grid-cols-2 gap-2.5 w-full">
              <button
                type="button"
                onClick={handleDownloadQr}
                className="py-2.5 px-3 rounded-xl bg-[#edf6ef] hover:bg-[#dcfce7] border border-[#b8dfc0] border-b-[3px] active:border-b active:translate-y-[1px] text-[#14532d] text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save QR Photo</span>
              </button>
              <button
                type="button"
                onClick={() => handleCopy('Account / DuitNow ID', selectedGateway.accountNumber)}
                className="py-2.5 px-3 rounded-xl bg-[#fefce8] hover:bg-[#fef08a] border border-[#fde047] border-b-[3px] active:border-b active:translate-y-[1px] text-[#854d0e] text-[11.5px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-all"
              >
                {copiedField === 'Account / DuitNow ID' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>Copy Account No.</span>
              </button>
            </div>
          </div>
        </div>

        {/* Merchant / Bank Account Details Card */}
        <div className="bg-white border border-[#cde0d1] border-b-[3px] rounded-2xl p-3.5 space-y-2 text-xs">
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
            <span className="text-[#5c7264]">Account / DuitNow ID</span>
            <button
              type="button"
              onClick={() => handleCopy('Account / DuitNow ID', selectedGateway.accountNumber)}
              className="font-mono font-extrabold text-[#14532d] inline-flex items-center gap-1 hover:text-[#16a34a]"
            >
              <span>{selectedGateway.accountNumber}</span>
              <Copy className="w-3 h-3 text-[#64796c]" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 py-0.5 tabular-nums">
            <span className="text-[#5c7264]">Exact Amount</span>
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
            <label className="text-[11px] font-bold text-[#3f5949] block mb-1">
              Payment Reference / Last 4 Digits (Optional)
            </label>
            <input
              type="text"
              value={referenceNote}
              onChange={(e) => setReferenceNote(e.target.value)}
              placeholder="e.g. TNG Ref #829104 or Sender Name"
              className="w-full px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7f9f5] text-xs font-semibold outline-none focus:border-[#16a34a]"
            />
          </div>
        </div>

        {/* Confirm Paid CTA */}
        <button
          type="button"
          disabled={isExpired}
          onClick={() => onSubmitPayment(selectedGateway, referenceNote)}
          className={`relative overflow-hidden w-full font-extrabold text-[13.5px] py-3.5 rounded-2xl shadow-sm transition-all ${
            isExpired
              ? 'bg-[#cbd5e1] text-[#64748b] cursor-not-allowed'
              : 'bg-[#16a34a] hover:bg-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white'
          }`}
        >
          {!isExpired && (
            <span className="absolute inset-y-0 w-12 bg-white/25 animate-shine-sweep pointer-events-none" />
          )}
          <span className="relative">
            {isExpired
              ? 'Regenerate QR Above to Continue'
              : `I Have Paid · Submit Deposit (RM ${amount.toFixed(2)})`}
          </span>
        </button>
      </div>
    </div>
  );
};
