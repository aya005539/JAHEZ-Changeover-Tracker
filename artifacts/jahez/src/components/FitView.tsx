import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** Fits natural content into a bounded viewport without clipping controls. */
export function FitView({ children }: { children: ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const box = viewport.current;
    const body = content.current;
    if (!box || !body) return;
    const measure = () => {
      if (!box.clientHeight || !box.clientWidth) return;
      // Reflow at each candidate width instead of shrinking a narrow column.
      // This keeps cards full-width and gives translated labels room to wrap.
      const fits = (candidate: number) => {
        body.style.width = `${box.clientWidth / candidate}px`;
        return Math.max(body.offsetHeight, body.scrollHeight) * candidate <= box.clientHeight - 1
          && body.scrollWidth * candidate <= box.clientWidth + 1;
      };
      let low = 0.01;
      let high = 1;
      if (fits(1)) low = 1;
      else {
        for (let i = 0; i < 12; i++) {
          const mid = (low + high) / 2;
          if (fits(mid)) low = mid;
          else high = mid;
        }
      }
      body.style.width = `${box.clientWidth / low}px`;
      body.style.transform = `translateX(-50%) scale(${low})`;
    };
    // ResizeObserver callbacks must not synchronously resize observed elements:
    // defer the fitting pass to the next frame to avoid browser loop errors.
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(box);
    observer.observe(body);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={viewport} className="fit-viewport">
      <div ref={content} className="fit-content" style={{ transform: 'translateX(-50%)' }}>
        {children}
      </div>
    </div>
  );
}
