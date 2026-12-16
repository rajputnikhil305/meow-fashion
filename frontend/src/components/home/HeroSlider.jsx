import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { resolveImageUrl } from '../../services/api';
import { useStoreSettings } from '../../context/StoreSettingsContext';
import { DEFAULT_STORE_CONFIG } from '../../config/storeConfig';

export default function HeroSlider() {
  const { settings } = useStoreSettings();

  const slides = useMemo(() => {
    const raw = (settings?.heroSlides || [])
      .filter((s) => s && s.isActive !== false && s.desktopImage)
      .slice()
      .sort((a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999));
    return raw.length > 0 ? raw : DEFAULT_STORE_CONFIG.heroSlides;
  }, [settings?.heroSlides]);

  const autoplayMs = Math.max(2500, Number(settings?.heroAutoplayMs || 3500));
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  const mobileTrackRef = useRef(null);
  const desktopTrackRef = useRef(null);
  const resumeTimerRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [isDragging, setIsDragging] = useState(false);

  const pauseTemporarily = useCallback((resumeAfterMs = 0) => {
    setPaused(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    if (resumeAfterMs > 0) {
      resumeTimerRef.current = setTimeout(() => {
        setPaused(false);
      }, resumeAfterMs);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const scrollToSlide = useCallback(
    (index) => {
      const total = slides.length;
      if (total === 0) return;
      const target = ((index % total) + total) % total;
      setCurrent(target);
      [mobileTrackRef.current, desktopTrackRef.current].forEach((el) => {
        if (el && el.clientWidth > 0) {
          el.scrollTo({
            left: target * el.clientWidth,
            behavior: 'smooth',
          });
        }
      });
    },
    [slides.length]
  );

  useEffect(() => {
    if (current >= slides.length) {
      scrollToSlide(0);
    }
  }, [slides.length, current, scrollToSlide]);

  useEffect(() => {
    if (paused || slides.length <= 1) return undefined;
    const timer = setInterval(() => {
      scrollToSlide(current + 1);
    }, autoplayMs);
    return () => clearInterval(timer);
  }, [paused, slides.length, autoplayMs, current, scrollToSlide]);

  const handleTrackScroll = (trackEl) => {
    if (!trackEl || !trackEl.clientWidth) return;
    const idx = Math.round(trackEl.scrollLeft / trackEl.clientWidth);
    if (idx !== current && idx >= 0 && idx < slides.length) {
      setCurrent(idx);
    }
  };

  // Mouse click-and-drag scrolling on desktop/tablet carousel
  const handleMouseDown = (e) => {
    if (e.button !== 0 || !desktopTrackRef.current) return;
    pauseTemporarily();
    dragStateRef.current = {
      active: true,
      startX: e.pageX,
      scrollLeft: desktopTrackRef.current.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e) => {
    const st = dragStateRef.current;
    if (!st.active || !desktopTrackRef.current) return;
    const dx = e.pageX - st.startX;
    if (Math.abs(dx) > 6) {
      st.moved = true;
    }
    desktopTrackRef.current.scrollLeft = st.scrollLeft - dx;
  };

  const finishMouseDrag = () => {
    const st = dragStateRef.current;
    if (!st.active) return;
    st.active = false;
    setIsDragging(false);
    if (desktopTrackRef.current && desktopTrackRef.current.clientWidth) {
      const nearest = Math.round(
        desktopTrackRef.current.scrollLeft / desktopTrackRef.current.clientWidth
      );
      scrollToSlide(nearest);
    }
    pauseTemporarily(2500);
  };

  return (
    <section
      className="relative w-full bg-cream"
      onMouseEnter={() => pauseTemporarily()}
      onMouseLeave={() => {
        finishMouseDrag();
        setPaused(false);
      }}
      onTouchStart={() => pauseTemporarily()}
      onTouchEnd={() => pauseTemporarily(3000)}
      aria-label="Featured fashion campaign slider"
    >
      {/* MOBILE LAYOUT (< 768px): Left-side text overlay + centered bottom CTA button, zero arrows */}
      <div className="pb-3 md:hidden">
        <div className="mx-3 mt-2 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div
            ref={mobileTrackRef}
            onScroll={(e) => handleTrackScroll(e.currentTarget)}
            onTouchCancel={() => pauseTemporarily(3000)}
            style={{
              touchAction: 'pan-x pan-y',
              WebkitOverflowScrolling: 'touch',
              overscrollBehaviorX: 'contain',
            }}
            className="no-scrollbar flex w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden scroll-smooth"
          >
            {slides.map((slide, idx) => {
              const fallbackImg =
                DEFAULT_STORE_CONFIG.heroSlides[idx % DEFAULT_STORE_CONFIG.heroSlides.length]
                  ?.desktopImage || '/banners/winter-campaign.jpg';

              return (
                <div
                  key={slide._id || `mobile-${slide.headline}-${idx}`}
                  className="relative w-full shrink-0 snap-center overflow-hidden bg-[#faf7f2]"
                >
                  <img
                    src={resolveImageUrl(slide.mobileImage || slide.desktopImage)}
                    alt={slide.headline || 'THE MEOW FASHION campaign'}
                    loading="eager"
                    fetchPriority="high"
                    draggable={false}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = fallbackImg;
                    }}
                    className="aspect-[4/3] w-full object-cover object-top sm:aspect-[16/9]"
                  />

                  {/* Left-edge readable light gradient keeping right side models unobstructed */}
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex max-w-[65%] flex-col justify-center bg-gradient-to-r from-[#faf7f2]/95 via-[#faf7f2]/75 to-transparent px-4 pb-12 pt-4">
                    {slide.accentLabel && (
                      <span className="mb-1 inline-block w-fit rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sage-dark shadow-sm">
                        {slide.accentLabel}
                      </span>
                    )}
                    <h2 className="font-serif text-base font-bold leading-snug text-stone-900 sm:text-lg">
                      {slide.headline}
                    </h2>
                    {slide.supportingText && (
                      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-stone-700">
                        {slide.supportingText}
                      </p>
                    )}
                  </div>

                  {/* Centered CTA button at bottom center of banner card */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
                    <Link
                      to={slide.ctaLink || '/shop'}
                      className="pointer-events-auto mx-auto inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-stone-900 px-5 py-2 text-xs font-semibold text-white shadow-lg shadow-black/15 transition hover:bg-stone-800"
                    >
                      <span>{slide.ctaText || 'Shop Now'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {slides.length > 1 && (
          <div className="mt-2.5 flex items-center justify-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={`dot-m-${idx}`}
                type="button"
                onClick={() => {
                  pauseTemporarily(3000);
                  scrollToSlide(idx);
                }}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === current ? 'w-6 bg-stone-900' : 'w-2 bg-stone-300'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* TABLET & DESKTOP LAYOUT (>= 768px): Full-Width Gradient Split Banner */}
      <div className="relative hidden border-b border-charcoal/10 md:block">
        <div
          ref={desktopTrackRef}
          onScroll={(e) => handleTrackScroll(e.currentTarget)}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={finishMouseDrag}
          className={`no-scrollbar flex w-full snap-x snap-mandatory overflow-x-auto scroll-smooth select-none ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {slides.map((slide, idx) => {
            const fallbackImg =
              DEFAULT_STORE_CONFIG.heroSlides[idx % DEFAULT_STORE_CONFIG.heroSlides.length]
                ?.desktopImage || '/banners/winter-campaign.jpg';

            return (
              <div
                key={slide._id || `desktop-${slide.headline}-${idx}`}
                className="relative h-[380px] w-full shrink-0 snap-center overflow-hidden bg-[#f7f3eb] lg:h-[440px]"
              >
                <img
                  src={resolveImageUrl(slide.desktopImage)}
                  alt={slide.headline || 'THE MEOW FASHION campaign'}
                  loading="eager"
                  fetchPriority="high"
                  draggable={false}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = fallbackImg;
                  }}
                  className="h-full w-full object-cover object-center"
                />

                {/* Smooth left solid-to-transparent gradient leaving right 55% models completely clear */}
                <div className="pointer-events-none absolute inset-y-0 left-0 w-[68%] bg-gradient-to-r from-[#f7f3eb] via-[#f7f3eb]/95 to-transparent lg:w-[60%]" />

                <div className="pointer-events-none absolute inset-0 mx-auto flex max-w-[1600px] items-center pl-14 pr-14 lg:pl-16 lg:pr-16">
                  <div className="pointer-events-auto max-w-md space-y-3.5 lg:max-w-lg">
                    {slide.accentLabel && (
                      <span className="inline-block rounded-full border border-stone-300 bg-white/90 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-sage-dark shadow-sm">
                        {slide.accentLabel}
                      </span>
                    )}
                    <h2 className="font-serif text-3xl font-bold leading-tight text-stone-900 lg:text-5xl">
                      {slide.headline}
                    </h2>
                    {slide.supportingText && (
                      <p className="max-w-md text-sm leading-relaxed text-stone-700 lg:text-base">
                        {slide.supportingText}
                      </p>
                    )}
                    <div className="pt-1">
                      <Link
                        to={slide.ctaLink || '/shop'}
                        onClick={(e) => {
                          if (dragStateRef.current.moved) e.preventDefault();
                        }}
                        className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-stone-900 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-black/15 transition-all duration-200 hover:bg-stone-800"
                      >
                        <span>{slide.ctaText || 'Shop Now'}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Outer-edge Desktop/Tablet Arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => {
                pauseTemporarily(3000);
                scrollToSlide(current - 1);
              }}
              aria-label="Previous slide"
              className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/90 text-stone-900 shadow-md backdrop-blur-sm transition hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                pauseTemporarily(3000);
                scrollToSlide(current + 1);
              }}
              aria-label="Next slide"
              className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/90 text-stone-900 shadow-md backdrop-blur-sm transition hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Bottom Pagination Dots */}
        {slides.length > 1 && (
          <div className="absolute bottom-3.5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-stone-200/80 bg-white/85 px-3 py-1.5 shadow-sm backdrop-blur-sm">
            {slides.map((_, idx) => (
              <button
                key={`dot-d-${idx}`}
                type="button"
                onClick={() => {
                  pauseTemporarily(3000);
                  scrollToSlide(idx);
                }}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === current ? 'w-6 bg-stone-900' : 'w-2 bg-stone-300 hover:bg-stone-400'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
