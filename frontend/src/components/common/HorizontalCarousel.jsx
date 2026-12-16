import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export default function HorizontalCarousel({
  children,
  className = '',
  trackClassName = 'gap-3 sm:gap-4',
  ariaLabel = 'Scrollable showcase',
  autoScroll = false,
  autoStepMs = 2600,
  mobileScrollHint = false,
  fadeColor = 'from-[#faf7f2]',
}) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [dragging, setDragging] = useState(false);

  const hoveredRef = useRef(false);
  const touchActiveRef = useRef(false);
  const pauseUntilRef = useRef(0);
  const directionRef = useRef(1);
  const tweenRafRef = useRef(null);

  const dragState = useRef({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  const stopTween = useCallback(() => {
    if (tweenRafRef.current) {
      cancelAnimationFrame(tweenRafRef.current);
      tweenRafRef.current = null;
    }
  }, []);

  const animateScrollTo = useCallback(
    (targetLeft, durationMs = 480) => {
      const el = trackRef.current;
      if (!el) return;
      stopTween();

      const startLeft = el.scrollLeft;
      const distance = targetLeft - startLeft;
      if (Math.abs(distance) < 1) return;

      const startTime = performance.now();
      const tick = (now) => {
        if (hoveredRef.current || dragState.current.active || touchActiveRef.current) {
          tweenRafRef.current = null;
          return;
        }
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / durationMs);
        el.scrollLeft = startLeft + distance * easeInOutCubic(progress);
        if (progress < 1) {
          tweenRafRef.current = requestAnimationFrame(tick);
        } else {
          tweenRafRef.current = null;
        }
      };
      tweenRafRef.current = requestAnimationFrame(tick);
    },
    [stopTween]
  );

  const getStepWidth = useCallback(() => {
    const el = trackRef.current;
    if (!el || !el.children || el.children.length === 0) return 240;
    if (el.children.length >= 2) {
      const diff = el.children[1].offsetLeft - el.children[0].offsetLeft;
      if (diff > 0) return diff;
    }
    return Math.round(el.children[0].getBoundingClientRect().width + 16);
  }, []);

  const updateScrollButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const el = trackRef.current;
    if (!el) return undefined;

    let ro;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollButtons);
      ro.observe(el);
    }
    window.addEventListener('resize', updateScrollButtons);

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateScrollButtons);
    };
  }, [updateScrollButtons]);

  useEffect(() => {
    if (!autoScroll) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const timer = setInterval(() => {
      const el = trackRef.current;
      if (!el) return;
      if (
        hoveredRef.current ||
        dragState.current.active ||
        touchActiveRef.current ||
        performance.now() < pauseUntilRef.current
      ) {
        return;
      }

      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 4) return;

      const step = getStepWidth();
      let nextLeft;

      if (directionRef.current === 1) {
        if (el.scrollLeft >= maxScroll - 6) {
          directionRef.current = -1;
          nextLeft = Math.max(0, el.scrollLeft - step);
        } else {
          nextLeft = Math.min(maxScroll, el.scrollLeft + step);
        }
      } else {
        if (el.scrollLeft <= 6) {
          directionRef.current = 1;
          nextLeft = Math.min(maxScroll, el.scrollLeft + step);
        } else {
          nextLeft = Math.max(0, el.scrollLeft - step);
        }
      }

      animateScrollTo(nextLeft, 480);
    }, autoStepMs);

    return () => {
      clearInterval(timer);
      stopTween();
    };
  }, [autoScroll, autoStepMs, getStepWidth, animateScrollTo, stopTween]);

  const scrollByAmount = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    stopTween();
    pauseUntilRef.current = performance.now() + 1200;
    const step = Math.max(260, Math.round(el.clientWidth * 0.75));
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    const el = trackRef.current;
    if (!el) return;
    stopTween();
    dragState.current = {
      active: true,
      startX: e.pageX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    setDragging(true);
  };

  const handleMouseMove = (e) => {
    const state = dragState.current;
    if (!state.active || !trackRef.current) return;
    const dx = e.pageX - state.startX;
    if (Math.abs(dx) > 6) {
      state.moved = true;
    }
    if (state.moved) {
      trackRef.current.scrollLeft = state.scrollLeft - dx;
    }
  };

  const stopDragging = () => {
    if (!dragState.current.active) return;
    dragState.current.active = false;
    setDragging(false);
  };

  const handleClickCapture = (e) => {
    if (dragState.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragState.current.moved = false;
    }
  };

  return (
    <div
      className={`group relative ${className}`}
      aria-label={ariaLabel}
      onMouseEnter={() => {
        hoveredRef.current = true;
        stopTween();
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
      }}
    >
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scrollByAmount(-1)}
          aria-label="Scroll left"
          className={`absolute -left-1 top-1/2 z-20 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/95 text-stone-900 shadow-md backdrop-blur-sm transition hover:bg-stone-900 hover:text-white ${
            mobileScrollHint ? 'flex h-7 w-7 sm:h-9 sm:w-9' : 'hidden h-9 w-9 sm:flex'
          }`}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}

      <div
        ref={trackRef}
        onScroll={updateScrollButtons}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDragging}
        onMouseLeave={stopDragging}
        onTouchStart={() => {
          touchActiveRef.current = true;
          stopTween();
        }}
        onTouchEnd={() => {
          touchActiveRef.current = false;
          pauseUntilRef.current = performance.now() + 1400;
        }}
        onTouchCancel={() => {
          touchActiveRef.current = false;
          pauseUntilRef.current = performance.now() + 1400;
        }}
        onWheel={(e) => {
          if (Math.abs(e.deltaX) > 2 || e.shiftKey) {
            stopTween();
            pauseUntilRef.current = performance.now() + 1200;
          }
        }}
        onDragStart={(e) => e.preventDefault()}
        onClickCapture={handleClickCapture}
        style={{
          touchAction: 'pan-x pan-y',
          WebkitOverflowScrolling: 'touch',
          overscrollBehaviorX: 'contain',
        }}
        className={`no-scrollbar flex w-full overflow-x-auto overflow-y-hidden pb-1 select-none ${
          dragging || autoScroll ? 'cursor-grab scroll-auto' : 'cursor-grab'
        } ${dragging ? 'cursor-grabbing' : ''} ${trackClassName}`}
      >
        {children}
      </div>

      {mobileScrollHint && canScrollRight && (
        <div
          className={`pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l ${fadeColor} to-transparent md:hidden`}
        />
      )}

      {canScrollRight && (
        <button
          type="button"
          onClick={() => scrollByAmount(1)}
          aria-label="Scroll right"
          className={`absolute -right-1 top-1/2 z-20 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white/95 text-stone-900 shadow-md backdrop-blur-sm transition hover:bg-stone-900 hover:text-white ${
            mobileScrollHint ? 'flex h-7 w-7 sm:h-9 sm:w-9' : 'hidden h-9 w-9 sm:flex'
          }`}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
