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
  FileImage,
  Globe,
  Loader2,
  Radio,
  RefreshCw,
  ScanLine,
  ShieldAlert,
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

  // Strict countdown timer — automatically closes order at 00:00 if unpaid
  useEffect(() => {
    if (paymentPhase !== 'idle') return;
    if (secondsLeft <= 0) {
      setPaymentPhase('expired');
      setTrackerStatusText(
        'Order closed: payment timer expired without verified transfer. Wallet unchanged.'
      );
      return;
    }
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
  }, [secondsLeft, paymentPhase]);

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
        window.setTimeout(() => {
          onFinishOrder('profile');
        }, 2000);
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
    [onFinishOrder, onServerOrderPaid]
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
      const timer = window.setTimeout(() => {
        onFinishOrder('profile');
      }, 2200);
      return () => window.clearTimeout(timer);
    }
    if (matchedTrackedRequest.status === 'rejected' && paymentPhase === 'tracking') {
      setPaymentPhase('rejected');
      setLastCheckedLabel('Verification Closed');
    }
  }, [paymentPhase, matchedTrackedRequest, onFinishOrder]);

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

    // Fallback when server unreachable: keep strict pending mode (never fake credit when approval required)
    const fallbackMode: 'completed' | 'pending' = requireDepositApproval ? 'pending' : 'completed';
    const createdId = onSubmitPayment(
      selectedGateway,
      cleanRef,
      fallbackMode,
      receiptImage || undefined
    );
    if (createdId) {
      setTrackedRequestId(createdId);
    }

    if (fallbackMode === 'pending') {
      setPaymentPhase('tracking');
      setLastCheckedLabel('Pending · Auto-tracking live');
    } else {
      setPaymentPhase('success');
      setLastCheckedLabel('Confirmed · Paid');
      window.setTimeout(() => {
        onFinishOrder('profile');
      }, 1800);
    }
  }, [
    selectedGateway,
    paymentPhase,
    isExpired,
    orderId,
    referenceNote,
    receiptImage,
    requireDepositApproval,
    applyServerOrderState,
    onSubmitPayment,
    onFinishOrder,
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
  const activeQrSrc = selectedGateway.qrImageSrc?.trim() || qrDataUrl;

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
                <div className="w-14 h-14 rounded-2xl bg-[#16a34a] text-white flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#14532d]">
                    Payment Successful &amp; Credited!
                  </h3>
                  <p className="text-[11px] text-[#15803d] font-bold mt-0.5">
                    Auto-Balance Tracker Confirmed Settlement
                  </p>
                </div>
                <div className="bg-[#f4faf5] border border-[#86efac] rounded-2xl p-3 text-left text-xs space-y-1.5 tabular-nums">
                  <p className="font-extrabold text-[#132a1c]">
                    +RM {amount.toFixed(2)} credited to {memberId}
                  </p>
                  <p className="text-[11px] text-[#4b6355]">
                    Updated Wallet Balance:{' '}
                    <strong className="text-[#15803d]">RM {walletBalance.toFixed(2)}</strong>
                  </p>
                  <p className="text-[10.5px] text-[#15803d] font-bold pt-0.5">
                    Opening your Wallet now...
                  </p>
                </div>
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
                <div
                  className={`relative p-3.5 rounded-2xl border-2 ${theme.frameBg} ${theme.frameBorder} w-full max-w-[300px] shadow-xs`}
                >
                  <div className="rgf-qr-safe bg-white rounded-xl p-3 border border-[#e2e8f0] relative">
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

                    {activeQrSrc ? (
                      <div className="relative inline-block">
                        <img
                          src={activeQrSrc}
                          alt={`${selectedGateway.name} Official QR Code for RM ${amount.toFixed(2)}`}
                          className="mx-auto rounded-lg object-contain bg-white w-56 h-56"
                        />
                      </div>
                    ) : (
                      <div className="w-56 h-56 mx-auto flex items-center justify-center text-xs text-[#5c7264]">
                        Preparing Official Merchant QR...
                      </div>
                    )}

                    <div className="mt-2.5 py-2 px-3 rounded-xl bg-gradient-to-r from-[#be123c] to-[#d81b60] text-white text-[11px] font-extrabold tracking-wide tabular-nums shadow-2xs">
                      {`OFFICIAL MERCHANT QR · RM ${amount.toFixed(2)}`}
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] font-mono font-extrabold text-[#1e3a8a]">
                    Merchant ID: {selectedGateway.accountNumber}
                  </p>
                </div>

                {/* Live EMVCo Auto-Amount Verification Strip */}
                {parsedQrInfo && (
                  <div className="w-full bg-[#f4faf5] border border-[#b8dfc0] rounded-xl p-3 text-left space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-[#14532d]">
                      <span className="inline-flex items-center gap-1.5">
                        <ScanLine className="w-3.5 h-3.5 text-[#16a34a]" />
                        <span>
                          TNG / DuitNow Auto-Fill: RM {parsedQrInfo.amount || amount.toFixed(2)}
                        </span>
                      </span>
                      <span className="text-[#15803d]">
                        {parsedQrInfo.crcValid && parsedQrInfo.isDynamic
                          ? 'Dynamic Tag 54 ✓'
                          : 'Ready'}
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

            <div className="w-full bg-gradient-to-br from-[#ecfdf5] to-[#fefce8] border border-[#86efac] rounded-2xl p-3 text-left space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#14532d]">
                      <Radio className="w-3.5 h-3.5 text-[#16a34a] animate-pulse shrink-0" />
                      <span>
                        {serverOrder?.status === 'pending' ||
                        matchedTrackedRequest?.status === 'pending'
                          ? 'Order Pending Verification'
                          : serverLive
                          ? 'Merchant Server Live (SSE)'
                          : 'Auto-Merchant Listener Active'}
                      </span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[9.5px] font-extrabold ${
                        serverOrder?.status === 'pending' ||
                        matchedTrackedRequest?.status === 'pending'
                          ? 'bg-[#f59e0b] text-white'
                          : serverLive
                          ? 'bg-[#16a34a] text-white'
                          : 'bg-[#14532d] text-[#fef08a]'
                      }`}
                    >
                      {serverOrder?.status === 'pending' ||
                      matchedTrackedRequest?.status === 'pending'
                        ? 'PENDING'
                        : serverLive
                        ? 'LIVE'
                        : 'AUTO-TRACK'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#3f5949] leading-snug font-semibold">
                    {trackerStatusText}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10px] font-mono font-bold text-[#15803d] truncate">
                      {lastCheckedLabel}
                    </span>
                    <button
                      type="button"
                      disabled={isCheckingStatus}
                      onClick={() => void handleManualStatusCheck()}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#86efac] text-[10px] font-extrabold text-[#14532d] hover:bg-[#dcfce7] shrink-0"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${isCheckingStatus ? 'animate-spin' : ''}`}
                      />
                      <span>{isCheckingStatus ? 'Checking...' : 'Check Status'}</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[9.5px] font-bold text-[#14532d]">
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#cde0d1]">
                      <Globe className="w-2.5 h-2.5 text-[#0284c7]" />
                      <span>Touch &apos;n Go</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-white border border-[#cde0d1]">DuitNow</span>
                    <span className="px-1.5 py-0.5 rounded bg-white border border-[#cde0d1]">Maybank MAE</span>
                    <span className="px-1.5 py-0.5 rounded bg-white border border-[#cde0d1]">Boost / GrabPay</span>
                  </div>
                </div>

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
              </>
            )}
          </div>
        </div>

        {/* Optional Receipt / Ref Attachment Drawer (for faster Admin Verification) */}
        {!isExpired && (
          <div className="bg-white border border-[#cde0d1] rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowOptionalProof((prev) => !prev)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-extrabold text-[#14532d] hover:bg-[#f4faf5] transition"
            >
              <span className="inline-flex items-center gap-1.5">
                <FileImage className="w-3.5 h-3.5 text-[#16a34a]" />
                <span>
                  {receiptImage || referenceNote.trim()
                    ? 'Payment Receipt / Reference Attached ✓'
                    : 'Add Receipt or Reference ID (Optional)'}
                </span>
              </span>
              {showOptionalProof ? (
                <ChevronUp className="w-4 h-4 text-[#5c7264]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#5c7264]" />
              )}
            </button>

            {showOptionalProof && (
              <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-[#e4ece6] text-left">
                <input
                  type="text"
                  value={referenceNote}
                  onChange={(e) => setReferenceNote(e.target.value)}
                  placeholder="Optional: TNG / DuitNow Reference ID"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#cde0d1] bg-[#f7faf7] text-xs font-mono font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
                />
                <input
                  ref={receiptInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleReceiptFileSelect}
                  className="hidden"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={receiptUploading}
                    onClick={() => receiptInputRef.current?.click()}
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-[#edf6ef] border border-[#b8dfc0] text-[11px] font-extrabold text-[#14532d] inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {receiptUploading
                        ? 'Uploading...'
                        : receiptImage
                        ? 'Change Receipt Screenshot'
                        : 'Upload Receipt Screenshot'}
                    </span>
                  </button>
                  {receiptImage && (
                    <img
                      src={receiptImage}
                      alt="Attached receipt preview"
                      className="w-10 h-10 rounded-lg object-cover border border-[#86efac]"
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Primary Merchant Confirmation Action */}
        {!isExpired && (
          <div className="space-y-2">
            <button
              type="button"
              disabled={isExpired || paymentPhase !== 'idle'}
              onClick={() => void handleSubmitPaidProof()}
              className="relative overflow-hidden w-full min-h-[52px] font-extrabold text-[13.5px] py-3.5 px-4 rounded-2xl shadow-sm transition-all bg-[#16a34a] hover:bg-[#15803d] border-b-[4px] border-[#052e16] active:border-b active:translate-y-[2px] text-white flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-5 h-5 text-[#fef08a] shrink-0" />
              <span className="relative">
                I Have Paid · Verify &amp; Track (RM {amount.toFixed(2)})
              </span>
            </button>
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
