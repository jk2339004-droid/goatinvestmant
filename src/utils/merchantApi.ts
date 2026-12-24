import { GatewayProvider } from '../types/rgf';

export type ServerOrderStatus =
  | 'created'
  | 'pending'
  | 'paid'
  | 'rejected'
  | 'expired'
  | 'cancelled';

export interface ServerMerchantOrder {
  orderId: string;
  requestId: string;
  userId: string;
  amount: number;
  gatewayId: string;
  gatewayName: string;
  provider: GatewayProvider;
  accountName: string;
  accountNumber: string;
  status: ServerOrderStatus;
  reference: string;
  hasReceipt: boolean;
  receiptImage?: string;
  createdAt: number;
  expiresAt: number;
  updatedAt: number;
  paidAt?: number;
  credited: boolean;
  approvalSource?: 'webhook' | 'admin';
  providerRef?: string;
  userWalletCreditedAt?: number;
  remainingSeconds: number;
  checkoutUrl?: string;
  hostedGatewayConfigured?: boolean;
}

export interface MerchantAdminStatus {
  ok: boolean;
  envConfigured: boolean;
  claimed: boolean;
  authenticated: boolean;
  webhookConfigured: boolean;
  provider: string;
}

export async function createServerMerchantOrder(payload: {
  orderId: string;
  userId: string;
  amount: number;
  gatewayId: string;
  gatewayName: string;
  provider: GatewayProvider;
  accountName: string;
  accountNumber: string;
  ttlSeconds: number;
}): Promise<{ ok: boolean; order?: ServerMerchantOrder; error?: string }> {
  try {
    const res = await fetch('/api/payments/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'Merchant server unreachable.' };
  }
}

export async function fetchServerOrder(
  orderId: string
): Promise<{ ok: boolean; order?: ServerMerchantOrder; error?: string }> {
  try {
    const res = await fetch(`/api/payments/orders/${encodeURIComponent(orderId)}`);
    return await res.json();
  } catch {
    return { ok: false, error: 'Could not reach merchant server.' };
  }
}

export async function claimServerOrderPaid(
  orderId: string,
  payload: { reference?: string; receiptImage?: string }
): Promise<{ ok: boolean; order?: ServerMerchantOrder; error?: string }> {
  try {
    const res = await fetch(`/api/payments/orders/${encodeURIComponent(orderId)}/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'Could not submit payment claim to server.' };
  }
}

export async function cancelServerOrder(
  orderId: string
): Promise<{ ok: boolean; order?: ServerMerchantOrder }> {
  try {
    const res = await fetch(`/api/payments/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST',
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function ackServerOrderCredit(
  orderId: string
): Promise<{ ok: boolean; order?: ServerMerchantOrder }> {
  try {
    const res = await fetch(`/api/payments/orders/${encodeURIComponent(orderId)}/ack-credit`, {
      method: 'POST',
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function fetchMerchantAdminStatus(
  token?: string | null
): Promise<MerchantAdminStatus | null> {
  try {
    const headers: Record<string, string> = { 'X-Requested-With': 'RGF-Admin' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch('/api/payments/admin/status', {
      headers,
      credentials: 'same-origin',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function claimMerchantAdminPassword(
  passcode: string
): Promise<{ ok: boolean; token?: string; error?: string }> {
  try {
    const res = await fetch('/api/payments/admin/claim', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'RGF-Admin',
      },
      body: JSON.stringify({ passcode }),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'Server unreachable.' };
  }
}

export async function loginMerchantAdmin(
  passcode: string
): Promise<{ ok: boolean; token?: string; error?: string }> {
  try {
    const res = await fetch('/api/payments/admin/session', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'RGF-Admin',
      },
      body: JSON.stringify({ passcode }),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'Server unreachable.' };
  }
}

export async function logoutMerchantAdmin(token?: string | null): Promise<void> {
  try {
    const headers: Record<string, string> = { 'X-Requested-With': 'RGF-Admin' };
    if (token) headers.Authorization = `Bearer ${token}`;
    await fetch('/api/payments/admin/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers,
    });
  } catch {
    // ignore transient network errors on logout
  }
}

export async function fetchAdminServerOrders(
  token?: string | null
): Promise<{ ok: boolean; orders?: ServerMerchantOrder[]; error?: string }> {
  try {
    const headers: Record<string, string> = { 'X-Requested-With': 'RGF-Admin' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch('/api/payments/orders', {
      headers,
      credentials: 'same-origin',
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'Server unreachable.' };
  }
}

export async function approveAdminServerOrder(
  token: string | null | undefined,
  orderId: string
): Promise<{ ok: boolean; order?: ServerMerchantOrder; error?: string }> {
  try {
    const headers: Record<string, string> = { 'X-Requested-With': 'RGF-Admin' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(
      `/api/payments/admin/orders/${encodeURIComponent(orderId)}/approve`,
      {
        method: 'POST',
        credentials: 'same-origin',
        headers,
      }
    );
    return await res.json();
  } catch {
    return { ok: false, error: 'Server unreachable.' };
  }
}

export async function rejectAdminServerOrder(
  token: string | null | undefined,
  orderId: string
): Promise<{ ok: boolean; order?: ServerMerchantOrder; error?: string }> {
  try {
    const headers: Record<string, string> = { 'X-Requested-With': 'RGF-Admin' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(
      `/api/payments/admin/orders/${encodeURIComponent(orderId)}/reject`,
      {
        method: 'POST',
        credentials: 'same-origin',
        headers,
      }
    );
    return await res.json();
  } catch {
    return { ok: false, error: 'Server unreachable.' };
  }
}
