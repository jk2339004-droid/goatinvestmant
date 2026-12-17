import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { LOGOS, SiteConfig } from '../types/rgf';
import { RealGoatVideoReel } from './RealGoatVideoReel';
import { playGoatVoice, playGrassCrunch } from '../utils/goatAudio';
import largeGoatFlockImg from '../assets/images/large_goat_flock_pasture_1797508668431.jpg';
import goatsEatingFodderImg from '../assets/images/goats_eating_green_fodder_1797508666823.jpg';
import babyGoatsHillsideImg from '../assets/images/baby_goats_herd_hillside_1797508671695.jpg';

interface HeroFarmSliderProps {
  siteConfig: SiteConfig;
  onOpenIncomePlans: (tab?: 'dairy' | 'breeding') => void;
}

const TOTAL_SLIDES = 5;

export const HeroFarmSlider: React.FC<HeroFarmSliderProps> = ({
  siteConfig,
  onOpenIncomePlans
}) => {
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);

  // Auto-advance photo slides smoothly; stay on Slide 2 while watching the 30s Goat Video Reel
  useEffect(() => {
    if (isPaused || activeSlide === 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % TOTAL_SLIDES);
    }, 6200);
    return () => window.clearInterval(timer);
  }, [isPaused, activeSlide]);

  const goPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveSlide((prev) => (prev - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
  };

  const goNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setActiveSlide((prev) => (prev + 1) % TOTAL_SLIDES);
  };

  const handleToggleGoatSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) {
      playGoatVoice('adult');
      window.setTimeout(() => playGoatVoice('kid'), 420);
      window.setTimeout(() => playGrassCrunch(), 850);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current !== null && e.changedTouches[0]) {
      const dx = e.changedTouches[0].clientX - touchStartX.current;
      if (Math.abs(dx) > 42) {
        if (dx < 0) {
          setActiveSlide((prev) => (prev + 1) % TOTAL_SLIDES);
        } else {
          setActiveSlide((prev) => (prev - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
        }
      }
    }
    touchStartX.current = null;
    setIsPaused(false);
  };

  const photoSlides = [
    {
      index: 2,
      image: largeGoatFlockImg,
      alt: 'Flock of 30+ real Boer, Saanen, and baby kids grazing fresh green grass pasture',
      title: 'R-Level Grazing Herd Plans',
      subtitle: 'Intern to R9 · Large herd grazing daily across open pasture',
      cta: 'View Income Plans',
      tab: 'dairy' as const,
      meta: '30+ Goats & Kids · Daily Yields'
    },
    {
      index: 3,
      image: goatsEatingFodderImg,
      alt: 'Goats and baby kids chewing fresh green Napier grass and tree leaves under shaded orchard trees',
      title: 'Fresh Fodder & Tree Leaf Orchard',
      subtitle: 'Real farm goats feeding on fresh Napier grass & 365-day returns',
      cta: 'Breeding Plans',
      tab: 'breeding' as const,
      meta: 'Natural Foliage · 365 Days'
    },
    {
      index: 4,
      image: babyGoatsHillsideImg,
      alt: 'Mixed spotted and brown goats with small baby kids grazing peacefully beside leafy hillside trees',
      title: 'Hillside Reserve & Baby Kids',
      subtitle: 'Green meadow trees, pure water & healthy young goats growing daily',
      cta: 'Explore Plans',
      tab: 'dairy' as const,
      meta: 'Hillside Meadow · 24/7 Care'
    }
  ];

  return (
    <section
      aria-label="Royal Goat Farm Showcase Slider"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="mx-3.5 relative rounded-2xl overflow-hidden border border-[#cde0d1] border-b-[3px] bg-white shadow-sm select-none"
    >
      {/* Fixed height slide viewport */}
      <div className="relative w-full h-[206px] sm:h-[234px] overflow-hidden">
        {/* SLIDE 1: Primary Hero -> Direct to Income Plans */}
        {activeSlide === 0 && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => onOpenIncomePlans('dairy')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenIncomePlans('dairy');
              }
            }}
            className="relative w-full h-full flex items-stretch cursor-pointer group focus-visible:outline-none"
          >
            <div className="absolute inset-0 bg-[#e8f5e9]">
              <img
                src={LOGOS.goatFarmWide}
                alt="Royal Goat Farm Pasture"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-right transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#f4faf5] via-[#f4faf5]/94 to-transparent w-[72%]" />
            </div>

            <div className="relative z-10 p-4 pb-8 flex flex-col justify-between w-[68%] sm:w-[64%]">
              <div>
                <h2 className="text-[17px] sm:text-[19px] font-extrabold text-[#14532d] leading-[1.18] tracking-tight text-balance">
                  {siteConfig.heroTitle}
                </h2>
                <p className="text-[11px] sm:text-xs text-[#3f5949] font-medium mt-1.5 leading-snug line-clamp-2">
                  {siteConfig.heroSubtitle}
                </p>
              </div>
              <div className="mt-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenIncomePlans('dairy');
                  }}
                  className="relative overflow-hidden bg-[#16a34a] hover:bg-[#15803d] border-b-[3px] border-[#14532d] active:border-b-0 active:translate-y-[2px] text-white font-bold text-xs px-4 py-2 rounded-xl shadow-sm transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <span className="relative">{siteConfig.heroButtonText}</span>
                  <ArrowRight className="w-3.5 h-3.5 relative" />
                </button>
                <p className="text-[10.5px] font-semibold text-[#14532d] mt-1.5 truncate">
                  {siteConfig.heroStatusText}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* SLIDE 2: Photorealistic 6-Scene Goat Pasture Video Reel + Real Goat Voice */}
        {activeSlide === 1 && (
          <RealGoatVideoReel
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleGoatSound}
            onOpenIncomePlans={() => onOpenIncomePlans('dairy')}
          />
        )}

        {/* SLIDES 3–5: Real Multi-Breed Goat Herd & Foliage Scenes -> Income Plans */}
        {photoSlides.map(
          (slide) =>
            activeSlide === slide.index && (
              <div
                key={slide.index}
                role="button"
                tabIndex={0}
                onClick={() => onOpenIncomePlans(slide.tab)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenIncomePlans(slide.tab);
                  }
                }}
                className="relative w-full h-full cursor-pointer group focus-visible:outline-none"
              >
                <img
                  src={slide.image}
                  alt={slide.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/35 to-black/15" />

                <div className="absolute inset-x-0 bottom-0 z-10 p-4 pb-8 flex items-end justify-between gap-3">
                  <div className="min-w-0 text-white">
                    <p className="text-[10px] font-semibold text-emerald-200 truncate">
                      {slide.meta}
                    </p>
                    <h2 className="text-[16px] sm:text-[18px] font-extrabold leading-tight truncate mt-0.5">
                      {slide.title}
                    </h2>
                    <p className="text-[11px] text-white/90 truncate mt-0.5">
                      {slide.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenIncomePlans(slide.tab);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#16a34a] hover:bg-[#15803d] border-b-[3px] border-[#14532d] text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm"
                  >
                    <span>{slide.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
        )}

        {/* Left / Right Slide Arrows */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous slide"
          className="absolute left-1.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-xs transition"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next slide"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-xs transition"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Bottom Slider Dots */}
        <div className="absolute bottom-1.5 inset-x-0 z-20 flex items-center justify-center gap-1.5 pointer-events-none">
          {[0, 1, 2, 3, 4].map((idx) => {
            const isCurrent = activeSlide === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveSlide(idx);
                }}
                aria-label={
                  idx === 1 ? 'Watch Real Goat Farm Video' : `Go to slide ${idx + 1}`
                }
                className={`pointer-events-auto h-2 rounded-full transition-all ${
                  isCurrent ? 'w-6 bg-[#22c55e] shadow-xs' : 'w-2 bg-white/70 hover:bg-white'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Clean Slide Selector Strip Below Hero Stage */}
      <div className="bg-[#f4faf5] border-t border-[#dcebe0] px-2.5 py-1.5 flex items-center justify-between gap-1.5 overflow-x-auto scrollbar-none">
        {[
          { idx: 0, label: 'Royal Farm' },
          { idx: 1, label: 'Real Goat Video' },
          { idx: 2, label: 'Large Flock' },
          { idx: 3, label: 'Eating Grass' },
          { idx: 4, label: 'Hillside Kids' }
        ].map((item) => {
          const active = activeSlide === item.idx;
          return (
            <button
              key={item.idx}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveSlide(item.idx);
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap shrink-0 transition ${
                active
                  ? 'bg-[#14532d] text-white shadow-2xs'
                  : 'text-[#3f5949] hover:bg-[#e3f1e6]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </section>
  );
};
