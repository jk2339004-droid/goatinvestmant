import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileImage,
  Globe,
  Loader2,
  Radio,
  RefreshCw,
  ScanLine,
  ShieldAlert,
  Smartphone,
  Upload,
  Wallet,
  XCircle
} from 'lucide-react';
import {
  DepositWithdrawRequest,
  GatewayProvider,
  LOGOS,
  PaymentGateway
} from '../types/rgf';
import {
  buildDynamicDuitNowPayload,
  compressReceiptImage,
  decodeQrFromUrl,
  isEmvCoPayload,
  parseDuitNowSummary,
  renderBrandedDuitNowSlipDataUrl,
  renderQrCodeDataUrl
} from '../utils/duitnowQr';
import {
  cancelServerOrder,
  claimServerOrderPaid,
  createServerMerchantOrder,
  fetchServerOrder,
  ServerMerchantOrder
} from '../utils/merchantApi';
import { safeExternalUrl } from '../utils/safeRuntime';
import { isSafeExternalHttpsUrl } from '../utils/banks';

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
  requests: DepositWithdrawRequest[];
  onBack: () => void;
  onFinishOrder: (destination: 'profile' | 'deposit') => void;
  onSubmitPayment: (
    gateway: PaymentGateway,
    referenceNote: string,
    mode: 'completed' | 'pending',
    receiptImage?: string
  ) => string | null;
  onServerOrderPaid?: (order: ServerMerchantOrder) => void;
  showToast: (msg: string) => void;
}

function resolveDefaultProviderLogo(provider: GatewayProvider): string {
  if (provider === 'duitnow') return LOGOS.duitnowLogo;
  if (provider === 'tng') return LOGOS.tngLogo;
  return LOGOS.darkGreenGold;
}

function resolveGatewayLogo(gw: PaymentGateway): string {
  const raw = (gw.logoSrc || '').trim();
  if (raw) {
    if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(raw)) {
      return raw;
    }
    const safeUrl = safeExternalUrl(raw);
    if (safeUrl) return safeUrl;
  }
  return resolveDefaultProviderLogo(gw.provider);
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
  requests,
  onBack,
  onFinishOrder,
  onSubmitPayment,
  onServerOrderPaid,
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
  const [receiptImage, setReceiptImage] = useState<string>('');
  const [receiptUploading, setReceiptUploading] = useState<boolean>(false);
  const [showOptionalProof, setShowOptionalProof] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [paymentPhase, setPaymentPhase] = useState<
    'idle' | 'verifying' | 'tracking' | 'success' | 'rejected' | 'expired'
  >('idle');
  const [trackedRequestId, setTrackedRequestId] = useState<string | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState<boolean>(false);
  const [serverLive, setServerLive] = useState<boolean>(false);
  const [serverOrder, setServerOrder] = useState<ServerMerchantOrder | null>(null);
  const [lastCheckedLabel, setLastCheckedLabel] = useState<string>('Connecting to merchant server...');
  const [trackerStatusText, setTrackerStatusText] = useState<string>(
    'Scan this dynamic QR in Touch n Go / DuitNow / MAE — exact RM amount auto-fills inside your app.'
  );
  const [isSavingSlip, setIsSavingSlip] = useState<boolean>(false);

  const leftPageAtRef = useRef<number | null>(null);
  const receiptInputRef = useRef<HTMLInputElement | null>(null);
  const paidHandledRef = useRef<boolean>(false);

  const selectedGateway =
    enabledGateways.find((g) => g.id === selectedGwId) || enabledGateways[0] || gateways[0];

  const totalDuration = Math.max(60, countdownSeconds || 600);
  const isExpired = secondsLeft <= 0 || paymentPhase === 'expired';
  const projectedBalance = Number((walletBalance + amount).toFixed(2));

  // Strict countdown timer — single stable interval, automatically closes order at 00:00 if unpaid
  useEffect(() => {
    if (paymentPhase !== 'idle') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setPaymentPhase('expired');
          setTrackerStatusText(
            'Order closed: payment timer expired without verified transfer. Wallet unchanged.'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paymentPhase]);

  // Build authentic EMVCo Dynamic QR (Tag 01=12, Tag 54=exact RM amount, valid CRC16)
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

  // Passive return-hint listener ONLY (NEVER auto-credits wallet on tab switch!)
  useEffect(() => {
    if (paymentPhase !== 'idle' || isExpired) return;
    const onHide = () => {
      if (document.hidden && !leftPageAtRef.current) {
        leftPageAtRef.current = Date.now();
      }
    };
    const onShow = () => {
      if (document.hidden || !leftPageAtRef.current) return;
      const awaySec = Math.round((Date.now() - leftPageAtRef.current) / 1000);
      leftPageAtRef.current = null;
      if (awaySec >= 2) {
        setTrackerStatusText(
          'Welcome back from your eWallet app. If payment succeeded, tap "I Have Paid" below to register & track confirmation.'
        );
        setLastCheckedLabel(`Checked ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`);
      }
    };
    document.addEventListener('visibilitychange', onHide);
    document.addEventListener('visibilitychange', onShow);
    window.addEventListener('focus', onShow);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      document.removeEventListener('visibilitychange', onShow);
      window.removeEventListener('focus', onShow);
    };
  }, [paymentPhase, isExpired]);

  // Live Auto-Balance Tracker: watches requests state for settlement of trackedRequestId / orderId
  const matchedTrackedRequest = useMemo(
    () =>
      requests.find(
        (r) =>
          (trackedRequestId && r.id === trackedRequestId) ||
          (r.orderId && r.orderId === orderId && r.type === 'deposit')
      ) || null,
    [requests, trackedRequestId, orderId]
  );

  const applyServerOrderState = useCallback(
    (order: ServerMerchantOrder) => {
      setServerOrder(order);
      if (order.status === 'created' && typeof order.remainingSeconds === 'number') {
        setSecondsLeft(order.remainingSeconds);
      }

      if (order.status === 'paid') {
        setLastCheckedLabel(
          order.approvalSource === 'webhook'
            ? 'Confirmed via Gateway Webhook'
            : 'Confirmed · Paid'
        );
        if (!paidHandledRef.current) {
          paidHandledRef.current = true;
          onServerOrderPaid?.(order);
        }
        setPaymentPhase('success');
        return;
      }

      if (order.status === 'pending') {
        setPaymentPhase((prev) => (prev === 'idle' || prev === 'verifying' ? 'tracking' : prev));
        setLastCheckedLabel('Pending · Awaiting Server Confirmation');
        return;
      }

      if (order.status === 'rejected') {
        setPaymentPhase('rejected');
        setLastCheckedLabel('Rejected · Closed');
        return;
      }

      if (order.status === 'expired') {
        setPaymentPhase('expired');
        setSecondsLeft(0);
        setLastCheckedLabel('Expired · Unpaid');
        setTrackerStatusText(
          'Order closed automatically by server: timer expired without verified payment. Wallet unchanged.'
        );
      }
    },
    [onServerOrderPaid]
  );

  // Create authoritative order on Express backend + subscribe to real-time SSE updates
  useEffect(() => {
    if (!selectedGateway || !orderId || !memberId) return;
    let cancelled = false;
    let es: EventSource | null = null;

    const bootServerOrder = async () => {
      const created = await createServerMerchantOrder({
        orderId,
        userId: memberId,
        amount,
        gatewayId: selectedGateway.id,
        gatewayName: selectedGateway.name,
        provider: selectedGateway.provider,
        accountName: selectedGateway.accountName,
        accountNumber: selectedGateway.accountNumber,
        ttlSeconds: Math.max(60, countdownSeconds || 600)
      });

      if (cancelled) return;
      if (created.ok && created.order) {
        applyServerOrderState(created.order);
        setLastCheckedLabel('Server live · Listening');

        try {
          es = new EventSource(`/api/payments/orders/${encodeURIComponent(orderId)}/stream`);
          es.onopen = () => {
            if (!cancelled) {
              setServerLive(true);
              setLastCheckedLabel('SSE live · Auto-tracking');
            }
          };
          es.onmessage = (event) => {
            if (cancelled) return;
            try {
              const payload = JSON.parse(event.data);
              if (payload?.order) {
                applyServerOrderState(payload.order as ServerMerchantOrder);
              }
            } catch {
              // ignore malformed chunk
            }
          };
          es.onerror = () => {
            if (!cancelled) {
              setServerLive(false);
            }
          };
        } catch {
          setServerLive(false);
        }
      } else {
        setServerLive(false);
        setLastCheckedLabel('Local fallback active');
      }
    };

    void bootServerOrder();

    return () => {
      cancelled = true;
      if (es) {
        es.close();
      }
    };
  }, [orderId, memberId, amount, selectedGateway?.id, countdownSeconds, applyServerOrderState]);

  // Live Auto-Balance Tracker fallback: watches client requests state for cross-tab Admin sync
  useEffect(() => {
    if (!matchedTrackedRequest) return;
    if (
      matchedTrackedRequest.status === 'approved' &&
      (paymentPhase === 'tracking' || paymentPhase === 'idle')
    ) {
      setPaymentPhase('success');
      setLastCheckedLabel('Confirmed · Paid');
      return;
    }
    if (matchedTrackedRequest.status === 'rejected' && paymentPhase === 'tracking') {
      setPaymentPhase('rejected');
      setLastCheckedLabel('Verification Closed');
    }
  }, [paymentPhase, matchedTrackedRequest]);

  // Periodic server poll safety net while open (every 8s)
  useEffect(() => {
    if (paymentPhase !== 'idle' && paymentPhase !== 'tracking') return;
    const pollId = window.setInterval(async () => {
      const res = await fetchServerOrder(orderId);
      if (res.ok && res.order) {
        applyServerOrderState(res.order);
      } else {
        const now = new Date().toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        setLastCheckedLabel(`Checked ${now}`);
      }
    }, 8000);
    return () => window.clearInterval(pollId);
  }, [paymentPhase, orderId, applyServerOrderState]);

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
    if (!selectedGateway || isExpired) return;
    setIsSavingSlip(true);
    setTrackerStatusText(
      `QR slip saved for RM ${amount.toFixed(2)}. Scan it in Touch 'n Go / DuitNow, then upload receipt or Reference ID.`
    );

    try {
      const slipUrl = generatedPayload
        ? await renderBrandedDuitNowSlipDataUrl({
            payload: generatedPayload,
            provider: selectedGateway.provider,
            accountName: selectedGateway.accountName,
            accountNumber: selectedGateway.accountNumber,
            amount,
            orderId,
            logoSrc: resolveGatewayLogo(selectedGateway)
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
        `Saved RM ${amount.toFixed(2)} QR slip! Scan in TNG / DuitNow — amount auto-fills.`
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

  const handleReceiptFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptUploading(true);
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptImage(compressed);
      showToast('Receipt attached! Now tap "I Have Paid" to register verification.');
    } catch {
      showToast('Could not read image file. Please select a valid PNG/JPG receipt.');
    } finally {
      setReceiptUploading(false);
      e.target.value = '';
    }
  };

  const handleManualStatusCheck = async () => {
    setIsCheckingStatus(true);
    try {
      const res = await fetchServerOrder(orderId);
      const now = new Date().toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      if (res.ok && res.order) {
        applyServerOrderState(res.order);
        if (res.order.status === 'paid') {
          showToast(`Payment confirmed by server for RM ${amount.toFixed(2)}!`);
        } else if (res.order.status === 'pending') {
          showToast('Order is Pending server verification. Wallet updates automatically once confirmed.');
        } else if (res.order.status === 'expired' || res.order.status === 'rejected') {
          showToast(`Order ${res.order.status}. No wallet credit applied.`);
        } else {
          setLastCheckedLabel(`Checked ${now} · Waiting for pay`);
          showToast('No confirmed payment yet. Scan the QR, pay, then tap I Have Paid.');
        }
        return;
      }

      setLastCheckedLabel(`Checked ${now}`);
      if (matchedTrackedRequest?.status === 'approved') {
        setPaymentPhase('success');
        showToast(`Payment confirmed for RM ${amount.toFixed(2)}!`);
      } else if (matchedTrackedRequest?.status === 'pending') {
        setPaymentPhase('tracking');
        showToast('Order is Pending verification. Balance will update automatically once approved.');
      } else {
        showToast('No confirmed transfer detected yet.');
      }
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handleSubmitPaidProof = useCallback(async () => {
    if (!selectedGateway || paymentPhase !== 'idle' || isExpired) return;

    setPaymentPhase('verifying');
    const cleanRef = referenceNote.trim() || `MERCH-${orderId}`;

    // Register authoritative pending claim on the backend server (NEVER self-credits!)
    const serverRes = await claimServerOrderPaid(orderId, {
      reference: cleanRef,
      receiptImage: receiptImage || undefined
    });

    if (serverRes.ok && serverRes.order) {
      if (serverRes.order.status === 'paid') {
        applyServerOrderState(serverRes.order);
        return;
      }
      const createdId = onSubmitPayment(
        selectedGateway,
        cleanRef,
        'pending',
        receiptImage || undefined
      );
      if (createdId) {
        setTrackedRequestId(createdId);
      }
      applyServerOrderState(serverRes.order);
      return;
    }

    if (serverRes.order && (serverRes.order.status === 'expired' || serverRes.order.status === 'rejected')) {
      applyServerOrderState(serverRes.order);
      showToast(serverRes.error || 'Order closed. Please create a new deposit order.');
      return;
    }

    // Fallback when server unreachable: ALWAYS keep strict pending mode (never fake self-credit!)
    const createdId = onSubmitPayment(
      selectedGateway,
      cleanRef,
      'pending',
      receiptImage || undefined
    );
    if (createdId) {
      setTrackedRequestId(createdId);
    }

    setPaymentPhase('tracking');
    setLastCheckedLabel('Pending · Auto-tracking live');
  }, [
    selectedGateway,
    paymentPhase,
    isExpired,
    orderId,
    referenceNote,
    receiptImage,
    applyServerOrderState,
    onSubmitPayment,
    showToast
  ]);

  const handleCancelOrder = async () => {
    await cancelServerOrder(orderId);
    showToast('Unpaid order cancelled. Wallet balance unchanged.');
    onFinishOrder('deposit');
  };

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
  // CRITICAL: Prefer the dynamically generated EMVCo QR (Tag 01=12, Tag 54=exact RM amount, valid CRC16)
  // so Touch 'n Go / DuitNow / MAE / CIMB / Boost automatically pre-fill the selected deposit amount on scan.
  const activeQrSrc =
    selectedGateway.preferDynamicAmountQr !== false && qrDataUrl
      ? qrDataUrl
      : selectedGateway.qrImageSrc?.trim() || qrDataUrl;
  const hasLiveHostedRedirect = Boolean(
    serverOrder?.hostedGatewayConfigured && isSafeExternalHttpsUrl(serverOrder?.checkoutUrl)
  );

  return (
    <div className="space-y-3.5 pb-8 relative">
      {/* Verification / Live Auto-Balance Tracking / Result Overlay */}
      {(paymentPhase === 'verifying' ||
        paymentPhase === 'tracking' ||
        paymentPhase === 'success' ||
        paymentPhase === 'rejected') && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-[375px] rounded-3xl p-5 text-center space-y-3.5 shadow-2xl border-2 border-[#cde0d1] animate-pop-in">
            {paymentPhase === 'verifying' && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-[#dcfce7] text-[#15803d] flex items-center justify-center mx-auto">
                  <Loader2 className="w-7 h-7 animate-spin" />
                </div>
                <h3 className="text-base font-extrabold text-[#132a1c]">
                  Registering Payment Proof...
                </h3>
                <p className="text-xs text-[#5c7264] leading-relaxed">
                  Linking RM {amount.toFixed(2)} transfer to {selectedGateway.accountName} (
                  {selectedGateway.accountNumber})
                </p>
              </>
            )}

            {paymentPhase === 'tracking' && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-[#fef3c7] text-[#b45309] flex items-center justify-center mx-auto relative">
                  <Radio className="w-7 h-7 animate-pulse" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fef3c7] text-[#92400e] text-[10px] font-black uppercase">
                    Live Auto-Balance Tracking
                  </span>
                  <h3 className="text-base font-extrabold text-[#132a1c] mt-1.5">
                    Awaiting Payment Verification
                  </h3>
                  <p className="text-[11.5px] text-[#5c7264] mt-0.5">
                    Your balance will update automatically as soon as payment RM {amount.toFixed(2)} clears.
                  </p>
                </div>

                {/* Live 3-Step Settlement Tracker */}
                <div className="bg-[#f7f9f5] border border-[#cde0d1] rounded-2xl p-3 text-left space-y-2 text-[11.5px]">
                  <div className="flex items-center gap-2 text-[#15803d] font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>1. Dynamic Auto-Amount QR Created (RM {amount.toFixed(2)})</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#15803d] font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      2. Order Registered ({referenceNote.trim() || `MERCH-${orderId}`})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[#b45309] font-extrabold">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>3. Awaiting Merchant / Admin Confirmation...</span>
                  </div>
                </div>

                <div className="bg-[#fffbeb] border border-[#fde68a] rounded-2xl p-3 text-left text-xs space-y-1 tabular-nums">
                  <div className="flex justify-between text-[#78350f]">
                    <span>Current Wallet Balance</span>
                    <strong>RM {walletBalance.toFixed(2)}</strong>
                  </div>
                  <div className="flex justify-between text-[#15803d]">
                    <span>After Settlement Credit</span>
                    <strong>RM {projectedBalance.toFixed(2)}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onFinishOrder('profile')}
                  className="w-full min-h-[44px] rounded-xl bg-[#14532d] hover:bg-[#166534] text-white text-xs font-extrabold transition"
                >
                  Track in Wallet History
                </button>
              </>
            )}

            {paymentPhase === 'success' && (
              <>
                {/* 3-Step Completed Progress Stepper */}
                <div className="flex items-center justify-between gap-1 text-[9.5px] font-black uppercase tracking-wide px-1">
                  <div className="flex flex-col items-center gap-1 text-[#15803d]">
                    <span className="w-6 h-6 rounded-full bg-[#16a34a] text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <span>Order</span>
                  </div>
                  <div className="flex-1 h-0.5 bg-[#16a34a] mb-4" />
                  <div className="flex flex-col items-center gap-1 text-[#15803d]">
                    <span className="w-6 h-6 rounded-full bg-[#16a34a] text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <span>Authorize</span>
                  </div>
                  <div className="flex-1 h-0.5 bg-[#16a34a] mb-4" />
                  <div className="flex flex-col items-center gap-1 text-[#15803d]">
                    <span className="w-6 h-6 rounded-full bg-[#16a34a] text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                    <span>Result</span>
                  </div>
                </div>

                <div className="w-14 h-14 rounded-full bg-[#16a34a] text-white flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold text-[#15803d] uppercase tracking-wider">
                    Transaction Successful
                  </p>
                  <p className="text-[28px] font-extrabold text-[#132a1c] tabular-nums leading-tight mt-0.5">
                    MYR {amount.toFixed(2)}
                  </p>
                </div>

                <div className="bg-[#ecfdf5] border border-[#34d399] rounded-xl px-3 py-2 text-left text-[11px] text-[#065f46] leading-snug">
                  <strong className="font-extrabold">SMS Confirmation:</strong>{' '}
                  Payment of <strong>RM {amount.toFixed(2)}</strong> received for order{' '}
                  <span className="font-mono font-bold">{orderId}</span>. Your wallet balance has been updated to{' '}
                  <strong>RM {walletBalance.toFixed(2)}</strong>.
                </div>

                <div className="bg-[#f4faf5] border border-[#86efac] rounded-2xl p-3 text-left text-[11.5px] space-y-1.5 tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#5c7264]">Order ID</span>
                    <strong className="font-mono text-[#132a1c] truncate">{orderId}</strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#5c7264]">Reference No.</span>
                    <strong className="font-mono text-[#132a1c] truncate">
                      {serverOrder?.providerRef ||
                        serverOrder?.reference ||
                        referenceNote.trim() ||
                        `MERCH-${orderId}`}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#5c7264]">Payment Method</span>
                    <strong className="text-[#132a1c] truncate">{selectedGateway.name}</strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#5c7264]">Transaction Time</span>
                    <strong className="text-[#132a1c]">
                      {new Date(serverOrder?.paidAt || Date.now()).toLocaleString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#5c7264]">Verified Via</span>
                    <strong className="text-[#15803d]">
                      {serverOrder?.approvalSource === 'webhook'
                        ? 'Gateway Webhook'
                        : 'Verified Settlement'}
                    </strong>
                  </div>
                  <div className="pt-1.5 mt-1 border-t border-[#bbf7d0] flex items-center justify-between gap-2">
                    <span className="text-[#14532d] font-bold">Updated Wallet</span>
                    <strong className="text-[#15803d] text-[13px]">
                      RM {walletBalance.toFixed(2)}
                    </strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onFinishOrder('profile')}
                  className="w-full min-h-[46px] rounded-xl bg-[#16a34a] hover:bg-[#15803d] border-b-[3px] border-[#14532d] text-white text-[13px] font-extrabold transition"
                >
                  Return to Merchant / My Wallet
                </button>
              </>
            )}

            {paymentPhase === 'rejected' && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-[#fee2e2] text-[#b91c1c] flex items-center justify-center mx-auto">
                  <XCircle className="w-8 h-8" />
                </div>
                <h3 className="text-base font-extrabold text-[#991b1b]">
                  Payment Verification Closed
                </h3>
                <p className="text-xs text-[#7f1d1d] leading-relaxed">
                  Order {orderId} was rejected because the transfer could not be verified. Wallet balance remains RM {walletBalance.toFixed(2)}.
                </p>
                <button
                  type="button"
                  onClick={() => onFinishOrder('deposit')}
                  className="w-full min-h-[44px] rounded-xl bg-[#991b1b] text-white text-xs font-extrabold"
                >
                  Return to Deposit Page
                </button>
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
        {/* Hosted Checkout 3-Step Progress Stepper (Order -> Authorize -> Result) */}
        <div className="bg-white border border-[#cde0d1] rounded-2xl px-4 py-3 shadow-2xs">
          <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wide">
            <div className="flex flex-col items-center gap-1 text-[#15803d]">
              <span className="w-6 h-6 rounded-full bg-[#16a34a] text-white flex items-center justify-center">
                {paymentPhase === 'idle' ? '1' : <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
              <span>Order</span>
            </div>
            <div
              className={`flex-1 h-0.5 mb-4 rounded-full ${
                paymentPhase !== 'idle' ? 'bg-[#16a34a]' : 'bg-[#dbe7dd]'
              }`}
            />
            <div
              className={`flex flex-col items-center gap-1 ${
                paymentPhase === 'idle'
                  ? 'text-[#14532d]'
                  : paymentPhase === 'tracking' || paymentPhase === 'verifying'
                  ? 'text-[#b45309]'
                  : 'text-[#15803d]'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  paymentPhase === 'idle'
                    ? 'bg-[#dcfce7] text-[#15803d] border border-[#86efac]'
                    : paymentPhase === 'tracking' || paymentPhase === 'verifying'
                    ? 'bg-[#f59e0b] text-white'
                    : 'bg-[#16a34a] text-white'
                }`}
              >
                {paymentPhase === 'success' ? (
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                ) : (
                  '2'
                )}
              </span>
              <span>Authorize</span>
            </div>
            <div
              className={`flex-1 h-0.5 mb-4 rounded-full ${
                paymentPhase === 'success' ? 'bg-[#16a34a]' : 'bg-[#dbe7dd]'
              }`}
            />
            <div
              className={`flex flex-col items-center gap-1 ${
                paymentPhase === 'success' ? 'text-[#15803d]' : 'text-[#94a3b8]'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  paymentPhase === 'success'
                    ? 'bg-[#16a34a] text-white'
                    : 'bg-[#eef3ec] text-[#64796c]'
                }`}
              >
                {paymentPhase === 'success' ? (
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                ) : (
                  '3'
                )}
              </span>
              <span>Result</span>
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-[#edf3ee] grid grid-cols-2 gap-2 text-[10.5px] tabular-nums">
            <div className="min-w-0">
              <span className="text-[#64796c] block">Order ID</span>
              <strong className="font-mono text-[#132a1c] truncate block">{orderId}</strong>
            </div>
            <div className="text-right min-w-0">
              <span className="text-[#64796c] block">Issue Date</span>
              <strong className="text-[#132a1c] truncate block">
                {new Date(serverOrder?.createdAt || Date.now()).toLocaleString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </strong>
            </div>
          </div>
        </div>

        {/* Live User Wallet & After-Deposit Summary */}
        <div className="bg-white border border-[#cde0d1] rounded-2xl p-3.5 flex items-center justify-between gap-3 tabular-nums">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#dcfce7] text-[#15803d] flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] text-[#5c7264] font-semibold">
                Current Wallet ({memberId})
              </p>
              <p className="text-sm font-extrabold text-[#132a1c]">
                RM {walletBalance.toFixed(2)}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[11px] text-[#15803d] font-semibold">After Verified Pay</p>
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
                  isExpired ? 'bg-[#fee2e2] text-[#b91c1c]' : 'bg-[#dcfce7] text-[#15803d]'
                }`}
              >
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#5c7264]">
                  {isExpired ? 'Payment Order Closed (Timeout)' : 'Pay Within Timer or Order Closes'}
                </p>
                <p className="text-sm font-extrabold text-[#132a1c] tabular-nums">
                  RM {amount.toFixed(2)} · Verified Auto-Tracking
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
                isExpired ? 'bg-[#ef4444]' : secondsLeft <= 90 ? 'bg-[#f59e0b]' : 'bg-[#16a34a]'
              }`}
              style={{ width: `${timerPercent}%` }}
            />
          </div>
        </div>

        {/* Gateway Switcher */}
        {!isExpired && enabledGateways.length > 1 && (
          <div className="space-y-1.5">
            <p className="text-xs font-extrabold text-[#3f5949]">Select Malaysia Gateway</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {enabledGateways.map((gw) => {
                const active = gw.id === selectedGateway.id;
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
                    <img
                      src={resolveGatewayLogo(gw)}
                      alt={gw.name}
                      onError={(e) => {
                        const fallback = resolveDefaultProviderLogo(gw.provider);
                        if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                      }}
                      className="w-8 h-8 rounded-lg object-contain border border-[#e2e8f0] bg-white p-0.5 shrink-0"
                    />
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
                src={resolveGatewayLogo(selectedGateway)}
                alt={selectedGateway.name}
                onError={(e) => {
                  const fallback = resolveDefaultProviderLogo(selectedGateway.provider);
                  if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                }}
                className="w-10 h-10 rounded-xl border-2 border-white/80 bg-white object-contain p-0.5 shrink-0"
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
            {isExpired ? (
              <div className="w-full rounded-2xl border-2 border-dashed border-[#fca5a5] bg-[#fef2f2] p-5 flex flex-col items-center justify-center space-y-3">
                <ShieldAlert className="w-10 h-10 text-[#dc2626]" />
                <div className="space-y-1">
                  <p className="text-sm font-extrabold text-[#991b1b]">
                    Payment Order Closed (00:00)
                  </p>
                  <p className="text-[11.5px] text-[#7f1d1d] leading-snug max-w-[270px]">
                    No payment receipt or transaction reference was submitted before the timer expired. Your Wallet balance remains RM {walletBalance.toFixed(2)}.
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onFinishOrder('deposit')}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#16a34a] border-b-[3px] border-[#14532d] text-white text-xs font-extrabold"
                  >
                    Create New Order
                  </button>
                  <button
                    type="button"
                    onClick={() => onFinishOrder('profile')}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl bg-white border border-[#fca5a5] text-[#991b1b] text-xs font-extrabold"
                  >
                    Back to Wallet
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Clean Pink Malaysia National QR Card (Dynamic Auto-Amount EMVCo QR + Admin Gateway Logo) */}
                <div className="w-full max-w-[300px] rounded-3xl bg-gradient-to-b from-[#e11d48] to-[#db2777] p-3.5 shadow-md">
                  <div className="rgf-qr-safe bg-white rounded-2xl p-3 flex flex-col items-center">
                    <div className="w-full flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <img
                          src={resolveGatewayLogo(selectedGateway)}
                          alt={selectedGateway.name}
                          onError={(e) => {
                            const fallback = resolveDefaultProviderLogo(selectedGateway.provider);
                            if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                          }}
                          className="w-6 h-6 rounded-md object-contain bg-white border border-[#f1f5f9] shrink-0"
                        />
                        <span className="text-[10.5px] font-extrabold text-[#0f172a] truncate">
                          {selectedGateway.accountName}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-[#dcfce7] text-[#15803d] text-[9.5px] font-black whitespace-nowrap shrink-0 tabular-nums">
                        RM {amount.toFixed(2)}
                      </span>
                    </div>

                    {activeQrSrc ? (
                      <img
                        src={activeQrSrc}
                        alt={`Malaysia National QR for RM ${amount.toFixed(2)}`}
                        className="mx-auto rounded-lg object-contain bg-white w-56 h-56"
                      />
                    ) : (
                      <div className="w-56 h-56 mx-auto flex items-center justify-center text-xs text-[#5c7264]">
                        Preparing QR...
                      </div>
                    )}
                  </div>
                  <p className="mt-2.5 text-center text-[13px] font-extrabold tracking-widest text-white uppercase">
                    MALAYSIA NATIONAL QR
                  </p>
                  <p className="mt-0.5 text-center text-[11px] font-mono font-bold text-white/90">
                    ID: {selectedGateway.accountNumber} · RM {amount.toFixed(2)}
                  </p>
                  {parsedQrInfo?.isDynamic && (
                    <p className="mt-1 text-center text-[9.5px] font-extrabold text-[#fef08a] tracking-wide">
                      AUTO-FILLED AMOUNT: RM {amount.toFixed(2)} ON SCAN
                    </p>
                  )}
                </div>

                {/* Live Hosted Gateway Button (Shown ONLY when real merchant HOSTED_CHECKOUT_URL is configured) */}
                {hasLiveHostedRedirect && safeExternalUrl(serverOrder?.checkoutUrl) && (
                  <a
                    href={safeExternalUrl(serverOrder?.checkoutUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[44px] rounded-xl bg-[#005abe] hover:bg-[#004596] border-b-[3px] border-[#002f6c] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" />
                    <span>Open Touch &apos;n Go eWallet / Pay Now</span>
                  </a>
                )}

                <p className="text-[11.5px] text-[#4b6355] leading-snug max-w-[320px]">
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
                    <span>{isSavingSlip ? 'Saving...' : 'Save QR'}</span>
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
              </>
            )}
          </div>
        </div>

        {/* Minimal Footer Actions (Noisy receipt drawer & telemetry hidden per user feedback) */}
        {!isExpired && (
          <div className="space-y-1.5 pt-0.5">
            {!hasLiveHostedRedirect && (
              <button
                type="button"
                disabled={isExpired || paymentPhase !== 'idle'}
                onClick={() => void handleSubmitPaidProof()}
                className="w-full min-h-[42px] rounded-xl bg-[#edf6ef] hover:bg-[#dcfce7] border border-[#b8dfc0] text-[#14532d] text-xs font-extrabold transition"
              >
                Already Paid? Notify Admin (RM {amount.toFixed(2)})
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleCancelOrder()}
              className="w-full min-h-[40px] rounded-xl text-[11.5px] font-bold text-[#5c7264] hover:text-[#132a1c] hover:bg-[#eef3ec] transition"
            >
              Cancel / Pay Later (Wallet unchanged)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
