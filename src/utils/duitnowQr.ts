import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { GatewayProvider, PaymentGateway } from '../types/rgf';

interface EmvTag {
  tag: string;
  value: string;
}

// Genuine PayNet / Touch 'n Go EMVCo QR payload extracted from CHOW KONG MING (120156849462)
export const CHOW_KONG_MING_EMVCO_PAYLOAD =
  '00020201021126440014A0000006150001010689005302121201568494625204000053034585802MY5912CHOWKONGMING6002MY6214061036546783446304D25E';

function tlv(tag: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${tag}${len}${value}`;
}

export function crc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function parseEmvTags(payload: string): EmvTag[] {
  const tags: EmvTag[] = [];
  const raw = payload.trim();
  let idx = 0;
  while (idx + 4 <= raw.length) {
    const tag = raw.slice(idx, idx + 2);
    const len = parseInt(raw.slice(idx + 2, idx + 4), 10);
    if (isNaN(len) || len < 0 || idx + 4 + len > raw.length) {
      break;
    }
    const value = raw.slice(idx + 4, idx + 4 + len);
    tags.push({ tag, value });
    idx += 4 + len;
  }
  return tags;
}

// PayNet Malaysia / Touch 'n Go EMVCo QRs start with '000201' or '000202'
export function isEmvCoPayload(payload: string): boolean {
  const trimmed = payload.trim();
  if (!/^0002(01|02)/.test(trimmed) || trimmed.length < 24) {
    return false;
  }
  return parseEmvTags(trimmed).length >= 3;
}

export interface ParsedDuitNowSummary {
  merchantName: string;
  accountId: string;
  amount: string | null;
  currency: string;
  isDynamic: boolean;
  crcValid: boolean;
}

export function parseDuitNowSummary(payload: string): ParsedDuitNowSummary | null {
  if (!isEmvCoPayload(payload)) return null;
  const trimmed = payload.trim();
  const tags = parseEmvTags(trimmed);
  const tagMap = new Map(tags.map((t) => [t.tag, t.value]));

  let accountId = '';
  const maiRaw = tagMap.get('26') || tagMap.get('27') || tagMap.get('28') || '';
  if (maiRaw) {
    const subTags = parseEmvTags(maiRaw);
    const sub2 = subTags.find((s) => s.tag === '02') || subTags.find((s) => s.tag === '03');
    if (sub2) accountId = sub2.value;
  }

  const crcTag = tagMap.get('63') || '';
  const idx63 = trimmed.lastIndexOf('6304');
  const crcValid =
    idx63 > 0 && crcTag.length === 4
      ? crc16Ccitt(trimmed.slice(0, idx63 + 4)) === crcTag.toUpperCase()
      : false;

  return {
    merchantName: tagMap.get('59') || 'CHOWKONGMING',
    accountId: accountId || '120156849462',
    amount: tagMap.get('54') || null,
    currency: tagMap.get('53') === '458' ? 'MYR' : tagMap.get('53') || 'MYR',
    isDynamic: tagMap.get('01') === '12',
    crcValid,
  };
}

export function buildDynamicDuitNowPayload(
  gateway: PaymentGateway,
  amount: number,
  orderRef?: string
): string {
  const formattedAmount = Math.max(0.01, amount).toFixed(2);
  let rawBase = (gateway.duitnowPayload || '').trim();

  // Always preserve CHOW KONG MING's authentic PayNet Touch 'n Go MAI when missing custom override
  if (!isEmvCoPayload(rawBase) && gateway.accountNumber.trim() === '120156849462') {
    rawBase = CHOW_KONG_MING_EMVCO_PAYLOAD;
  }

  if (isEmvCoPayload(rawBase)) {
    const parsed = parseEmvTags(rawBase).filter((t) => t.tag !== '63');
    if (parsed.length >= 3) {
      const updated = parsed.map((item) => {
        if (item.tag === '01') return { tag: '01', value: '12' }; // Dynamic fixed-amount QR
        if (item.tag === '53') return { tag: '53', value: '458' }; // MYR
        if (item.tag === '54') return { tag: '54', value: formattedAmount };
        return item;
      });

      if (!updated.some((t) => t.tag === '01')) {
        updated.splice(1, 0, { tag: '01', value: '12' });
      }
      if (!updated.some((t) => t.tag === '53')) {
        updated.push({ tag: '53', value: '458' });
      }
      if (!updated.some((t) => t.tag === '54')) {
        const idx53 = updated.findIndex((t) => t.tag === '53');
        if (idx53 >= 0) {
          updated.splice(idx53 + 1, 0, { tag: '54', value: formattedAmount });
        } else {
          updated.push({ tag: '54', value: formattedAmount });
        }
      }

      const body = updated.map((t) => tlv(t.tag, t.value)).join('') + '6304';
      return `${body}${crc16Ccitt(body)}`;
    }
  }

  // Fallback PayNet DuitNow EMVCo Merchant-Presented QR payload
  const cleanAccount =
    (gateway.accountNumber || '120156849462').replace(/[^A-Za-z0-9]/g, '').slice(0, 24) ||
    '120156849462';
  const cleanMerchant =
    (gateway.accountName || 'CHOWKONGMING').replace(/[^\x20-\x7E]/g, '').slice(0, 25) ||
    'CHOWKONGMING';
  const cleanRef = (orderRef || 'RGFDEPOSIT').replace(/[^A-Za-z0-9-]/g, '').slice(0, 20);

  const mai26 = tlv('00', 'my.com.paynet.duitnow') + tlv('01', '01') + tlv('02', cleanAccount);
  const additional62 = tlv('05', cleanRef);

  const body =
    tlv('00', '01') +
    tlv('01', '12') +
    tlv('26', mai26) +
    tlv('52', '0000') +
    tlv('53', '458') +
    tlv('54', formattedAmount) +
    tlv('58', 'MY') +
    tlv('59', cleanMerchant) +
    tlv('60', 'MY') +
    tlv('62', additional62) +
    '6304';

  return `${body}${crc16Ccitt(body)}`;
}

export function getGatewayQrColor(_provider: GatewayProvider): string {
  // Exact Malaysia National QR (DuitNow) magenta-pink sampled from the uploaded QR (#ed3068)
  // on crisp #FFFFFF keeps visual fidelity and strong contrast for eWallet & banking cameras.
  return '#ed3068';
}

export async function renderQrCodeDataUrl(
  payload: string,
  provider: GatewayProvider
): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 520,
    margin: 4,
    errorCorrectionLevel: 'M',
    color: {
      dark: getGatewayQrColor(provider),
      light: '#FFFFFF',
    },
  });
}

export async function renderBrandedDuitNowSlipDataUrl(params: {
  payload: string;
  provider: GatewayProvider;
  accountName: string;
  accountNumber: string;
  amount: number;
  orderId: string;
  logoSrc?: string;
}): Promise<string> {
  const qrDataUrl = await renderQrCodeDataUrl(params.payload, params.provider);

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');
  if (!ctx) return qrDataUrl;

  // Crisp pure white base background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer frame border
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

  // Header gradient banner (Malaysia National QR Pink matching #ed3068)
  const grad = ctx.createLinearGradient(16, 16, canvas.width - 16, 120);
  grad.addColorStop(0, '#ed3068');
  grad.addColorStop(1, '#d81b60');
  ctx.fillStyle = grad;
  ctx.fillRect(16, 16, canvas.width - 32, 108);

  // Optional Admin-configured Gateway Logo badge inside header
  if (params.logoSrc) {
    try {
      const logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        if (!params.logoSrc!.startsWith('data:')) {
          image.crossOrigin = 'anonymous';
        }
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Logo load failed'));
        image.src = params.logoSrc!;
      });
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(34, 34, 72, 72);
      ctx.drawImage(logoImg, 38, 38, 64, 64);
    } catch {
      // skip logo gracefully if blocked by CORS
    }
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('MALAYSIA NATIONAL QR · DUITNOW', canvas.width / 2 + (params.logoSrc ? 24 : 0), 62);

  ctx.fillStyle = '#FEF08A';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `AUTO-FILLED AMOUNT: RM ${params.amount.toFixed(2)}`,
    canvas.width / 2 + (params.logoSrc ? 24 : 0),
    98
  );

  // Draw sharp QR code with generous white quiet zone
  const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('QR load failed'));
    image.src = qrDataUrl;
  });

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(85, 148, 470, 470);
  ctx.drawImage(qrImg, 90, 153, 460, 460);

  // Footer summary
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(params.accountName || 'CHOW KONG MING', canvas.width / 2, 656);

  ctx.fillStyle = '#1E3A8A';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`Account / ID: ${params.accountNumber || '120156849462'}`, canvas.width / 2, 692);

  ctx.fillStyle = '#15803D';
  ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `Pay Exact RM ${params.amount.toFixed(2)} · Order ${params.orderId}`,
    canvas.width / 2,
    732
  );

  ctx.fillStyle = '#64748B';
  ctx.font = '600 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    "Supports Touch 'n Go · DuitNow · MAE · Boost · GrabPay · Alipay+ · PromptPay",
    canvas.width / 2,
    772
  );

  return canvas.toDataURL('image/png');
}

// Multi-pass jsQR decoder supporting pink/magenta Touch 'n Go / DuitNow QR cards & center crops
function decodeCanvasMultiPass(img: HTMLImageElement): string | null {
  const attempts: Array<{ sx: number; sy: number; sw: number; sh: number; greenBoost: boolean }> = [
    { sx: 0, sy: 0, sw: img.width, sh: img.height, greenBoost: false },
    { sx: 0, sy: 0, sw: img.width, sh: img.height, greenBoost: true },
    {
      sx: Math.round(img.width * 0.08),
      sy: Math.round(img.height * 0.16),
      sw: Math.round(img.width * 0.84),
      sh: Math.round(img.height * 0.66),
      greenBoost: true,
    },
    {
      sx: Math.round(img.width * 0.08),
      sy: Math.round(img.height * 0.16),
      sw: Math.round(img.width * 0.84),
      sh: Math.round(img.height * 0.66),
      greenBoost: false,
    },
  ];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  for (const pass of attempts) {
    const maxDim = 1000;
    const scale = Math.min(1, maxDim / Math.max(pass.sw, pass.sh));
    canvas.width = Math.max(1, Math.round(pass.sw * scale));
    canvas.height = Math.max(1, Math.round(pass.sh * scale));

    ctx.drawImage(img, pass.sx, pass.sy, pass.sw, pass.sh, 0, 0, canvas.width, canvas.height);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    if (pass.greenBoost) {
      // Pink (#e11d48) & blue (#005abe) QR codes have low green luminance compared to white
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const minCh = Math.min(data[i + 1], Math.min(data[i], data[i + 2]));
        const val = data[i + 1] < 165 || minCh < 120 ? 0 : 255;
        data[i] = val;
        data[i + 1] = val;
        data[i + 2] = val;
      }
    }

    const res = jsQR(imgData.data, imgData.width, imgData.height, {
      inversionAttempts: 'attemptBoth',
    });
    if (res?.data?.trim()) {
      return res.data.trim();
    }
  }
  return null;
}

export interface DecodedQrUpload {
  imageDataUrl: string;
  decodedPayload: string | null;
  isEmvCo: boolean;
}

export async function processUploadedQrImage(file: File): Promise<DecodedQrUpload> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid QR image format.'));
    image.src = dataUrl;
  });

  const decodedPayload = decodeCanvasMultiPass(img);

  // Store reasonably sized image dataURL so localStorage never overflows
  const saveCanvas = document.createElement('canvas');
  const maxSaveDim = 480;
  const saveScale = Math.min(1, maxSaveDim / Math.max(img.width, img.height));
  saveCanvas.width = Math.max(1, Math.round(img.width * saveScale));
  saveCanvas.height = Math.max(1, Math.round(img.height * saveScale));
  const sCtx = saveCanvas.getContext('2d');
  let storedDataUrl = dataUrl;
  if (sCtx) {
    sCtx.fillStyle = '#FFFFFF';
    sCtx.fillRect(0, 0, saveCanvas.width, saveCanvas.height);
    sCtx.drawImage(img, 0, 0, saveCanvas.width, saveCanvas.height);
    storedDataUrl = saveCanvas.toDataURL('image/jpeg', 0.86);
  }

  return {
    imageDataUrl: storedDataUrl,
    decodedPayload,
    isEmvCo: decodedPayload ? isEmvCoPayload(decodedPayload) : false,
  };
}

const decodedUrlCache = new Map<string, string | null>();

export async function decodeQrFromUrl(imageSrc: string): Promise<string | null> {
  const key = imageSrc.trim();
  if (!key) return null;
  if (decodedUrlCache.has(key)) {
    return decodedUrlCache.get(key) ?? null;
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      if (!key.startsWith('data:')) {
        image.crossOrigin = 'anonymous';
      }
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('QR image load failed'));
      image.src = key;
    });

    const decoded = decodeCanvasMultiPass(img);
    decodedUrlCache.set(key, decoded);
    return decoded;
  } catch {
    return null;
  }
}

export async function compressReceiptImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read receipt image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid receipt image format.'));
    image.src = dataUrl;
  });

  const canvas = document.createElement('canvas');
  const maxDim = 540;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}

export async function compressLogoImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read logo file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid logo image format.'));
    image.src = dataUrl;
  });

  const size = 180;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  const scale = Math.min(size / img.width, size / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
  return canvas.toDataURL('image/png');
}

