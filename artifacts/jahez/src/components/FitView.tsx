import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Fits natural content into a bounded viewport without clipping controls. */
export function FitView({ children }: { children: ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const box = viewport.current;
    const body = content.current;
    if (!box || !body) return;
    const measure = () => {
      const height = Math.max(body.offsetHeight, body.scrollHeight);
      const width = Math.max(body.offsetWidth, body.scrollWidth);
      const next = Math.min(1, box.clientHeight / Math.max(1, height), box.clientWidth / Math.max(1, width));
      setScale((previous) => Math.abs(previous - next) > 0.001 ? next : previous);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(body);
    measure();
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={viewport} className="fit-viewport">
      <div ref={content} className="fit-content" style={{ transform: `translateX(-50%) scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}
