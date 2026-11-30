import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type GalleryItem = { title: string; subtitle: string; image: string };

export function PerspectiveGallery({
  title,
  description,
  eyebrow,
  items,
  onOpen,
  className,
}: {
  title: string;
  description?: string;
  eyebrow?: string;
  items: GalleryItem[];
  /** Called when the card already in front is chosen. */
  onOpen?: (index: number) => void;
  className?: string;
}) {
  const [active, setActive] = useState(Math.floor(items.length / 2));
  const stage = useRef<HTMLDivElement>(null);
  const pos = useRef(active);
  const target = useRef(active);
  const cards = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    target.current = active;
  }, [active]);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const loop = () => {
      pos.current += (target.current - pos.current) * (reduce ? 1 : 0.1);
      const w = Math.min(280, (stage.current?.clientWidth ?? 800) * 0.46);
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = i - pos.current;
        const a = Math.min(Math.abs(d), 3);
        el.style.transform = `translate3d(${d * w * 0.74}px,0,${-a * 110}px) rotateY(${Math.max(-1, Math.min(1, -d)) * Math.min(a, 1.4) * 38}deg) scale(${1 - a * 0.04})`;
        el.style.opacity = String(1 - Math.min(a / 3.4, 0.85));
        el.style.zIndex = String(100 - Math.round(a * 10));
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [items.length]);

  const clamp = (n: number) => Math.max(0, Math.min(items.length - 1, n));

  const arrow = "grid size-10 place-items-center rounded-full border border-ink/20 text-ink outline-none transition-[background-color,transform,opacity] hover:bg-stone-50 focus-visible:ring-2 focus-visible:ring-gold active:scale-90 disabled:opacity-30";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={title}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") setActive((a) => clamp(a + 1));
        if (e.key === "ArrowLeft") setActive((a) => clamp(a - 1));
      }}
      className={cn("relative flex w-full flex-col items-center justify-center overflow-hidden px-6 py-24 outline-none", className)}
    >
      {eyebrow && <p className="mb-3 text-sm text-gold-dark">{eyebrow}</p>}
      <h2 className="max-w-2xl text-balance text-center font-heading text-3xl font-normal leading-tight tracking-tight text-ink md:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-center text-sm text-ink-soft">{description}</p>}

      <div
        ref={stage}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          setActive(clamp(Math.round(((e.clientX - r.left) / r.width) * (items.length - 1))));
        }}
        className="relative mt-12 h-[26rem] w-full max-w-5xl [perspective:1400px] [transform-style:preserve-3d]"
      >
        {items.map((it, i) => (
          <div key={i} ref={(el) => { cards.current[i] = el; }} className="absolute left-1/2 top-0 h-full w-[min(17rem,60vw)] -ml-[min(8.5rem,30vw)] will-change-transform">
            <button
              type="button"
              aria-label={`${it.title}, ${it.subtitle}`}
              aria-current={i === active}
              onClick={() => (i === active ? onOpen?.(i) : setActive(i))}
              className="group relative block size-full overflow-hidden rounded-3xl bg-stone-200 text-left shadow-2xl shadow-black/20 outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
            >
              <img src={it.image} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-5 pt-14 text-white">
                <span className="block text-lg tracking-tight">{it.title}</span>
                <span className="block text-xs text-white/75">{it.subtitle}</span>
              </span>
            </button>
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-center gap-4">
        <button type="button" aria-label="Previous" onClick={() => setActive((a) => clamp(a - 1))} disabled={active === 0} className={arrow}>
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
        </button>
        <p className="w-16 text-center text-sm tabular-nums text-ink-soft" aria-live="polite">{active + 1} / {items.length}</p>
        <button type="button" aria-label="Next" onClick={() => setActive((a) => clamp(a + 1))} disabled={active === items.length - 1} className={arrow}>
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
        </button>
      </div>
    </section>
  );
}
