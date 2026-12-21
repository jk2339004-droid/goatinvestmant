import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, Sparkles, X, ArrowRight } from 'lucide-react';
import { SiteConfig, WorkRecord, ManagedUser } from '../types/rgf';
import { AppLang, LANG_TEXT } from '../utils/i18n';

interface TickerEntry {
  id: string;
  title: string;
  subtitle: string;
  amountLabel: string;
  tierLabel: string;
  timeLabel: string;
  isReal?: boolean;
}

const BIG_TASK_FEED: TickerEntry[] = [
  {
    id: 'big-r9',
    title: 'Member ****5173 completed R9 Daily Tasks',
    subtitle: '600 Orders • Supreme Crown Dominion',
    amountLabel: '+RM 10,800.00',
    tierLabel: 'R9',
    timeLabel: 'Just now'
  },
  {
    id: 'big-r8',
    title: 'Member ****9182 completed R8 Grand Ranch',
    subtitle: '400 Orders • National Supply Flock',
    amountLabel: '+RM 5,200.00',
    tierLabel: 'R8',
    timeLabel: '1m ago'
  },
  {
    id: 'big-r7',
    title: 'Member ****3914 completed R7 Pavilion Tasks',
    subtitle: '250 Orders • Sultanate Pedigree Herd',
    amountLabel: '+RM 2,500.00',
    tierLabel: 'R7',
    timeLabel: '2m ago'
  },
  {
    id: 'big-r6',
    title: 'Member ****6029 completed R6 Imperial Dairy',
    subtitle: '150 Orders • Imperial Dairy Sanctuary',
    amountLabel: '+RM 1,200.00',
    tierLabel: 'R6',
    timeLabel: '4m ago'
  },
  {
    id: 'big-r5',
    title: 'Member ****8421 completed R5 Pasture Reserve',
    subtitle: '80 Orders • Commercial Milk Wing',
    amountLabel: '+RM 480.00',
    tierLabel: 'R5',
    timeLabel: '6m ago'
  },
  {
    id: 'big-r4',
    title: 'Member ****2746 completed R4 Milk Estate',
    subtitle: '40 Orders • 25 Boer & 15 Saanen Goats',
    amountLabel: '+RM 160.00',
    tierLabel: 'R4',
    timeLabel: '9m ago'
  },
  {
    id: 'big-r3',
    title: 'Member ****7305 completed R3 Royal Estate',
    subtitle: '20 Orders • Daily Goat Feeding & Milking',
    amountLabel: '+RM 45.00',
    tierLabel: 'R3',
    timeLabel: '12m ago'
  }
];

interface LiveTaskTickerProps {
  siteConfig: SiteConfig;
  workRecords: WorkRecord[];
  managedUsers: ManagedUser[];
  isDarkTheme?: boolean;
  onOpenTasks: () => void;
  lang?: AppLang;
}

const maskMemberId = (id: string) => {
  const digits = id.replace(/\D/g, '');
  const tail = digits.slice(-4) || id.slice(-4) || '5647';
  return `****${tail}`;
};

export const LiveTaskTicker: React.FC<LiveTaskTickerProps> = ({
  siteConfig,
  workRecords,
  managedUsers,
  isDarkTheme = false,
  onOpenTasks,
  lang = 'en'
}) => {
  const t = LANG_TEXT[lang];
  const [activeIndex, setActiveIndex] = useState(0);
  const [showAllModal, setShowAllModal] = useState(false);

  const feed = useMemo<TickerEntry[]>(() => {
    const realEntries: TickerEntry[] = workRecords.slice(0, 5).map((rec, idx) => ({
      id: `real-${rec.id || idx}`,
      title: `Completed: ${rec.planName} Daily Task`,
      subtitle: `${rec.status} • Verified Ranch Task`,
      amountLabel: `+RM ${rec.earning.toFixed(2)}`,
      tierLabel: 'LIVE',
      timeLabel: rec.timestamp || 'Today',
      isReal: true
    }));

    const userTaskEntries: TickerEntry[] = managedUsers
      .filter((u) => (u.totalEarnings || 0) > 0 && u.activePlanId)
      .slice(0, 3)
      .map((u) => {
        const planTag = (u.activePlanId || 'VIP').toUpperCase().slice(0, 6);
        return {
          id: `user-${u.id}`,
          title: `Member ${maskMemberId(u.id)} completed ${planTag} Tasks`,
          subtitle: `Plan ${planTag} • Active Goat Herd`,
          amountLabel: `+RM ${Number(u.totalEarnings || 0).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          })}`,
          tierLabel: planTag,
          timeLabel: 'Verified'
        };
      });

    const combined = [...realEntries, ...BIG_TASK_FEED, ...userTaskEntries];
    return combined.length > 0 ? combined : BIG_TASK_FEED;
  }, [workRecords, managedUsers]);

  useEffect(() => {
    if (feed.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % feed.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [feed.length]);

  const current = feed[activeIndex % feed.length] || BIG_TASK_FEED[0];

  return (
    <>
      <button
        type="button"
        onClick={() => setShowAllModal(true)}
        className="rgf-ticker mx-3.5 w-[calc(100%-1.75rem)] border rounded-2xl px-3 py-2.5 flex items-center gap-2.5 text-left transition hover:opacity-95 active:scale-[0.99] shadow-2xs"
      >
        <div className="relative shrink-0 mt-0.5 self-start pt-0.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 block" />
          <span className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-red-500 animate-ping opacity-60" />
        </div>

        <div key={current.id} className="min-w-0 flex-1 animate-pop-in">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-extrabold text-[#132a1c] leading-tight truncate">
              {siteConfig.tickerTitle}
            </p>
            <span
              className={`shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums leading-none ${
                isDarkTheme
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-[#dcfce7] text-[#15803d]'
              }`}
            >
              {current.amountLabel}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 mt-1">
            <p className="text-[10.5px] font-semibold text-[#3f5949] truncate">
              <span
                className={`inline-block mr-1.5 px-1 py-[1px] rounded text-[9px] font-black align-middle ${
                  current.isReal
                    ? 'bg-amber-400 text-[#1c1917]'
                    : isDarkTheme
                    ? 'bg-[#1e4633] text-[#a7f3d0]'
                    : 'bg-[#14532d] text-white'
                }`}
              >
                {current.tierLabel}
              </span>
              {current.title}
            </p>
            <ChevronRight className="w-3.5 h-3.5 text-[#4b6355] shrink-0" />
          </div>

          <p className="text-[9.5px] text-[#4b6355] truncate mt-0.5">
            {current.subtitle} · {current.timeLabel}
          </p>
        </div>
      </button>

      {showAllModal && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowAllModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full sm:max-w-[420px] rounded-t-3xl sm:rounded-3xl p-5 space-y-3.5 shadow-2xl max-h-[85vh] flex flex-col border animate-pop-in ${
              isDarkTheme
                ? 'bg-[#0e2219] border-[#254b39] text-[#ecfdf5]'
                : 'bg-white border-[#dce6de] text-[#132a1c]'
            }`}
          >
            <div
              className={`flex items-center justify-between border-b pb-3 shrink-0 ${
                isDarkTheme ? 'border-[#1f3f2f]' : 'border-[#e4ece6]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-emerald-100 text-[#15803d] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold leading-tight truncate">
                    {t.liveTasksFeed}
                  </h3>
                  <p
                    className={`text-[10.5px] truncate mt-0.5 ${
                      isDarkTheme ? 'text-[#9ec0ac]' : 'text-[#4b6355]'
                    }`}
                  >
                    {siteConfig.tickerTitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAllModal(false)}
                aria-label="Close live tasks feed"
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isDarkTheme
                    ? 'bg-[#173627] text-[#cfe5d7]'
                    : 'bg-[#edf3ee] text-[#132a1c]'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-2 pr-0.5">
              {feed.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3 flex items-center justify-between gap-2.5 ${
                    isDarkTheme
                      ? 'bg-[#132d21] border-[#254b39]'
                      : 'bg-[#f7f9f5] border-[#dce6de]'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-[#16a34a] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-extrabold leading-tight truncate">
                        {item.title}
                      </p>
                      <p
                        className={`text-[10px] truncate mt-0.5 ${
                          isDarkTheme ? 'text-[#9ec0ac]' : 'text-[#4b6355]'
                        }`}
                      >
                        {item.subtitle} · {item.timeLabel}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[11.5px] font-black text-[#16a34a] tabular-nums block">
                      {item.amountLabel}
                    </span>
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-black mt-0.5 ${
                        item.isReal
                          ? 'bg-amber-400 text-[#1c1917]'
                          : isDarkTheme
                          ? 'bg-[#1e4633] text-[#a7f3d0]'
                          : 'bg-[#14532d] text-white'
                      }`}
                    >
                      {item.tierLabel}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAllModal(false);
                onOpenTasks();
              }}
              className="w-full py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0 transition"
            >
              <span>{t.completeMyDailyTasks}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
