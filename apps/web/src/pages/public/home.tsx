import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { FaInstagram, FaTiktok, FaWhatsapp, FaArrowRight } from "react-icons/fa";
import { ChevronLeft, ChevronRight, Menu, X } from "lucide-react";
import { useListPortfolio, useSubmitEnquiry } from "@workspace/api-client-react";
import { useCategories } from "@/lib/categories";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import ParallaxUnfurlingGallery from "@/components/ui/3d-parallax-unfurling-gallery";
import { PerspectiveGallery } from "@/components/ui/perspective-gallery";
import { BRIDAL_ADDONS, BRIDAL_BOOKING, BRIDAL_ENQUIRIES, BRIDAL_GROUPS, BRIDAL_PACKAGES, BUDGET_TIERS, CURATE_STEPS, FLORAL_CATEGORY, HERO_IMAGES, SHOWCASE_WORKS, isFloral } from "@/lib/showcase";
import { HaloReel } from "@/components/ui/halo-reel";


// Shown if the categories have not loaded yet, so the page never looks empty.
const FALLBACK_SERVICES = [
  "Balloon & Floral Installations",
  "Backdrops & Setups",
  "Curated Gift Sets",
  "Surprise Setups",
  "Special Day Packages"
];

const enquirySchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
  phone: z.string().optional(),
  service: z.string().min(1, "Service is required"),
  eventDate: z.string().optional(),
  message: z.string().min(1, "Message is required"),
});

/** The Atelier's script wordmark. Animated, it is written out letter by letter;
    static, it is the finished word. */
const NAV = [
  { id: "services", label: "Services" },
  { id: "florals", label: "Florals" },
  { id: "works", label: "Works" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay },
});

/** One heading pattern for every section, so the page reads as a single system. */
function SectionHead({ eyebrow, title, text, center }: { eyebrow: string; title: string; text?: string; center?: boolean }) {
  return (
    <div className={center ? "text-center" : ""}>
      <p className="mb-3 text-sm text-gold">{eyebrow}</p>
      <h2 className="font-heading text-3xl font-normal leading-tight tracking-tight text-ink md:text-4xl">{title}</h2>
      {text && <p className={`mt-4 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base ${center ? "mx-auto" : ""}`}>{text}</p>}
    </div>
  );
}

function Wordmark({ animated, loop, loopSeconds, className }: { animated?: boolean; loop?: boolean; loopSeconds?: number; className: string }) {
  return (
    <svg viewBox="0 0 560 150" className={`${className} h-auto overflow-visible`} role="presentation">
      <text
        x="280"
        y="108"
        textAnchor="middle"
        fontFamily="'Great Vibes', cursive"
        fontSize="118"
        fill="#C9A84C"
        {...(animated ? { stroke: "#C9A84C", strokeWidth: 1.6, strokeLinejoin: "round" as const } : {})}
      >
        {Array.from("Nhyira's").map((ch, i) => (
          <tspan
            key={i}
            className={animated ? (loop ? "loader-glyph-loop" : "loader-glyph") : undefined}
            style={animated ? { animationDelay: loop ? `${i * 0.2}s` : `${0.3 + i * 0.28}s, ${1.4 + i * 0.28}s`, ...(loop && loopSeconds ? { animationDuration: `${loopSeconds}s` } : {}) } : undefined}
          >
            {ch}
          </tspan>
        ))}
      </text>
    </svg>
  );
}

function LoaderScreen({ onComplete }: { onComplete: () => void }) {
  // The wordmark keeps writing itself on a loop while the page gets ready: the
  // script font, and the first hero photos. It stays for at least one full pass.
  useEffect(() => {
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        onComplete();
      }
    };
    const minimum = new Promise((r) => setTimeout(r, 2800));
    const ready = Promise.all([
      document.fonts.load("118px 'Great Vibes'"),
      ...HERO_IMAGES.slice(0, 4).map(
        ({ src }) =>
          new Promise((r) => {
            const img = new Image();
            img.onload = img.onerror = () => r(null);
            img.src = src;
          }),
      ),
    ]).catch(() => null);
    Promise.all([minimum, ready]).then(finish);
    const cap = setTimeout(finish, 7000);
    return () => clearTimeout(cap);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.9, ease: "easeInOut" } }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-white"
    >
      <Wordmark animated loop className="w-[17rem] md:w-[30rem]" />
    </motion.div>
  );
}

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const { data: portfolioItems, isLoading: portfolioLoading } = useListPortfolio({ published: true });
  const { data: categoryData } = useCategories();
  const allServices = categoryData?.length ? categoryData.map((c) => c.name) : FALLBACK_SERVICES;
  const services = allServices.filter((name) => !isFloral(name));
  const floralService = allServices.find(isFloral);
  const [isNarrow, setIsNarrow] = useState(false);
  const [activeNav, setActiveNav] = useState("");
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 768);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  // Highlight the nav pill for the section in view.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY + 200;
      const hit = NAV.find(({ id }) => {
        const el = document.getElementById(id);
        if (!el) return false;
        const top = el.getBoundingClientRect().top + window.scrollY;
        return y >= top && y < top + el.offsetHeight;
      });
      setActiveNav(hit?.id ?? "");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // The ring needs enough cards to look full, so short lists are repeated.
  // Real pieces from the admin when there are any, otherwise the showcase set.
  // Floral pieces are kept apart from the balloon work and get their own section.
  const realWorks = portfolioItems ?? [];
  const worksBase = realWorks.length ? realWorks.filter((w) => !isFloral(w.category)) : SHOWCASE_WORKS.filter((w) => !isFloral(w.category));
  const floralWorks = realWorks.some((w) => isFloral(w.category))
    ? realWorks.filter((w) => isFloral(w.category))
    : SHOWCASE_WORKS.filter((w) => isFloral(w.category));
  const galleryItems = worksBase.length
    ? Array.from({ length: Math.max(worksBase.length, Math.ceil(8 / worksBase.length) * worksBase.length) }, (_, i) => {
        const item = worksBase[i % worksBase.length];
        return { title: item.title, category: item.category, image: item.images[0] || "https://placehold.co/600x800/F9F5EE/0D6E6E?text=Nhyira's" };
      })
    : [];
  // Services ring: every service owns the slots where (slot mod services) matches,
  // so the row for the front card lights up and hovering a row brings its card forward.
  const reelSlots = Math.max(services.length, 1) * 3;
  const reelItems = Array.from({ length: Math.max(services.length, 1) * 2 }, (_, k) => ({
    src: HERO_IMAGES[k % HERO_IMAGES.length].src,
    alt: services[k % services.length] ?? "Nhyira's Atelier",
  }));
  const [activeSlot, setActiveSlot] = useState(0);
  const [hoverService, setHoverServiceState] = useState<number | null>(null);
  const [focusSlot, setFocusSlot] = useState<number | null>(null);
  // Decided once, when the pointer arrives, so the ring does not retarget while it turns.
  const setHoverService = (i: number | null) => {
    setHoverServiceState(i);
    if (i === null) return setFocusSlot(null);
    let best = i;
    let bestDist = Infinity;
    for (let j = i; j < reelSlots; j += services.length) {
      const d = Math.min(Math.abs(j - activeSlot), reelSlots - Math.abs(j - activeSlot));
      if (d < bestDist) {
        bestDist = d;
        best = j;
      }
    }
    setFocusSlot(best);
  };
  const submitEnquiry = useSubmitEnquiry();
  // Everything a visitor can enquire about, so the form can name the exact piece.
  const enquirable: any[] = [...worksBase, ...floralWorks, ...BRIDAL_ENQUIRIES];
  const [enquiryItem, setEnquiryItem] = useState<any>(null);
  const [floralTab, setFloralTab] = useState<"packages" | "bouquets" | "curate">("packages");
  const floralPhotos = floralWorks.flatMap((item: any) => item.images.map((src: string) => ({ src, item })));
  const formServices = allServices.some(isFloral) ? allServices : [...allServices, FLORAL_CATEGORY];
  const pickEnquiryItem = (item: any | null) => {
    setEnquiryItem(item);
    if (item && formServices.includes(item.category)) form.setValue("service", item.category, { shouldValidate: true });
  };
  const goToContact = (service?: string, item?: any) => {
    if (item) pickEnquiryItem(item);
    else if (service && formServices.includes(service)) form.setValue("service", service, { shouldValidate: true });
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  };
  const { toast } = useToast();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [activePortfolioItem, setActivePortfolioItem] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!activePortfolioItem) return;
    const interval = setInterval(() => {
      if (activePortfolioItem.images && activePortfolioItem.images.length > 1) {
        setSelectedImageIndex((prev) => (prev + 1) % activePortfolioItem.images.length);
      }
    }, 3200);
    return () => clearInterval(interval);
  }, [activePortfolioItem]);

  const form = useForm<z.infer<typeof enquirySchema>>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      service: "",
      eventDate: "",
      message: ""
    }
  });

  const onSubmit = (values: z.infer<typeof enquirySchema>) => {
    // The API has no item field, so the chosen piece leads the message.
    const message = enquiryItem
      ? `Enquiring about: ${enquiryItem.title} (${enquiryItem.category})${enquiryItem.price ? ` - ${enquiryItem.price}` : ""}\n\n${values.message}`
      : values.message;
    submitEnquiry.mutate({ data: { ...values, message } }, {
      onSuccess: () => {
        setEnquiryItem(null);
        toast({
          title: "Thank you!",
          description: "Nhyira will be in touch soon.",
          className: "border-gold bg-stone-50 text-ink"
        });
        form.reset();
      }
    });
  };

  return (
    <div className="min-h-screen bg-stone-50 text-ink overflow-x-clip font-poppins selection:bg-gold/15 selection:text-gold-dark">
      <AnimatePresence>
        {loading && <LoaderScreen onComplete={() => setLoading(false)} />}
      </AnimatePresence>

      {!loading && (
        <>
          {/* Nav */}
          <header
            className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${scrolled ? "py-3 bg-stone-50/85 backdrop-blur-md" : "py-5 bg-transparent"}`}
          >
            <div className="mx-auto flex max-w-6xl items-center justify-between px-5 sm:px-8">
              <a href="#top" className="font-brand text-3xl leading-none text-gold">Nhyira's</a>

              <nav className="isolate hidden md:flex items-center gap-1 rounded-full border border-slate-200 bg-white/90 p-1">
                {NAV.map((n) => (
                  <a
                    key={n.id}
                    href={`#${n.id}`}
                    className={`relative rounded-full px-4 py-1.5 text-sm transition-colors ${activeNav === n.id ? "text-white" : "text-ink-soft hover:text-ink"}`}
                  >
                    {activeNav === n.id && (
                      <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: "spring", stiffness: 380, damping: 30 }} />
                    )}
                    {n.label}
                  </a>
                ))}
              </nav>

              <div className="flex items-center gap-2">
                <a href="#contact" className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-ink px-5 py-2 text-sm text-white transition-colors hover:bg-gold">
                  Let's talk <FaArrowRight className="h-3 w-3" />
                </a>
                <button
                  onClick={() => setMobileMenuOpen((o) => !o)}
                  className="md:hidden grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-ink"
                  aria-label="Toggle menu"
                >
                  {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
                </button>
              </div>
            </div>
          </header>

          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-x-4 top-[68px] z-40 rounded-2xl border border-slate-200 bg-white p-3 md:hidden"
              >
                {NAV.map((n) => (
                  <a
                    key={n.id}
                    href={`#${n.id}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between rounded-xl px-4 py-3 text-base ${activeNav === n.id ? "bg-gold-soft text-gold" : "text-ink"}`}
                  >
                    {n.label}
                    <FaArrowRight className="h-3 w-3 text-slate-300" />
                  </a>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Hero */}
          <section id="top" className="relative flex min-h-[100svh] items-center overflow-hidden bg-stone-50 pb-10 pt-24">
            <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-6">
                <motion.p {...rise(0)} className="mb-5 text-sm text-ink-soft">Balloons · Florals · Curated gifts, Accra</motion.p>
                <motion.h1 {...rise(0.08)} className="font-heading text-[2.3rem] font-normal leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[3.2rem]">
                  Curated experiences for <span className="text-gold">every moment.</span>
                </motion.h1>
                <motion.p {...rise(0.16)} className="mt-6 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
                  Balloon and floral installations, backdrops, gift sets and surprise setups, designed around the people and the occasion.
                </motion.p>
                <motion.div {...rise(0.24)} className="mt-8 flex flex-wrap gap-3">
                  <a href="#contact" className="inline-flex items-center gap-2 rounded-xl bg-ink px-6 py-3 text-sm text-white transition-colors hover:bg-gold">
                    Book a moment <FaArrowRight className="h-3 w-3" />
                  </a>
                  <a href="#works" className="inline-flex items-center rounded-xl border border-ink/20 px-6 py-3 text-sm text-ink transition-colors hover:bg-white">
                    See our works
                  </a>
                </motion.div>
              </div>

              <motion.div {...rise(0.2)} className="lg:col-span-5 lg:col-start-8 lg:-mr-12 xl:-mr-20">
                <ParallaxUnfurlingGallery images={HERO_IMAGES.map((i) => i.src)} className="mx-auto h-[min(50svh,26rem)] w-full max-w-xs lg:max-w-none lg:h-[min(62svh,34rem)]" />
              </motion.div>
            </div>
          </section>

          {/* Services */}
          <section id="services" className="border-y border-slate-200/80 bg-white py-20 md:py-28">
            <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-6">
              <div className="lg:col-span-7">
                <HaloReel
                  items={reelItems}
                  aria-label="Pieces from Nhyira's Atelier"
                  centerXRatio={0.5}
                  radiusXRatio={isNarrow ? 0.27 : 0.34}
                  radiusYRatio={0.33}
                  cardWidth={240}
                  cardHeight={325}
                  minScale={0.22}
                  scaleFocus={0.34}
                  minSlots={reelSlots}
                  maxCards={reelSlots}
                  holdDuration={2000}
                  stepDuration={1000}
                  focusSlot={focusSlot}
                  onActiveChange={setActiveSlot}
                  className="h-[27rem] md:h-[33rem]"
                />
              </div>
              <div className="lg:col-span-5">
                <SectionHead eyebrow="What we do" title="Bespoke services" text="Choose a starting point and we will shape it around your moment." />
                <ul className="mt-8 border-t border-slate-200" onMouseLeave={() => setHoverService(null)}>
                  {services.map((name, i) => {
                    const on = (focusSlot !== null ? hoverService : activeSlot % services.length) === i;
                    return (
                      <li key={name}>
                        <button
                          type="button"
                          onClick={() => goToContact(name)}
                          onMouseEnter={() => setHoverService(i)}
                          onFocus={() => setHoverService(i)}
                          onBlur={() => setHoverService(null)}
                          className="group relative flex w-full items-center justify-between gap-4 border-b border-slate-200 py-4 text-left"
                        >
                          <span className={`absolute -left-4 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-gold transition-opacity ${on ? "opacity-100" : "opacity-0"}`} />
                          <span className="flex items-baseline gap-4">
                            <span className={`font-price text-xs transition-colors ${on ? "text-gold-dark" : "text-ink-soft"}`}>{String(i + 1).padStart(2, "0")}</span>
                            <span className={`text-base transition-colors ${on ? "text-gold-dark" : "text-ink"}`}>{name}</span>
                          </span>
                          <FaArrowRight className={`h-3 w-3 transition-all ${on ? "translate-x-1 text-gold-dark" : "text-ink-soft"}`} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </section>

          {/* Florals — the bridal floral side of the Atelier, kept apart from the balloons */}
          <section id="florals" className="bg-stone-50 py-24 md:py-32">
            <div className="mx-auto max-w-6xl px-5 sm:px-8">
              <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
                <SectionHead
                  eyebrow="Bridal florals · Accra"
                  title="Flowers, styled to your story."
                  text="Bridal bouquets, bridesmaids and boutonnières. Fresh flowers as standard, artificial on request, always curated to your budget."
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => goToContact(floralService ?? FLORAL_CATEGORY)}
                    className="rounded-xl bg-ink px-6 py-3 text-sm text-white transition-colors hover:bg-gold"
                  >
                    Curate my bouquet
                  </button>
                  <a
                    href="https://wa.me/233558112779?text=Hi%20Nhyira's%20Atelier!%20I'd%20love%20a%20bridal%20floral%20quote."
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-6 py-3 text-sm text-ink transition-colors hover:bg-stone-50"
                  >
                    <FaWhatsapp className="h-4 w-4 text-[#25D366]" /> WhatsApp a quote
                  </a>
                </div>
              </div>

              {/* Photos: one large frame and three supporting, each opens the piece */}
              <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-3 md:grid-rows-2 md:gap-4">
                {floralPhotos.slice(0, 3).map(({ src, item }, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => {
                      setActivePortfolioItem(item);
                      setSelectedImageIndex(Math.max(0, item.images.indexOf(src)));
                    }}
                    aria-label={item.title}
                    className={`group relative overflow-hidden rounded-3xl bg-stone-100 ${i === 0 ? "col-span-2 row-span-2 aspect-square md:aspect-auto md:min-h-[28rem]" : "aspect-[4/5]"}`}
                  >
                    <img src={src} alt={item.title} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent p-4 pt-10 text-left text-sm font-normal text-white opacity-0 transition-opacity group-hover:opacity-100">
                      {item.title}
                    </span>
                  </button>
                ))}
              </div>

              {/* Pricing: one view at a time, so nothing competes for attention */}
              <div className="mt-20">
                <div className="flex items-end justify-between gap-6 border-b border-slate-200">
                  <div className="flex gap-6 sm:gap-8" role="tablist">
                    {([
                      ["packages", "Packages"],
                      ["bouquets", "Bouquets"],
                      ["curate", "Curate yours"],
                    ] as const).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        role="tab"
                        aria-selected={floralTab === key}
                        onClick={() => setFloralTab(key)}
                        className={`-mb-px border-b-2 pb-3 text-sm transition-colors ${floralTab === key ? "border-gold text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <p className="hidden pb-3 text-xs text-ink-soft sm:block">Starting prices, Accra</p>
                </div>

                {floralTab === "bouquets" && (
                  <div className="grid gap-x-12 gap-y-10 pt-8 md:grid-cols-2">
                    {BRIDAL_GROUPS.map((group) => (
                      <div key={group.title} className={group.title === "The Bride" ? "md:row-span-2" : ""}>
                        <p className="mb-2 text-xs uppercase tracking-[0.12em] text-ink-soft">{group.title}</p>
                        <ul>
                          {group.rows.map((row) => (
                            <li key={row.id}>
                              <button
                                type="button"
                                onClick={() => goToContact(FLORAL_CATEGORY, BRIDAL_ENQUIRIES.find((e) => e.id === `rate-${row.id}`))}
                                className="group flex w-full items-start justify-between gap-4 border-b border-slate-200 py-4 text-left"
                              >
                                <span className="min-w-0">
                                  <span className="block text-sm text-ink transition-colors group-hover:text-gold-dark">{row.name}</span>
                                  <span className="mt-0.5 block text-sm leading-relaxed text-ink-soft">{row.note}</span>
                                </span>
                                <span className="font-price shrink-0 text-sm text-ink">{row.price}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {floralTab === "packages" && (
                  <div className="pt-4">
                    {BRIDAL_PACKAGES.map((pkg) => (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => goToContact(FLORAL_CATEGORY, BRIDAL_ENQUIRIES.find((e) => e.id === `rate-${pkg.id}`))}
                        className="group grid w-full gap-4 border-b border-slate-200 py-8 text-left md:grid-cols-[1fr_1.4fr_auto] md:items-center md:gap-10"
                      >
                        <span className="font-heading text-2xl text-ink transition-colors group-hover:text-gold-dark">{pkg.name}</span>
                        <span className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
                          {pkg.note.split(" + ").map((part) => (
                            <span key={part}>{part}</span>
                          ))}
                        </span>
                        <span className="flex items-baseline gap-4 md:flex-col md:items-end md:gap-0.5">
                          <span className="font-price text-xl text-ink">{pkg.price}</span>
                          <span className="font-price text-xs text-gold-dark">{pkg.save}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {floralTab === "curate" && (
                  <div className="grid gap-12 pt-8 lg:grid-cols-2 lg:gap-16">
                    <div>
                      <h3 className="font-heading text-xl text-ink">Tell us your budget.</h3>
                      <p className="mt-2 text-sm text-ink-soft">We'll design the most beautiful bouquet around it.</p>
                      <ol className="mt-6 space-y-4">
                        {CURATE_STEPS.map((step, i) => (
                          <li key={i} className="flex gap-4">
                            <span className="font-price grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gold-soft text-xs text-gold-dark">{i + 1}</span>
                            <p className="text-sm leading-relaxed text-ink-soft">{step}</p>
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div>
                      <p className="mb-2 text-xs uppercase tracking-[0.12em] text-ink-soft">What your budget can create</p>
                      <ul>
                        {BUDGET_TIERS.map((tier) => (
                          <li key={tier.price} className="border-b border-slate-200 py-4">
                            <p className="font-price text-sm text-ink">{tier.price}</p>
                            <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{tier.text}</p>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => goToContact(FLORAL_CATEGORY)}
                        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-ink px-6 py-3 text-sm text-white transition-colors hover:bg-gold"
                      >
                        Share my budget <FaArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Everything else, tucked away until it is wanted */}
                <details className="group mt-10 border-t border-slate-200 pt-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-sm text-ink">
                    Add-ons and booking
                    <span className="text-ink-soft transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-16">
                    <ul>
                      {BRIDAL_ADDONS.map((a) => (
                        <li key={a.name} className="flex items-baseline justify-between gap-4 border-b border-slate-200 py-3 text-sm">
                          <span className="text-ink-soft">{a.name}</span>
                          <span className="font-price text-right text-[13px] text-ink">{a.price}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-sm leading-relaxed text-ink-soft">{BRIDAL_BOOKING}</p>
                  </div>
                </details>
              </div>
            </div>
          </section>

          {/* Works */}
          <section id="works" className="border-y border-slate-200/80 bg-white">
            <PerspectiveGallery
              eyebrow="Portfolio"
              title="Our works"
              description="Move across the strip, then tap the front piece to open it."
              items={worksBase.map((w: any) => ({
                title: w.title,
                subtitle: w.category,
                image: w.images?.[0] || HERO_IMAGES[0].src,
              }))}
              onOpen={(i) => {
                setActivePortfolioItem(worksBase[i]);
                setSelectedImageIndex(0);
              }}
            />
          </section>

          {/* About */}
          <section id="about" className="bg-stone-50 py-24 md:py-32">
            <div className="mx-auto grid max-w-6xl items-start gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-6">
                <SectionHead eyebrow="About" title="Every celebration deserves to be curated with love." />
              </div>
              <div className="space-y-5 text-sm leading-relaxed text-ink-soft sm:text-base lg:col-span-6">
                <p>
                  Nhyira's Atelier designs balloon and floral installations, backdrops, gift sets and surprise setups in Accra. Each one is
                  planned around the person and the occasion, from the first message to the final bow.
                </p>
                <p>We keep the process simple: tell us what you have in mind, and we will curate something that fits your moment and your budget.</p>
                <p className="font-brand text-3xl text-gold">With love, Nhyira</p>
              </div>
            </div>
          </section>

          {/* Contact */}
          <section id="contact" className="border-t border-slate-200/80 bg-white py-24 md:py-32">
            <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <SectionHead
                  eyebrow="Contact"
                  title="Got a moment in mind? Let's create it together."
                  text="Send an enquiry and we will come back to you soon, or reach us directly on any of these."
                />
                <svg width="0" height="0" className="absolute" aria-hidden>
                  <defs>
                    <linearGradient id="ig-gradient" x1="0" y1="1" x2="1" y2="0">
                      <stop offset="0%" stopColor="#F77737" />
                      <stop offset="50%" stopColor="#E1306C" />
                      <stop offset="100%" stopColor="#833AB4" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="mt-8 border-t border-slate-200">
                  {[
                    { href: "https://wa.me/233558112779?text=Hi%20Nhyira's%20Atelier!%20I'd%20love%20to%20enquire%20about%20a%20setup.", icon: <FaWhatsapp className="h-5 w-5 text-[#25D366]" />, label: "WhatsApp", value: "+233 55 811 2779" },
                    { href: "https://instagram.com/nhyiras_atelier", icon: <FaInstagram className="h-5 w-5" style={{ fill: "url(#ig-gradient)" }} />, label: "Instagram", value: "@nhyiras_atelier" },
                    { href: "https://tiktok.com/@nhyiras_atelier", icon: <FaTiktok className="h-5 w-5 text-ink" />, label: "TikTok", value: "@nhyiras_atelier" },
                  ].map(({ href, icon, label, value }) => (
                    <a key={label} href={href} target="_blank" rel="noreferrer" className="group flex items-center gap-4 border-b border-slate-200 py-4">
                      {icon}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-ink-soft/70">{label}</p>
                        <p className="text-sm font-normal text-ink transition-colors group-hover:text-gold">{value}</p>
                      </div>
                      <FaArrowRight className="h-3 w-3 text-slate-300 transition-colors group-hover:text-gold" />
                    </a>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div>
                  <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-normal text-ink">Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Your Name" {...field} className="h-11 rounded-xl border border-slate-200 bg-stone-50 px-4 text-sm font-poppins shadow-none placeholder:text-ink-soft/60 focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/15" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-normal text-ink">Email</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="Your Email" {...field} className="h-11 rounded-xl border border-slate-200 bg-stone-50 px-4 text-sm font-poppins shadow-none placeholder:text-ink-soft/60 focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/15" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-normal text-ink">Phone</FormLabel>
                            <FormControl>
                              <Input placeholder="Your Phone (Optional)" {...field} className="h-11 rounded-xl border border-slate-200 bg-stone-50 px-4 text-sm font-poppins shadow-none placeholder:text-ink-soft/60 focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/15" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="eventDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-xs font-normal text-ink">Date</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} className="h-11 rounded-xl border border-slate-200 bg-stone-50 px-4 text-sm font-poppins shadow-none placeholder:text-ink-soft/60 focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/15" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="service"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-normal text-ink">Service</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="h-11 rounded-xl border border-slate-200 bg-stone-50 px-4 text-sm font-poppins shadow-none focus:ring-2 focus:ring-gold/15 focus:border-gold data-[placeholder]:text-ink-soft/70">
                                <SelectValue placeholder="Select a service" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-xl border-slate-200 bg-white">
                              {formServices.map(s => (
                                <SelectItem key={s} value={s} className="font-poppins text-lg focus:bg-stone-50 focus:text-ink rounded-none cursor-pointer py-3">{s}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="md:col-span-2">
                      <p className="mb-2 text-xs font-normal text-ink">Item you're enquiring about (optional)</p>
                      <Select
                        value={enquiryItem ? String(enquiryItem.id) : "none"}
                        onValueChange={(v) => pickEnquiryItem(v === "none" ? null : enquirable.find((w: any) => String(w.id) === v) ?? null)}
                      >
                        <SelectTrigger className="h-11 rounded-xl border border-slate-200 bg-stone-50 px-4 text-sm font-poppins shadow-none focus:ring-2 focus:ring-gold/15 focus:border-gold data-[placeholder]:text-ink-soft/70">
                          <SelectValue placeholder="A general enquiry" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-200 bg-white max-h-72">
                          <SelectItem value="none" className="font-poppins text-lg cursor-pointer py-3">A general enquiry</SelectItem>
                          {enquirable.map((w: any) => (
                            <SelectItem key={w.id} value={String(w.id)} className="font-poppins text-lg cursor-pointer py-3">
                              {w.title}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {enquiryItem && (
                        <div className="mt-4 flex items-center gap-4 rounded-[16px] bg-stone-50 p-3">
                          {enquiryItem.images?.[0] ? (
                            <img src={enquiryItem.images[0]} alt="" className="h-16 w-16 rounded-[12px] object-cover" />
                          ) : (
                            <div className="grid h-16 w-16 place-items-center rounded-[12px] bg-white font-poppins text-[10px] tracking-widest text-gold">BRIDAL</div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-poppins text-xl text-ink leading-tight truncate">{enquiryItem.title}</p>
                            <p className="font-poppins text-[10px] tracking-[0.12em] text-gold uppercase truncate">{enquiryItem.category}{enquiryItem.price ? " · " : ""}{enquiryItem.price && <span className="font-price">{enquiryItem.price}</span>}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => pickEnquiryItem(null)}
                            aria-label="Remove item"
                            className="grid h-8 w-8 place-items-center rounded-full text-ink/60 hover:bg-white hover:text-ink"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      )}
                    </div>

                    <FormField
                      control={form.control}
                      name="message"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-xs font-normal text-ink">Message</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Tell us about your vision..." className="min-h-[100px] h-11 rounded-xl border border-slate-200 bg-stone-50 px-4 text-sm font-poppins shadow-none focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/15 resize-none" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="pt-2">
                       <Button type="submit" disabled={submitEnquiry.isPending} className="h-12 w-full rounded-xl bg-ink text-sm font-normal text-white hover:bg-gold transition-colors">
                        {submitEnquiry.isPending ? "Sending..." : "Send enquiry"}
                      </Button>
                    </div>
                  </form>
                </Form>
                </div>
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="border-t border-slate-200/80 bg-white py-6">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 text-xs text-ink-soft sm:flex-row sm:px-8">
              <a href="#top" className="font-brand text-2xl text-gold">Nhyira's Atelier</a>
              <p>&copy; {new Date().getFullYear()} Nhyira's Atelier. All rights reserved.</p>
            </div>
          </footer>

          {/* Piece details */}
          <Dialog open={!!activePortfolioItem} onOpenChange={(open) => !open && setActivePortfolioItem(null)}>
            <DialogContent
              className="!block p-0 gap-0 overflow-hidden border-0 bg-white rounded-[22px] w-[calc(100vw-1.5rem)] max-w-5xl h-[calc(100dvh-1.5rem)] md:h-auto md:max-h-[88dvh] [&>button:last-child]:hidden"
            >
              {activePortfolioItem && (
                <div className="relative flex h-full flex-col md:grid md:h-[min(40rem,88dvh)] md:grid-cols-[1.1fr_1fr]">
                  <button
                    type="button"
                    onClick={() => setActivePortfolioItem(null)}
                    aria-label="Close"
                    className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:bg-white transition-colors"
                  >
                    <X size={18} />
                  </button>
                  {/* Photos */}
                  <div className="relative shrink-0 h-[46dvh] md:h-full bg-stone-100">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={selectedImageIndex}
                        src={activePortfolioItem.images[selectedImageIndex]}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.35 }}
                        className="absolute inset-0 h-full w-full object-contain md:object-cover"
                        alt={`${activePortfolioItem.title} - photo ${selectedImageIndex + 1}`}
                      />
                    </AnimatePresence>

                    {activePortfolioItem.images.length > 1 && (
                      <>
                        {(["prev", "next"] as const).map((dir) => (
                          <button
                            key={dir}
                            type="button"
                            aria-label={dir === "prev" ? "Previous photo" : "Next photo"}
                            onClick={() =>
                              setSelectedImageIndex(
                                (selectedImageIndex + (dir === "next" ? 1 : -1) + activePortfolioItem.images.length) %
                                  activePortfolioItem.images.length,
                              )
                            }
                            className={`absolute top-1/2 -translate-y-1/2 ${dir === "prev" ? "left-3" : "right-3"} grid h-9 w-9 place-items-center rounded-full bg-white/85 text-ink backdrop-blur hover:bg-white transition-colors`}
                          >
                            {dir === "prev" ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                          </button>
                        ))}
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 rounded-full bg-white/80 p-1.5 backdrop-blur">
                          {activePortfolioItem.images.map((src: string, idx: number) => (
                            <button
                              key={src + idx}
                              type="button"
                              onClick={() => setSelectedImageIndex(idx)}
                              aria-label={`Photo ${idx + 1}`}
                              className={`h-10 w-10 overflow-hidden rounded-full border-2 transition-all ${idx === selectedImageIndex ? "border-gold" : "border-transparent opacity-70 hover:opacity-100"}`}
                            >
                              <img src={src} alt="" className="h-full w-full object-cover" />
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Details */}
                  <div className="relative flex min-h-0 flex-1 flex-col">

                    <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-6 pb-4 md:px-10 md:pt-10">
                      <p className="font-label text-xs text-gold mb-2">{activePortfolioItem.category}</p>
                      <DialogTitle className="font-heading text-2xl font-normal text-ink leading-tight md:text-3xl">
                        {activePortfolioItem.title}
                      </DialogTitle>
                      <DialogDescription asChild>
                        <div>
                          {activePortfolioItem.description && (
                            <p className="font-sans text-sm text-ink/70 leading-relaxed mt-4">{activePortfolioItem.description}</p>
                          )}
                        </div>
                      </DialogDescription>

                      {(activePortfolioItem.packageDetails || activePortfolioItem.estimatedBudget) && (
                        <dl className="mt-6 divide-y divide-ink/10 rounded-[14px] bg-stone-50 px-4">
                          {activePortfolioItem.packageDetails && (
                            <div className="py-3">
                              <dt className="font-label text-[10px] tracking-[0.12em] text-ink/60 uppercase">Package details</dt>
                              <dd className="mt-1 text-sm text-ink">{activePortfolioItem.packageDetails}</dd>
                            </div>
                          )}
                          {activePortfolioItem.estimatedBudget && (
                            <div className="py-3">
                              <dt className="font-label text-[10px] tracking-[0.12em] text-ink/60 uppercase">Estimated budget</dt>
                              <dd className="font-price mt-1 text-sm font-normal text-ink">{activePortfolioItem.estimatedBudget}</dd>
                            </div>
                          )}
                        </dl>
                      )}

                      {activePortfolioItem.tags && activePortfolioItem.tags.length > 0 && (
                        <div className="mt-6 flex flex-wrap gap-2">
                          {activePortfolioItem.tags.map((tag: string) => (
                            <span key={tag} className="rounded-full bg-stone-50 px-3 py-1 text-[10px] font-label tracking-widest uppercase text-ink">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 border-t border-ink/10 bg-white px-6 py-4 md:px-10 md:py-5">
                      <Button
                        onClick={() => {
                          const item = activePortfolioItem;
                          setActivePortfolioItem(null);
                          setTimeout(() => goToContact(item.category, item), 250);
                        }}
                        className="w-full bg-ink hover:bg-gold text-white rounded-[16px] py-6 font-label text-[10px] tracking-[0.12em] uppercase"
                      >
                        ENQUIRE ABOUT THIS
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}