import type { DepositWithdrawRequest, SiteConfig } from '../types/rgf';

export const CLOSED_DAY_OPTIONS = [
  { index: 0, short: 'Sun', full: 'Sunday', bn: 'রবিবার' },
  { index: 1, short: 'Mon', full: 'Monday', bn: 'সোমবার' },
  { index: 2, short: 'Tue', full: 'Tuesday', bn: 'মঙ্গলবার' },
  { index: 3, short: 'Wed', full: 'Wednesday', bn: 'বুধবার' },
  { index: 4, short: 'Thu', full: 'Thursday', bn: 'বৃহস্পতিবার' },
  { index: 5, short: 'Fri', full: 'Friday', bn: 'শুক্রবার' },
  { index: 6, short: 'Sat', full: 'Saturday', bn: 'শনিবার' }
] as const;

export const DEFAULT_CLOSED_DAYS_OF_WEEK = [0, 6]; // Sunday & Saturday
export const DEFAULT_CLOSED_DAYS_MESSAGE =
  'Weekend Closed Day (Saturday & Sunday). Daily tasks, income, and withdrawals are paused and resume on the next working day.';

const WEEKDAY_MAP: Record<string, number> = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6
};

export function getMalaysiaDayIndex(date: Date = new Date()): number {
  try {
    const shortName = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kuala_Lumpur',
      weekday: 'short'
    })
      .format(date)
      .slice(0, 3)
      .toLowerCase();
    return WEEKDAY_MAP[shortName] ?? date.getDay();
  } catch {
    return date.getDay();
  }
}

export function getMalaysiaDateKey(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kuala_Lumpur',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date);
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

export function hasWithdrawnToday(
  requests: DepositWithdrawRequest[],
  userId: string,
  now: Date = new Date()
): boolean {
  const todayKey = getMalaysiaDateKey(now);
  return requests.some((r) => {
    if (r.type !== 'withdraw' || r.userId !== userId || r.status === 'rejected') {
      return false;
    }
    if (r.dateKey) {
      return r.dateKey === todayKey;
    }
    // Support legacy withdraw requests via REQ-<epochMs>
    const match = /^REQ-(\d{12,})$/.exec(r.id || '');
    if (match) {
      const ts = Number(match[1]);
      if (Number.isFinite(ts) && ts > 0) {
        return getMalaysiaDateKey(new Date(ts)) === todayKey;
      }
    }
    return false;
  });
}

export interface ClosedDayStatus {
  enabled: boolean;
  dayIndex: number;
  dayName: string;
  closedDays: number[];
  closedDaysLabel: string;
  nextOpenDayName: string;
  isScheduledClosed: boolean;
  isForcedClosed: boolean;
  isClosedNow: boolean;
  incomeBlocked: boolean;
  withdrawBlocked: boolean;
  message: string;
}

export function getClosedDayStatus(
  siteConfig: SiteConfig,
  now: Date = new Date()
): ClosedDayStatus {
  const enabled = siteConfig.closedDaysEnabled !== false;
  const closedDays = Array.isArray(siteConfig.closedDaysOfWeek)
    ? Array.from(
        new Set(
          siteConfig.closedDaysOfWeek
            .map((d) => Number(d))
            .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        )
      )
    : DEFAULT_CLOSED_DAYS_OF_WEEK;

  const dayIndex = getMalaysiaDayIndex(now);
  const dayName = CLOSED_DAY_OPTIONS[dayIndex]?.full || 'Today';
  const isScheduledClosed = enabled && closedDays.includes(dayIndex);
  const isForcedClosed = Boolean(siteConfig.closedDaysForceNow);
  const isClosedNow = isForcedClosed || isScheduledClosed;

  const blockIncome = siteConfig.closedDaysBlockIncome !== false;
  const blockWithdraw = siteConfig.closedDaysBlockWithdraw !== false;

  const closedDaysLabel =
    closedDays.length === 0
      ? 'None'
      : closedDays
          .slice()
          .sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b))
          .map((d) => CLOSED_DAY_OPTIONS[d]?.short || '')
          .filter(Boolean)
          .join(' & ');

  let nextOpenDayName = 'Monday';
  for (let offset = 1; offset <= 7; offset++) {
    const candidate = (dayIndex + offset) % 7;
    if (!closedDays.includes(candidate)) {
      nextOpenDayName = CLOSED_DAY_OPTIONS[candidate]?.full || 'next working day';
      break;
    }
  }

  const customMsg = (siteConfig.closedDaysMessage || '').trim();
  const message =
    customMsg ||
    `${closedDaysLabel || 'Weekend'} Closed Day. Daily tasks, income, and withdrawals are paused until ${nextOpenDayName}.`;

  return {
    enabled,
    dayIndex,
    dayName,
    closedDays,
    closedDaysLabel,
    nextOpenDayName,
    isScheduledClosed,
    isForcedClosed,
    isClosedNow,
    incomeBlocked: isClosedNow && blockIncome,
    withdrawBlocked: isClosedNow && blockWithdraw,
    message
  };
}
