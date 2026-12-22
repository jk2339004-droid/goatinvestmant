export interface MalaysiaBankOption {
  id: string;
  name: string;
  shortCode: string;
  type: 'bank' | 'ewallet';
  bgColor: string;
  textColor: string;
}

export const MALAYSIA_BANKS_AND_EWALLETS: MalaysiaBankOption[] = [
  { id: 'cimb', name: 'CIMB Bank', shortCode: 'CIMB', type: 'bank', bgColor: '#dc2626', textColor: '#ffffff' },
  { id: 'maybank', name: 'Maybank', shortCode: 'MBB', type: 'bank', bgColor: '#facc15', textColor: '#1f2937' },
  { id: 'public-bank', name: 'Public Bank', shortCode: 'PBB', type: 'bank', bgColor: '#b91c1c', textColor: '#ffffff' },
  { id: 'rhb', name: 'RHB Bank', shortCode: 'RHB', type: 'bank', bgColor: '#0284c7', textColor: '#ffffff' },
  { id: 'hong-leong', name: 'Hong Leong Bank', shortCode: 'HLB', type: 'bank', bgColor: '#1e3a8a', textColor: '#ffffff' },
  { id: 'affin-islamic', name: 'Affin Islamic Bank', shortCode: 'AIB', type: 'bank', bgColor: '#1d4ed8', textColor: '#ffffff' },
  { id: 'bsn', name: 'Bank Simpanan Nasional (BSN)', shortCode: 'BSN', type: 'bank', bgColor: '#0891b2', textColor: '#ffffff' },
  { id: 'boa', name: 'Bank of America', shortCode: 'BOA', type: 'bank', bgColor: '#1e40af', textColor: '#ffffff' },
  { id: 'alliance', name: 'Alliance Bank', shortCode: 'ABMB', type: 'bank', bgColor: '#0f172a', textColor: '#ffffff' },
  { id: 'tng', name: "Touch 'n Go eWallet", shortCode: 'TNG', type: 'ewallet', bgColor: '#005abe', textColor: '#ffffff' },
  { id: 'bank-islam', name: 'Kad Bank Islam', shortCode: 'BIMB', type: 'bank', bgColor: '#be123c', textColor: '#ffffff' },
  { id: 'uob', name: 'Bank UOB', shortCode: 'UOB', type: 'bank', bgColor: '#1d4ed8', textColor: '#ffffff' },
  { id: 'boost', name: 'Boost Bank', shortCode: 'BST', type: 'ewallet', bgColor: '#e11d48', textColor: '#ffffff' },
  { id: 'bank-rakyat', name: 'Bank Kerjasama Rakyat', shortCode: 'BKRM', type: 'bank', bgColor: '#0369a1', textColor: '#ffffff' },
  { id: 'gxbank', name: 'GXBank Berhad', shortCode: 'GX', type: 'bank', bgColor: '#6d28d9', textColor: '#ffffff' },
  { id: 'agro', name: 'Agro Bank', shortCode: 'AGRO', type: 'bank', bgColor: '#b91c1c', textColor: '#ffffff' },
  { id: 'ryt', name: 'RYT Bank', shortCode: 'RYT', type: 'bank', bgColor: '#2563eb', textColor: '#ffffff' },
  { id: 'ambank', name: 'AmBank', shortCode: 'AMB', type: 'bank', bgColor: '#dc2626', textColor: '#fef08a' },
  { id: 'shopeepay', name: 'ShopeePay', shortCode: 'SPAY', type: 'ewallet', bgColor: '#ea580c', textColor: '#ffffff' },
  { id: 'merchantrade', name: 'Merchantrade', shortCode: 'MTR', type: 'ewallet', bgColor: '#15803d', textColor: '#ffffff' },
  { id: 'jpmorgan', name: 'JP Morgan Chase Bank Berhad', shortCode: 'JPM', type: 'bank', bgColor: '#334155', textColor: '#ffffff' },
  { id: 'affin', name: 'Affin Bank', shortCode: 'AFF', type: 'bank', bgColor: '#1e3a8a', textColor: '#ffffff' },
  { id: 'hsbc', name: 'HSBC Bank Malaysia', shortCode: 'HSBC', type: 'bank', bgColor: '#dc2626', textColor: '#ffffff' },
  { id: 'ocbc', name: 'OCBC Bank', shortCode: 'OCBC', type: 'bank', bgColor: '#ef4444', textColor: '#ffffff' },
  { id: 'scb', name: 'Standard Chartered', shortCode: 'SCB', type: 'bank', bgColor: '#0d9488', textColor: '#ffffff' }
];

export function maskAccountNumber(raw: string): string {
  const cleaned = (raw || '').replace(/\s+/g, '');
  if (cleaned.length <= 4) return cleaned;
  if (cleaned.length <= 8) {
    return `${cleaned.slice(0, 2)}****${cleaned.slice(-2)}`;
  }
  return `${cleaned.slice(0, 4)} **** ${cleaned.slice(-4)}`;
}

export function isSafeExternalHttpsUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getBankOptionByName(name?: string): MalaysiaBankOption | undefined {
  if (!name) return undefined;
  const lower = name.trim().toLowerCase();
  return MALAYSIA_BANKS_AND_EWALLETS.find(
    (b) => b.name.toLowerCase() === lower || b.shortCode.toLowerCase() === lower
  );
}
