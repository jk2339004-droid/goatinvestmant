import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';

type OrderStatus = 'created' | 'pending' | 'paid' | 'rejected' | 'expired' | 'cancelled';
type GatewayProvider = 'duitnow' | 'tng' | 'maybank' | 'boost' | 'bank';

interface MerchantOrder {
  orderId: string;
  requestId: string;
  userId: string;
  amount: number;
  gatewayId: string;
  gatewayName: string;
  provider: GatewayProvider;
  accountName: string;
  accountNumber: string;
  status: OrderStatus;
  reference: string;
  receiptImage?: string;
  createdAt: number;
  expiresAt: number;
  updatedAt: number;
  paidAt?: number;
  credited: boolean;
  approvalSource?: 'webhook' | 'admin';
  providerRef?: string;
  userWalletCreditedAt?: number;
}

interface AdminAuthStore {
  salt: string;
  hash: string;
  claimedAt: number;
}

interface RawBodyRequest extends Request {
  rawBody?: string;
}

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const ORDERS_FILE = path.resolve(DATA_DIR, 'merchant-orders.json');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
const ADMIN_SESSIONS_FILE = path.resolve(DATA_DIR, 'admin-sessions.json');
const ADMIN_SESSION_COOKIE = 'rgf_admin_sess';

const ALLOWED_PROVIDERS = new Set<GatewayProvider>([
  'duitnow',
  'tng',
  'maybank',
  'boost',
  'bank',
]);

const ORDER_ID_REGEX = /^[A-Za-z0-9_-]{4,64}$/;
const USER_ID_REGEX = /^[A-Za-z0-9_-]{2,40}$/;
const MAX_RECEIPT_DATA_URL_LEN = 800_000;
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30-day rolling session
const MAX_ORDERS_IN_MEMORY = 1000;
const MAX_ADMIN_SESSIONS = 200;
const MAX_STREAMS_PER_ORDER = 10;
const MAX_TOTAL_STREAMS = 200;

interface RateBucket {
  count: number;
  resetAt: number;
}

// In-memory store synced atomically to disk
let ordersMap = new Map<string, MerchantOrder>();
// SHA-256 hashed Admin session tokens -> expiresAtMs (persisted atomically to disk)
const adminSessions = new Map<string, number>();
// Active SSE subscribers keyed by orderId
const orderStreams = new Map<string, Set<Response>>();
// Sliding-window rate-limit buckets keyed by "<scope>:<ip>"
const rateBuckets = new Map<string, RateBucket>();

function getClientIp(req: Request): string {
  const raw = String(req.ip || req.socket?.remoteAddress || 'unknown').trim();
  return raw.slice(0, 64) || 'unknown';
}

function checkRateLimit(scope: string, ip: string, maxHits: number, windowMs: number): boolean {
  const now = Date.now();
  const key = `${scope}:${ip}`;
  const current = rateBuckets.get(key);
  if (!current || now >= current.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= maxHits) {
    return false;
  }
  current.count += 1;
  return true;
}

function clearRateLimit(scope: string, ip: string): void {
  rateBuckets.delete(`${scope}:${ip}`);
}

function pruneOrdersMap(): void {
  if (ordersMap.size < MAX_ORDERS_IN_MEMORY) return;
  const sorted = Array.from(ordersMap.values()).sort((a, b) => a.updatedAt - b.updatedAt);
  for (const order of sorted) {
    if (ordersMap.size < MAX_ORDERS_IN_MEMORY) break;
    if (order.status === 'expired' || order.status === 'cancelled' || order.status === 'rejected') {
      ordersMap.delete(order.orderId);
    }
  }
  if (ordersMap.size >= MAX_ORDERS_IN_MEMORY) {
    const oldest = sorted[0];
    if (oldest) ordersMap.delete(oldest.orderId);
  }
}

function totalActiveStreams(): number {
  let count = 0;
  for (const subs of orderStreams.values()) {
    count += subs.size;
  }
  return count;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function writeJsonAtomic(filePath: string, data: unknown): void {
  ensureDataDir();
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  const tmpPath = `${resolved}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, resolved);
}

function loadOrders(): void {
  try {
    if (!fs.existsSync(ORDERS_FILE)) return;
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const next = new Map<string, MerchantOrder>();
      for (const item of parsed) {
        if (item && typeof item.orderId === 'string' && ORDER_ID_REGEX.test(item.orderId)) {
          next.set(item.orderId, item as MerchantOrder);
        }
      }
      ordersMap = next;
    }
  } catch {
    ordersMap = new Map();
  }
}

function saveOrders(): void {
  try {
    // Keep most recent 500 orders so disk stays bounded
    const list = Array.from(ordersMap.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 500);
    writeJsonAtomic(ORDERS_FILE, list);
  } catch {
    // ignore transient disk errors
  }
}

function readAdminAuthStore(): AdminAuthStore | null {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(ADMIN_AUTH_FILE, 'utf8')) as Partial<AdminAuthStore>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        claimedAt: typeof parsed.claimedAt === 'number' ? parsed.claimedAt : Date.now(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), 64).toString('hex');
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyAdminPassword(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (!trimmed) return false;

  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode) {
    return safeEqualText(trimmed, envPasscode);
  }

  const stored = readAdminAuthStore();
  if (!stored) return false;
  try {
    const computedHex = hashPasswordScrypt(trimmed, stored.salt);
    const computedBuf = Buffer.from(computedHex, 'hex');
    const storedBuf = Buffer.from(stored.hash, 'hex');
    if (computedBuf.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(computedBuf, storedBuf);
  } catch {
    return false;
  }
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function loadAdminSessions(): void {
  try {
    if (!fs.existsSync(ADMIN_SESSIONS_FILE)) return;
    const raw = fs.readFileSync(ADMIN_SESSIONS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const now = Date.now();
    for (const [tokenHash, exp] of Object.entries(parsed || {})) {
      if (typeof exp === 'number' && exp > now && /^[a-f0-9]{64}$/.test(tokenHash)) {
        adminSessions.set(tokenHash, exp);
      }
    }
  } catch {
    // ignore corrupted session file safely
  }
}

function saveAdminSessions(): void {
  try {
    const now = Date.now();
    const out: Record<string, number> = {};
    for (const [tokenHash, exp] of adminSessions.entries()) {
      if (exp > now) {
        out[tokenHash] = exp;
      } else {
        adminSessions.delete(tokenHash);
      }
    }
    writeJsonAtomic(ADMIN_SESSIONS_FILE, out);
  } catch {
    // ignore transient disk errors
  }
}

function setAdminSessionCookie(res: Response, rawToken: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(rawToken)}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function clearAdminSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${ADMIN_SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function createAdminSession(res: Response): string {
  const now = Date.now();
  // Prune expired or overflow sessions to keep memory & disk bounded
  for (const [hash, exp] of adminSessions.entries()) {
    if (exp <= now) adminSessions.delete(hash);
  }
  if (adminSessions.size >= MAX_ADMIN_SESSIONS) {
    const oldest = Array.from(adminSessions.entries()).sort((a, b) => a[1] - b[1])[0];
    if (oldest) adminSessions.delete(oldest[0]);
  }
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  adminSessions.set(tokenHash, now + SESSION_TTL_MS);
  saveAdminSessions();
  setAdminSessionCookie(res, rawToken);
  return rawToken;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length >= 32 ? token : null;
}

function extractCookieToken(req: Request): string | null {
  const cookieHeader = req.headers.cookie || '';
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === ADMIN_SESSION_COOKIE && rest.length > 0) {
      try {
        const val = decodeURIComponent(rest.join('=')).trim();
        return val.length >= 32 ? val : null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

function isSameOriginOrCustomHeader(req: Request): boolean {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return true;
  }
  if (req.headers['x-requested-with']) {
    return true;
  }
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    const originHost = new URL(String(origin)).host;
    const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    const expectedHost = forwardedHost || String(req.headers.host || '').trim();
    return Boolean(expectedHost && originHost === expectedHost);
  } catch {
    return false;
  }
}

function isValidAdminSession(req: Request): boolean {
  const bearer = extractBearerToken(req);
  const cookieTok = bearer ? null : extractCookieToken(req);
  const rawToken = bearer || cookieTok;
  if (!rawToken) return false;

  // Enforce CSRF check when authenticating via cookie on state-changing requests
  if (!bearer && cookieTok && !isSameOriginOrCustomHeader(req)) {
    return false;
  }

  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = adminSessions.get(tokenHash);
  if (!expiresAt) return false;
  const now = Date.now();
  if (now > expiresAt) {
    adminSessions.delete(tokenHash);
    saveAdminSessions();
    return false;
  }
  // Rolling renewal keeps active admins logged in reliably (refresh file at most once per hour)
  if (expiresAt - now < SESSION_TTL_MS - 1000 * 60 * 60) {
    adminSessions.set(tokenHash, now + SESSION_TTL_MS);
    saveAdminSessions();
  }
  return true;
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  if (!isValidAdminSession(req)) {
    res.status(401).json({ ok: false, error: 'Admin authorization required' });
    return;
  }
  next();
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\x00-\x1F\x7F]/g, '').trim().slice(0, maxLen);
}

function isValidReceiptImage(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false;
  if (value.length > MAX_RECEIPT_DATA_URL_LEN) return false;
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function buildSafeHostedCheckoutUrl(order: MerchantOrder): {
  hostedGatewayConfigured: boolean;
  checkoutUrl?: string;
} {
  const baseRaw = (process.env.HOSTED_CHECKOUT_URL || '').trim();
  if (!baseRaw) return { hostedGatewayConfigured: false };

  try {
    const parsed = new URL(baseRaw);
    if (parsed.protocol !== 'https:') {
      return { hostedGatewayConfigured: false };
    }
    const appUrlRaw = (process.env.APP_URL || '').trim();
    const returnUrl = appUrlRaw && /^https?:\/\//i.test(appUrlRaw)
      ? `${appUrlRaw.replace(/\/+$/, '')}/api/payments/return?orderId=${encodeURIComponent(order.orderId)}`
      : '';
    parsed.searchParams.set('orderId', order.orderId);
    parsed.searchParams.set('amount', order.amount.toFixed(2));
    parsed.searchParams.set('currency', 'MYR');
    parsed.searchParams.set('method', order.provider);
    if (returnUrl) {
      parsed.searchParams.set('returnUrl', returnUrl);
    }
    return {
      hostedGatewayConfigured: true,
      checkoutUrl: parsed.toString(),
    };
  } catch {
    return { hostedGatewayConfigured: false };
  }
}

function publicOrder(order: MerchantOrder, includeReceipt = false) {
  const hosted = buildSafeHostedCheckoutUrl(order);
  return {
    orderId: order.orderId,
    requestId: order.requestId,
    userId: order.userId,
    amount: order.amount,
    gatewayId: order.gatewayId,
    gatewayName: order.gatewayName,
    provider: order.provider,
    accountName: order.accountName,
    accountNumber: order.accountNumber,
    status: order.status,
    reference: order.reference,
    hasReceipt: Boolean(order.receiptImage),
    ...(includeReceipt && order.receiptImage ? { receiptImage: order.receiptImage } : {}),
    createdAt: order.createdAt,
    expiresAt: order.expiresAt,
    updatedAt: order.updatedAt,
    paidAt: order.paidAt,
    credited: order.credited,
    approvalSource: order.approvalSource,
    providerRef: order.providerRef,
    userWalletCreditedAt: order.userWalletCreditedAt,
    remainingSeconds:
      order.status === 'created'
        ? Math.max(0, Math.ceil((order.expiresAt - Date.now()) / 1000))
        : 0,
    hostedGatewayConfigured: hosted.hostedGatewayConfigured,
    ...(hosted.checkoutUrl ? { checkoutUrl: hosted.checkoutUrl } : {}),
  };
}

function emitOrderUpdate(order: MerchantOrder): void {
  const subs = orderStreams.get(order.orderId);
  if (!subs || subs.size === 0) return;
  const payload = JSON.stringify({
    type: 'order_update',
    order: publicOrder(order, false),
    serverNow: Date.now(),
  });
  for (const res of subs) {
    try {
      res.write(`data: ${payload}\n\n`);
    } catch {
      subs.delete(res);
    }
  }
}

function sweepExpiredOrders(): boolean {
  const now = Date.now();
  let changed = false;
  for (const order of ordersMap.values()) {
    if (order.status === 'created' && now >= order.expiresAt) {
      order.status = 'expired';
      order.updatedAt = now;
      changed = true;
      emitOrderUpdate(order);
    }
  }
  for (const [key, bucket] of rateBuckets.entries()) {
    if (now >= bucket.resetAt) {
      rateBuckets.delete(key);
    }
  }
  if (changed) {
    saveOrders();
  }
  return changed;
}

function verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean {
  const secret = (process.env.MERCHANT_WEBHOOK_SECRET || '').trim();
  if (!secret || !signatureHeader) return false;
  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(rawBody, 'utf8')
    .digest('hex');
  const provided = signatureHeader.trim().replace(/^sha256=/i, '');
  if (!/^[a-fA-F0-9]{64}$/.test(provided)) return false;
  const a = Buffer.from(expectedHex, 'hex');
  const b = Buffer.from(provided.toLowerCase(), 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

loadOrders();
loadAdminSessions();
sweepExpiredOrders();
const expiryInterval = setInterval(sweepExpiredOrders, 10_000);
expiryInterval.unref?.();

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);

  // Capture raw JSON body for HMAC webhook signature verification
  app.use(
    express.json({
      limit: '1.5mb',
      verify: (req, _res, buf) => {
        (req as RawBodyRequest).rawBody = buf.toString('utf8');
      },
    })
  );

  // Security headers for API responses (no X-Frame-Options so iframe preview works)
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // ---------------- Health Check ----------------
  app.get('/api/payments/health', (_req, res) => {
    let hostedGatewayConfigured = false;
    try {
      const raw = (process.env.HOSTED_CHECKOUT_URL || '').trim();
      if (raw) {
        hostedGatewayConfigured = new URL(raw).protocol === 'https:';
      }
    } catch {
      hostedGatewayConfigured = false;
    }
    res.json({
      ok: true,
      mode: 'merchant-backend',
      provider: process.env.MERCHANT_PROVIDER || 'duitnow-merchant',
      webhookConfigured: Boolean((process.env.MERCHANT_WEBHOOK_SECRET || '').trim()),
      apiKeyConfigured: Boolean((process.env.MERCHANT_API_KEY || '').trim()),
      hostedGatewayConfigured,
      serverNow: Date.now(),
    });
  });

  // ---------------- Safe Hosted Gateway Return Callback ----------------
  // Never trusts query-param payment status; redirects to SPA which verifies order on server.
  app.get('/api/payments/return', (req, res) => {
    const orderId = sanitizeText(req.query.orderId || req.query.order_id, 64);
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.redirect(302, '/');
      return;
    }
    res.redirect(302, `/?payment_order=${encodeURIComponent(orderId)}`);
  });

  // ---------------- Admin Auth Status / Claim / Login ----------------
  app.get('/api/payments/admin/status', (req, res) => {
    const envConfigured = Boolean((process.env.ADMIN_PASSCODE || '').trim());
    const claimed = Boolean(readAdminAuthStore());
    res.json({
      ok: true,
      envConfigured,
      claimed: envConfigured || claimed,
      authenticated: isValidAdminSession(req),
      webhookConfigured: Boolean((process.env.MERCHANT_WEBHOOK_SECRET || '').trim()),
      provider: process.env.MERCHANT_PROVIDER || 'duitnow-merchant',
    });
  });

  // One-time first-run password setup (locked permanently once claimed or when ADMIN_PASSCODE env is set)
  app.post('/api/payments/admin/claim', (req, res) => {
    if (!checkRateLimit('admin_claim', getClientIp(req), 10, 15 * 60_000)) {
      res.status(429).json({
        ok: false,
        error: 'Too many setup attempts. Please wait a few minutes and try again.',
      });
      return;
    }
    if ((process.env.ADMIN_PASSCODE || '').trim()) {
      res.status(409).json({
        ok: false,
        error: 'Admin passcode is managed by environment secret.',
      });
      return;
    }
    if (readAdminAuthStore()) {
      res.status(409).json({
        ok: false,
        error: 'Admin password already claimed. Please sign in.',
      });
      return;
    }

    const passcode = sanitizeText(req.body?.passcode, 128);
    if (passcode.length < 4) {
      res.status(400).json({
        ok: false,
        error: 'Please choose a passcode with at least 4 characters.',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasswordScrypt(passcode, salt);
    writeJsonAtomic(ADMIN_AUTH_FILE, {
      salt,
      hash,
      claimedAt: Date.now(),
    });

    const token = createAdminSession(res);
    res.status(201).json({ ok: true, token });
  });

  app.post('/api/payments/admin/session', (req, res) => {
    const ip = getClientIp(req);
    if (!checkRateLimit('admin_login', ip, 15, 15 * 60_000)) {
      res.status(429).json({
        ok: false,
        error: 'Too many login attempts. Please wait a few minutes and try again.',
      });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (!verifyAdminPassword(passcode)) {
      res.status(401).json({ ok: false, error: 'Invalid admin passcode.' });
      return;
    }
    clearRateLimit('admin_login', ip);
    const token = createAdminSession(res);
    res.json({ ok: true, token });
  });

  app.post('/api/payments/admin/logout', (req, res) => {
    const bearer = extractBearerToken(req);
    const cookieTok = extractCookieToken(req);
    if (bearer) adminSessions.delete(hashSessionToken(bearer));
    if (cookieTok) adminSessions.delete(hashSessionToken(cookieTok));
    saveAdminSessions();
    clearAdminSessionCookie(res);
    res.json({ ok: true });
  });

  // ---------------- Create Authoritative Merchant Order ----------------
  app.post('/api/payments/orders', (req, res) => {
    if (!checkRateLimit('create_order', getClientIp(req), 30, 5 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many order requests. Please slow down.' });
      return;
    }
    sweepExpiredOrders();

    const orderId = sanitizeText(req.body?.orderId, 64);
    const userId = sanitizeText(req.body?.userId, 40);
    const rawAmount = Number(req.body?.amount);
    const gatewayId = sanitizeText(req.body?.gatewayId, 64);
    const gatewayName = sanitizeText(req.body?.gatewayName, 80);
    const providerRaw = sanitizeText(req.body?.provider, 20).toLowerCase() as GatewayProvider;
    const accountName = sanitizeText(req.body?.accountName, 100);
    const accountNumber = sanitizeText(req.body?.accountNumber, 64);
    const rawTtl = Number(req.body?.ttlSeconds);
    const ttlSeconds = Number.isFinite(rawTtl)
      ? Math.max(60, Math.min(3600, Math.round(rawTtl)))
      : 600;

    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      return;
    }
    if (!USER_ID_REGEX.test(userId)) {
      res.status(400).json({ ok: false, error: 'Invalid userId format.' });
      return;
    }
    if (!Number.isFinite(rawAmount) || rawAmount <= 0 || rawAmount > 1_000_000) {
      res.status(400).json({ ok: false, error: 'Amount must be a positive number.' });
      return;
    }

    const existing = ordersMap.get(orderId);
    if (existing) {
      if (existing.userId !== userId) {
        res.status(409).json({ ok: false, error: 'Order ID already exists.' });
        return;
      }
      res.json({ ok: true, order: publicOrder(existing, false), serverNow: Date.now() });
      return;
    }

    pruneOrdersMap();
    const now = Date.now();
    const order: MerchantOrder = {
      orderId,
      requestId: `REQ-${now}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
      userId,
      amount: Number(rawAmount.toFixed(2)),
      gatewayId: gatewayId || 'gw-default',
      gatewayName: gatewayName || 'DuitNow QR',
      provider: ALLOWED_PROVIDERS.has(providerRaw) ? providerRaw : 'duitnow',
      accountName: accountName || 'Merchant',
      accountNumber: accountNumber || '-',
      status: 'created',
      reference: `MERCH-${orderId}`,
      createdAt: now,
      expiresAt: now + ttlSeconds * 1000,
      updatedAt: now,
      credited: false,
    };

    ordersMap.set(orderId, order);
    saveOrders();
    res.status(201).json({ ok: true, order: publicOrder(order, false), serverNow: now });
  });

  // ---------------- Read Single Order Status ----------------
  app.get('/api/payments/orders/:orderId', (req, res) => {
    sweepExpiredOrders();
    const orderId = sanitizeText(req.params.orderId, 64);
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      return;
    }
    const order = ordersMap.get(orderId);
    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }
    res.json({ ok: true, order: publicOrder(order, false), serverNow: Date.now() });
  });

  // ---------------- List Orders (User-Scoped or Admin-Authenticated) ----------------
  app.get('/api/payments/orders', (req, res) => {
    sweepExpiredOrders();
    const isAdmin = isValidAdminSession(req);
    const requestedUserId = sanitizeText(req.query.userId, 40);

    if (!isAdmin && !USER_ID_REGEX.test(requestedUserId)) {
      res.status(401).json({ ok: false, error: 'Admin auth or valid userId is required.' });
      return;
    }

    const list = Array.from(ordersMap.values())
      .filter((order) => (isAdmin ? true : order.userId === requestedUserId))
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, isAdmin ? 200 : 50)
      .map((order) => publicOrder(order, isAdmin));

    res.json({ ok: true, orders: list, serverNow: Date.now() });
  });

  // ---------------- Real-Time SSE Stream for Checkout ----------------
  app.get('/api/payments/orders/:orderId/stream', (req, res) => {
    sweepExpiredOrders();
    const orderId = sanitizeText(req.params.orderId, 64);
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      return;
    }
    const order = ordersMap.get(orderId);
    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }

    let subs = orderStreams.get(orderId);
    if ((subs && subs.size >= MAX_STREAMS_PER_ORDER) || totalActiveStreams() >= MAX_TOTAL_STREAMS) {
      res.status(429).json({ ok: false, error: 'Too many live listeners open.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    if (!subs) {
      subs = new Set();
      orderStreams.set(orderId, subs);
    }
    subs.add(res);

    // Send immediate authoritative snapshot
    res.write(
      `data: ${JSON.stringify({
        type: 'order_snapshot',
        order: publicOrder(order, false),
        serverNow: Date.now(),
      })}\n\n`
    );

    const ping = setInterval(() => {
      try {
        res.write(`: ping ${Date.now()}\n\n`);
      } catch {
        clearInterval(ping);
      }
    }, 15_000);

    req.on('close', () => {
      clearInterval(ping);
      subs?.delete(res);
      if (subs && subs.size === 0) {
        orderStreams.delete(orderId);
      }
    });
  });

  // ---------------- User Claims Payment ("I Have Paid" -> ALWAYS Pending!) ----------------
  app.post('/api/payments/orders/:orderId/claim', (req, res) => {
    if (!checkRateLimit('claim_order', getClientIp(req), 30, 5 * 60_000)) {
      res.status(429).json({ ok: false, error: 'Too many requests. Please wait a moment.' });
      return;
    }
    sweepExpiredOrders();
    const orderId = sanitizeText(req.params.orderId, 64);
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      return;
    }
    const order = ordersMap.get(orderId);
    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }
    const claimedBy = sanitizeText(req.body?.userId, 40);
    if (claimedBy && claimedBy !== order.userId) {
      res.status(403).json({ ok: false, error: 'Order belongs to another member.' });
      return;
    }

    if (order.status === 'paid') {
      res.json({ ok: true, order: publicOrder(order, false), serverNow: Date.now() });
      return;
    }
    if (order.status === 'expired' || order.status === 'cancelled' || order.status === 'rejected') {
      res.status(409).json({
        ok: false,
        error: `Order is already ${order.status}. Please create a new deposit order.`,
        order: publicOrder(order, false),
      });
      return;
    }

    const refInput = sanitizeText(req.body?.reference, 80);
    if (refInput.length >= 3) {
      order.reference = refInput;
    }
    if (isValidReceiptImage(req.body?.receiptImage)) {
      order.receiptImage = req.body.receiptImage;
    }

    order.status = 'pending';
    order.updatedAt = Date.now();
    saveOrders();
    emitOrderUpdate(order);

    res.json({ ok: true, order: publicOrder(order, false), serverNow: Date.now() });
  });

  // ---------------- User Cancels Unpaid Order ----------------
  app.post('/api/payments/orders/:orderId/cancel', (req, res) => {
    sweepExpiredOrders();
    const orderId = sanitizeText(req.params.orderId, 64);
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      return;
    }
    const order = ordersMap.get(orderId);
    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }
    const actor = sanitizeText(req.body?.userId, 40);
    if (actor && actor !== order.userId) {
      res.status(403).json({ ok: false, error: 'Order belongs to another member.' });
      return;
    }
    if (order.status === 'created') {
      order.status = 'cancelled';
      order.updatedAt = Date.now();
      saveOrders();
      emitOrderUpdate(order);
    }
    res.json({ ok: true, order: publicOrder(order, false), serverNow: Date.now() });
  });

  // ---------------- Acknowledge Wallet Credit (Prevents Double-Credit) ----------------
  app.post('/api/payments/orders/:orderId/ack-credit', (req, res) => {
    const orderId = sanitizeText(req.params.orderId, 64);
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      return;
    }
    const order = ordersMap.get(orderId);
    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }
    const actor = sanitizeText(req.body?.userId, 40);
    if (actor && actor !== order.userId) {
      res.status(403).json({ ok: false, error: 'Order belongs to another member.' });
      return;
    }
    if (order.status !== 'paid') {
      res.status(409).json({ ok: false, error: 'Order is not paid yet.' });
      return;
    }
    if (!order.userWalletCreditedAt) {
      order.userWalletCreditedAt = Date.now();
      order.updatedAt = Date.now();
      saveOrders();
    }
    res.json({ ok: true, order: publicOrder(order, false), serverNow: Date.now() });
  });

  // ---------------- Admin Approve / Reject (Authoritative Server Transition) ----------------
  app.post('/api/payments/admin/orders/:orderId/approve', requireAdminAuth, (req, res) => {
    sweepExpiredOrders();
    const orderId = sanitizeText(req.params.orderId, 64);
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      return;
    }
    const order = ordersMap.get(orderId);
    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }
    if (order.status === 'paid' && order.credited) {
      res.json({ ok: true, alreadyPaid: true, order: publicOrder(order, true) });
      return;
    }
    if (order.status === 'rejected' || order.status === 'cancelled') {
      res.status(409).json({
        ok: false,
        error: `Cannot approve order in ${order.status} status.`,
      });
      return;
    }

    const now = Date.now();
    order.status = 'paid';
    order.credited = true;
    order.paidAt = now;
    order.updatedAt = now;
    order.approvalSource = 'admin';
    saveOrders();
    emitOrderUpdate(order);

    res.json({ ok: true, order: publicOrder(order, true), serverNow: now });
  });

  app.post('/api/payments/admin/orders/:orderId/reject', requireAdminAuth, (req, res) => {
    sweepExpiredOrders();
    const orderId = sanitizeText(req.params.orderId, 64);
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      return;
    }
    const order = ordersMap.get(orderId);
    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }
    if (order.status === 'paid') {
      res.status(409).json({ ok: false, error: 'Paid order cannot be rejected.' });
      return;
    }

    order.status = 'rejected';
    order.updatedAt = Date.now();
    saveOrders();
    emitOrderUpdate(order);

    res.json({ ok: true, order: publicOrder(order, true), serverNow: Date.now() });
  });

  // ---------------- Real Merchant Gateway Webhook (HMAC-SHA256 Verified) ----------------
  app.post('/api/payments/webhook', (req, res) => {
    if (!(process.env.MERCHANT_WEBHOOK_SECRET || '').trim()) {
      res.status(503).json({
        ok: false,
        error: 'MERCHANT_WEBHOOK_SECRET is not configured on the server.',
      });
      return;
    }

    const rawBody = (req as RawBodyRequest).rawBody || '';
    const signature = String(req.headers['x-merchant-signature'] || '');
    if (!verifyWebhookSignature(rawBody, signature)) {
      res.status(401).json({ ok: false, error: 'Invalid webhook signature.' });
      return;
    }

    const orderId = sanitizeText(req.body?.orderId, 64);
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ ok: false, error: 'Invalid orderId format.' });
      return;
    }
    const statusRaw = sanitizeText(req.body?.status, 24).toLowerCase();
    const paidAmount = Number(req.body?.amount);
    const providerRef = sanitizeText(req.body?.providerRef, 80);

    const order = ordersMap.get(orderId);
    if (!order) {
      res.status(404).json({ ok: false, error: 'Order not found.' });
      return;
    }

    if (order.status === 'paid' && order.credited) {
      res.json({ ok: true, idempotent: true, orderId });
      return;
    }

    if (statusRaw === 'paid' || statusRaw === 'success' || statusRaw === 'completed') {
      if (!Number.isFinite(paidAmount) || Math.abs(paidAmount - order.amount) >= 0.01) {
        res.status(400).json({ ok: false, error: 'Paid amount mismatch.' });
        return;
      }
      const now = Date.now();
      order.status = 'paid';
      order.credited = true;
      order.paidAt = now;
      order.updatedAt = now;
      order.approvalSource = 'webhook';
      if (providerRef) order.providerRef = providerRef;
      saveOrders();
      emitOrderUpdate(order);
      res.json({ ok: true, orderId, status: 'paid' });
      return;
    }

    if (statusRaw === 'failed' || statusRaw === 'rejected' || statusRaw === 'expired') {
      order.status = statusRaw === 'expired' ? 'expired' : 'rejected';
      order.updatedAt = Date.now();
      if (providerRef) order.providerRef = providerRef;
      saveOrders();
      emitOrderUpdate(order);
      res.json({ ok: true, orderId, status: order.status });
      return;
    }

    res.status(400).json({ ok: false, error: 'Unsupported webhook status.' });
  });

  // ---------------- Frontend Middleware / Static Serving ----------------
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ ok: false, error: 'API route not found.' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Safety error handler prevents malformed JSON/oversized payloads from crashing or leaking internals
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return;
    const errObj = err as { status?: number; type?: string; message?: string } | null;
    if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
      res.status(413).json({ ok: false, error: 'Request payload is too large.' });
      return;
    }
    if (err instanceof SyntaxError || errObj?.type === 'entity.parse.failed' || errObj?.status === 400) {
      res.status(400).json({ ok: false, error: 'Invalid JSON payload.' });
      return;
    }
    console.error('[RGF Server Error]', errObj?.message || err);
    res.status(500).json({ ok: false, error: 'Unexpected server error. Please try again.' });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`RGF Merchant Server listening on http://localhost:${PORT}`);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('[RGF Server] Unhandled promise rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[RGF Server] Uncaught exception:', err);
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
