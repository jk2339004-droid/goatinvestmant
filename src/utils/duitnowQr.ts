import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { GatewayProvider, PaymentGateway } from '../types/rgf';

interface EmvTag {
  tag: string;
  value: string;
}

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

export function isEmvCoPayload(payload: string): boolean {
  const trimmed = payload.trim();
  return trimmed.startsWith('000201') && trimmed.length >= 24;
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

export function buildDynamicDuitNowPayload(
  gateway: PaymentGateway,
  amount: number,
  orderRef?: string
): string {
  const formattedAmount = Math.max(0.01, amount).toFixed(2);
  const rawBase = (gateway.duitnowPayload || '').trim();

  if (isEmvCoPayload(rawBase)) {
    const parsed = parseEmvTags(rawBase).filter((t) => t.tag !== '63');
    if (parsed.length >= 3) {
      const updated = parsed.map((item) => {
        if (item.tag === '01') return { tag: '01', value: '12' }; // Dynamic QR with fixed amount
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
  const cleanAccount = (gateway.accountNumber || '202601095647').replace(/[^A-Za-z0-9]/g, '').slice(0, 24) || '202601095647';
  const cleanMerchant = (gateway.accountName || 'RGF ROYAL GOAT FARM').replace(/[^\x20-\x7E]/g, '').slice(0, 25) || 'RGF ROYAL GOAT FARM';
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
    tlv('60', 'Kuala Lumpur') +
    tlv('62', additional62) +
    '6304';

  return `${body}${crc16Ccitt(body)}`;
}

export function getGatewayQrColor(provider: GatewayProvider): string {
  switch (provider) {
    case 'duitnow':
      return '#B9104B'; // DuitNow Crimson/Magenta high contrast
    case 'tng':
      return '#004B9A'; // Touch 'n Go Deep Blue high contrast
    case 'maybank':
      return '#111827'; // Sharp Charcoal for MAE Yellow/Gold frame
    case 'boost':
      return '#B91C1C';
    default:
      return '#14532D';
  }
}

export async function renderQrCodeDataUrl(
  payload: string,
  provider: GatewayProvider
): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 360,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: getGatewayQrColor(provider),
      light: '#FFFFFF',
    },
  });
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

  // 1. Decode using full-resolution offscreen canvas for best jsQR accuracy
  const decodeCanvas = document.createElement('canvas');
  const maxDecodeDim = 1000;
  const decodeScale = Math.min(1, maxDecodeDim / Math.max(img.width, img.height));
  decodeCanvas.width = Math.max(1, Math.round(img.width * decodeScale));
  decodeCanvas.height = Math.max(1, Math.round(img.height * decodeScale));
  const dCtx = decodeCanvas.getContext('2d');
  let decodedPayload: string | null = null;
  if (dCtx) {
    dCtx.drawImage(img, 0, 0, decodeCanvas.width, decodeCanvas.height);
    const imgData = dCtx.getImageData(0, 0, decodeCanvas.width, decodeCanvas.height);
    const qrResult = jsQR(imgData.data, imgData.width, imgData.height, {
      inversionAttempts: 'attemptBoth',
    });
    if (qrResult?.data) {
      decodedPayload = qrResult.data.trim();
    }
  }

  // 2. Store reasonably sized image dataURL so localStorage never overflows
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
