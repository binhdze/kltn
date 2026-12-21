import { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * HorizontalCarousel
 * - Single horizontal row of items, can be scrolled via drag / mouse wheel / arrow buttons.
 * - Uses CSS snap-x for smooth alignment, hides scrollbar, fixed card width per item.
 *
 * Props:
 *  - children          : array of React nodes (cards) to render
 *  - cardWidth         : tailwind width class for each card (default 'w-72' = 18rem = 288px)
 *  - gap               : tailwind gap class (default 'gap-5')
 *  - className         : extra class for outer wrapper
 *  - showArrows        : show prev/next arrow buttons (default true)
 *  - snap              : enable snap-x-mandatory (default true)
 */
export default function HorizontalCarousel({
  children,
  cardWidth = 'w-72',
  gap = 'gap-5',
  className = '',
  showArrows = true,
  snap = true,
}) {
  const scrollerRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const updateArrows = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateArrows();
    const el = scrollerRef.current;
    if (!el) return;
    const onScroll = () => updateArrows();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [children]);

  const scrollBy = (direction) => {
    const el = scrollerRef.current;
    if (!el) return;
    // Scroll roughly one "page" — width of one card + gap, or 80% of viewport
    const cardEl = el.querySelector('[data-carousel-item]');
    const cardW = cardEl ? cardEl.getBoundingClientRect().width + 20 : 300;
    el.scrollBy({ left: direction * cardW * 2, behavior: 'smooth' });
  };

  return (
    <div className={`relative group/carousel ${className}`}>
      {showArrows && canPrev && (
        <button
          type="button"
          aria-label="Trước"
          onClick={() => scrollBy(-1)}
          className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 z-10 w-11 h-11 items-center justify-center bg-white/95 hover:bg-white rounded-full shadow-lg border border-gray-200 text-gray-700 hover:text-[#003399] transition-all"
        >
          <ChevronLeft size={22} />
        </button>
      )}
      {showArrows && canNext && (
        <button
          type="button"
          aria-label="Sau"
          onClick={() => scrollBy(1)}
          className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 z-10 w-11 h-11 items-center justify-center bg-white/95 hover:bg-white rounded-full shadow-lg border border-gray-200 text-gray-700 hover:text-[#003399] transition-all"
        >
          <ChevronRight size={22} />
        </button>
      )}

      <div
        ref={scrollerRef}
        className={`
          flex overflow-x-auto overflow-y-hidden pb-4 items-stretch
          ${snap ? 'snap-x snap-mandatory' : ''}
          ${gap}
          scrollbar-hide
        `}
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {children.map((child, i) => (
          <div
            key={i}
            data-carousel-item
            className={`${cardWidth} flex-shrink-0 h-full self-stretch ${snap ? 'snap-start' : ''}`}
          >
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}
