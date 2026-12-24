import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
  Webhook,
  XCircle
} from 'lucide-react';
import {
  approveAdminServerOrder,
  claimMerchantAdminPassword,
  fetchAdminServerOrders,
  fetchMerchantAdminStatus,
  loginMerchantAdmin,
  MerchantAdminStatus,
  rejectAdminServerOrder,
  ServerMerchantOrder
} from '../utils/merchantApi';
import { safeFormatMoney } from '../utils/safeRuntime';

interface MerchantServerCardProps {
  merchantAdminToken: string | null;
  setMerchantAdminToken: React.Dispatch<React.SetStateAction<string | null>>;
  onServerOrderSynced?: (order: ServerMerchantOrder) => void;
  showToast: (msg: string) => void;
}

const STATUS_BADGE: Record<ServerMerchantOrder['status'], { label: string; cls: string }> = {
  created: { label: 'Awaiting Pay', cls: 'bg-[#e0f2fe] text-[#0369a1]' },
  pending: { label: 'Pending Verify', cls: 'bg-[#fef3c7] text-[#b45309]' },
  paid: { label: 'Paid · Credited', cls: 'bg-[#dcfce7] text-[#15803d]' },
  rejected: { label: 'Rejected', cls: 'bg-[#fee2e2] text-[#b91c1c]' },
  expired: { label: 'Expired (Unpaid)', cls: 'bg-[#f1f5f9] text-[#475569]' },
  cancelled: { label: 'Cancelled', cls: 'bg-[#f1f5f9] text-[#64748b]' }
};

export const MerchantServerCard: React.FC<MerchantServerCardProps> = ({
  merchantAdminToken,
  setMerchantAdminToken,
  onServerOrderSynced,
  showToast
}) => {
  const [status, setStatus] = useState<MerchantAdminStatus | null>(null);
  const [orders, setOrders] = useState<ServerMerchantOrder[]>([]);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [actingOrderId, setActingOrderId] = useState<string | null>(null);

  const isAuthed = Boolean(merchantAdminToken || status?.authenticated);

  const loadStatusAndOrders = useCallback(
    async (tok: string | null) => {
      setRefreshing(true);
      const st = await fetchMerchantAdminStatus(tok);
      setStatus(st);
      if (st?.authenticated) {
        const res = await fetchAdminServerOrders(tok);
        if (res.ok && Array.isArray(res.orders)) {
          setOrders(res.orders);
        }
      } else if (st && !st.authenticated && tok) {
        setMerchantAdminToken(null);
      }
      setRefreshing(false);
    },
    [setMerchantAdminToken]
  );

  useEffect(() => {
    void loadStatusAndOrders(merchantAdminToken);
  }, [merchantAdminToken, loadStatusAndOrders]);

  useEffect(() => {
    if (!isAuthed) return;
    const id = window.setInterval(() => {
      void loadStatusAndOrders(merchantAdminToken);
    }, 10000);
    return () => window.clearInterval(id);
  }, [isAuthed, merchantAdminToken, loadStatusAndOrders]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passcodeInput.trim().length < 4) {
      setAuthError('Enter at least 4 characters.');
      return;
    }
    setBusy(true);
    try {
      const needsClaim = status && !status.claimed && !status.envConfigured;
      const res = needsClaim
        ? await claimMerchantAdminPassword(passcodeInput.trim())
        : await loginMerchantAdmin(passcodeInput.trim());

      if (res.ok && res.token) {
        setMerchantAdminToken(res.token);
        setPasscodeInput('');
        showToast(
          needsClaim
            ? 'Merchant server admin password saved & unlocked!'
            : 'Merchant payment server unlocked!'
        );
      } else {
        setAuthError(res.error || 'Could not authenticate.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async (orderId: string) => {
    if (!isAuthed) return;
    setActingOrderId(orderId);
    try {
      const res = await approveAdminServerOrder(merchantAdminToken, orderId);
      if (res.ok && res.order) {
        setOrders((prev) =>
          prev.map((o) => (o.orderId === orderId ? res.order! : o))
        );
        onServerOrderSynced?.(res.order);
        showToast(`Approved ${orderId} — instant SSE confirmation sent to user!`);
      } else {
        showToast(res.error || 'Could not approve order.');
      }
    } finally {
      setActingOrderId(null);
    }
  };

  const handleReject = async (orderId: string) => {
    if (!isAuthed) return;
    setActingOrderId(orderId);
    try {
      const res = await rejectAdminServerOrder(merchantAdminToken, orderId);
      if (res.ok && res.order) {
        setOrders((prev) =>
          prev.map((o) => (o.orderId === orderId ? res.order! : o))
        );
        onServerOrderSynced?.(res.order);
        showToast(`Rejected ${orderId}. User checkout updated immediately.`);
      } else {
        showToast(res.error || 'Could not reject order.');
      }
    } finally {
      setActingOrderId(null);
    }
  };

  const isClaimMode = Boolean(status && !status.claimed && !status.envConfigured);

  return (
    <div className="bg-white border border-[#cde0d1] rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4ece6] pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#dcfce7] text-[#15803d] flex items-center justify-center shrink-0">
            <Server className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold text-[#132a1c] truncate">
              Live Merchant Payment Server (Backend)
            </h3>
            <p className="text-[11px] text-[#5c7264] truncate">
              Authoritative order status, auto-expiry, SSE live tracking &amp; HMAC webhook endpoint
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
              status?.ok ? 'bg-[#dcfce7] text-[#15803d]' : 'bg-[#fef2f2] text-[#b91c1c]'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            <span>{status?.ok ? 'Server Online' : 'Offline'}</span>
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${
              status?.webhookConfigured
                ? 'bg-[#e0f2fe] text-[#0369a1]'
                : 'bg-[#fef3c7] text-[#92400e]'
            }`}
          >
            <Webhook className="w-3 h-3" />
            <span>{status?.webhookConfigured ? 'Webhook Ready' : 'Webhook Key Unset'}</span>
          </span>
          {isAuthed && (
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void loadStatusAndOrders(merchantAdminToken)}
              className="min-h-[30px] px-2 rounded-lg bg-[#f7f9f5] border border-[#cde0d1] text-[10px] font-extrabold text-[#14532d] inline-flex items-center gap-1"
            >
              <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Setup / Unlock Form when Admin session isn't active */}
      {!isAuthed ? (
        <form onSubmit={handleAuthSubmit} className="bg-[#f7f9f5] border border-[#dce6de] rounded-xl p-3 space-y-2.5">
          <div className="flex items-start gap-2 text-xs text-[#3f5949]">
            <Lock className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-[#132a1c]">
                {isClaimMode
                  ? 'First-Run Setup: Set Merchant Server Admin Password'
                  : 'Unlock Merchant Server Orders'}
              </p>
              <p className="text-[11px] text-[#5c7264] mt-0.5">
                {isClaimMode
                  ? 'Choose your server-side admin password once (stored securely as a salted hash) to approve or reject live payment orders.'
                  : 'Enter your server admin passcode (or ADMIN_PASSCODE secret) to manage live orders.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              value={passcodeInput}
              onChange={(e) => {
                setPasscodeInput(e.target.value);
                setAuthError('');
              }}
              placeholder={isClaimMode ? 'Create server password (4+ chars)' : 'Enter server passcode'}
              className="flex-1 min-h-[40px] px-3 py-2 rounded-xl border border-[#cde0d1] bg-white text-xs font-bold text-[#132a1c] outline-none focus:border-[#16a34a]"
            />
            <button
              type="submit"
              disabled={busy}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#14532d] hover:bg-[#166534] text-white text-xs font-extrabold whitespace-nowrap shrink-0"
            >
              {busy ? 'Checking...' : isClaimMode ? 'Set & Unlock' : 'Unlock Server'}
            </button>
          </div>
          {authError && <p className="text-[11px] font-bold text-[#b91c1c]">{authError}</p>}
        </form>
      ) : (
        <div className="space-y-2.5">
          <div className="rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] px-3 py-2 text-[11px] text-[#14532d] flex flex-wrap items-center justify-between gap-2">
            <span>
              Webhook URL: <strong className="font-mono">POST /api/payments/webhook</strong>
            </span>
            <span className="font-bold text-[#15803d]">
              {orders.filter((o) => o.status === 'pending').length} pending · {orders.filter((o) => o.status === 'paid').length} paid
            </span>
          </div>

          {orders.length === 0 ? (
            <p className="text-xs text-[#5c7264] text-center py-4 bg-[#f7f9f5] rounded-xl border border-dashed border-[#cde0d1]">
              No merchant checkout orders created yet. Start a deposit to see it live here.
            </p>
          ) : (
            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-0.5">
              {orders.slice(0, 25).map((order) => {
                const badge = STATUS_BADGE[order.status];
                const canAct = order.status === 'pending' || order.status === 'created';
                return (
                  <div
                    key={order.orderId}
                    className="rounded-xl border border-[#dce6de] bg-[#f7f9f5] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono font-extrabold text-[#132a1c]">
                          {order.orderId}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${badge.cls}`}>
                          {badge.label}
                        </span>
                        {order.approvalSource && (
                          <span className="px-1.5 py-0.5 rounded bg-white border border-[#cde0d1] text-[9.5px] font-bold text-[#3f5949] uppercase">
                            via {order.approvalSource}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#4b6355] tabular-nums">
                        <strong>RM {safeFormatMoney(order.amount)}</strong> · {order.userId} · {order.gatewayName}
                      </p>
                      <p className="text-[10.5px] font-mono text-[#5c7264] truncate">
                        Ref: {order.reference}
                        {order.hasReceipt ? ' · Receipt Attached' : ''}
                      </p>
                    </div>

                    {canAct && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={actingOrderId === order.orderId}
                          onClick={() => void handleApprove(order.orderId)}
                          className="min-h-[34px] px-3 py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-[11px] font-extrabold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={actingOrderId === order.orderId}
                          onClick={() => void handleReject(order.orderId)}
                          className="min-h-[34px] px-3 py-1.5 rounded-lg bg-white border border-[#fca5a5] text-[#b91c1c] hover:bg-[#fef2f2] text-[11px] font-extrabold inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
