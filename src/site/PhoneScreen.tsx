import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** An iPhone's width in CSS pixels. The page inside is laid out at this width, then scaled to fit the frame. */
const WIDTH = 393;

/** The scrollable screen of a drawn phone (.look-phone): the page inside looks the way it does on a real iPhone. */
export function PhoneScreen({ children, ...rest }: { children: ReactNode; [data: `data-${string}`]: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setScale(el.clientWidth / WIDTH);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="screen" ref={ref} {...rest}>
      <div className="scroll" style={{ width: WIDTH, height: `${100 / scale}%`, transform: `scale(${scale})` }}>{children}</div>
    </div>
  );
}
