import { useEffect, useMemo, useRef } from "react";
import { animate, motion, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * A panel of photos that unfurls into a tilted 3D wall: it opens when the page
 * loads, keeps drifting on its own (the middle column against the outer two), and
 * shifts a little more as the visitor scrolls past it.
 * It sizes to its parent, so it can sit beside text instead of taking the page.
 */
export default function ParallaxUnfurlingGallery({ images, className }: { images: string[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  const cols = useMemo(() => {
    const pick = (n: number) => images.filter((_, i) => i % 3 === n);
    return [pick(0), pick(1), pick(2)].map((c) => [...c, ...c]);
  }, [images]);

  const load = useMotionValue(0);
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const c = animate(load, 1, { duration: reduce ? 0 : 2.2, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [load]);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scroll = useSpring(scrollYProgress, { stiffness: 100, damping: 20, mass: 0.5 });
  const t = useTransform([load, scroll], ([l, s]: number[]) => Math.min(1, l * 0.7 + s * 0.3));

  const rotateY = useTransform(t, [0, 1], [-42, -10]);
  const rotateX = useTransform(t, [0, 1], [24, 6]);
  const rotateZ = useTransform(t, [0, 1], [12, 3]);
  const z = useTransform(t, [0, 1], [-420, 0]);

  const y = [useTransform(t, [0, 1], ["0%", "-12%"]), useTransform(t, [0, 1], ["-12%", "0%"]), useTransform(t, [0, 1], ["0%", "-12%"])];

  return (
    <div
      ref={ref}
      className={cn("relative overflow-hidden rounded-[2rem]", className)}
      style={{
        perspective: "1000px",
        WebkitMaskImage: "radial-gradient(ellipse 80% 80% at 50% 50%, #000 55%, transparent 100%)",
        maskImage: "radial-gradient(ellipse 80% 80% at 50% 50%, #000 55%, transparent 100%)",
      }}
    >
      <motion.div
        style={{ rotateX, rotateY, rotateZ, z, transformStyle: "preserve-3d" }}
        className="absolute left-1/2 top-1/2 flex h-[170%] w-[135%] -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-3 will-change-transform md:gap-4"
      >
        {cols.map((col, c) => (
          <motion.div key={c} style={{ y: y[c] }} className="w-[31%]">
            <div className={cn("flex flex-col gap-3 md:gap-4", c === 1 ? "unfurl-down" : "unfurl-up")}>
              {[...col, ...col].map((src, i) => (
                <div key={i} className="aspect-[3/4] w-full flex-shrink-0 overflow-hidden rounded-2xl bg-stone-200">
                  <img src={src} alt="" loading="eager" draggable={false} className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
